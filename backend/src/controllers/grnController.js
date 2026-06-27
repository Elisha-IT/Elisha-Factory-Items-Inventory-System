const GRN = require('../models/GRN')
const Material = require('../models/Material')
const Supplier = require('../models/Supplier')
const ApprovalConfig = require('../models/ApprovalConfig')
const Approval = require('../models/Approval')
const { calculateGrandTotal, calculateItemTotal, round } = require('../utils/currency')

const generateGRNNumber = async () => {
  const count = await GRN.countDocuments()
  const number = String(count + 1).padStart(3, '0')
  return `GRN-${number}`
}

// ─── Helper: Create approval record ──────────────────────────────────────
const createApprovalRecord = async ({
  documentType, documentId, documentNumber, module,
  submittedBy, submittedByName, partyName, amount, itemsCount
}) => {
  // Get approval config for this module
  const config = await ApprovalConfig.findOne({ moduleKey: module })

  // If no config or disabled, return null (no approval needed)
  if (!config || !config.enabled) {
    return null
  }

  // Check auto-approve threshold
  if (amount < config.autoApproveBelow) {
    return null
  }

  // Find appropriate level based on amount
  const applicableLevel = config.levels.find(level => {
    const min = level.minAmount || 0
    const max = level.maxAmount || Infinity
    return amount >= min && amount <= max
  }) || config.levels[0]  // Fallback to first level

  if (!applicableLevel || applicableLevel.approvers.length === 0) {
    console.warn(`No approvers configured for ${module} level ${applicableLevel?.level}`)
    return null
  }

  // Determine urgency based on amount
  let urgency = 'Low'
  if (amount > 50000) urgency = 'High'
  else if (amount > 10000) urgency = 'Medium'

  // Create approval record
  const approval = await Approval.create({
    documentType,
    documentId,
    documentNumber,
    module,
    submittedBy,
    submittedByName,
    partyName,
    amount,
    itemsCount,
    currentLevel: applicableLevel.level,
    totalLevels: config.levels.length,
    levelName: applicableLevel.name,
    currentApproverIds: applicableLevel.approvers.map(a => a.user),
    currentApproverRoles: [...new Set(applicableLevel.approvers.map(a => a.role))],
    urgency,
    history: [{
      level: applicableLevel.level,
      status: 'Pending',
      approver: applicableLevel.approvers[0]?.name || 'Approver',
      approverId: applicableLevel.approvers[0]?.user,
    }],
  })

  return approval
}

// @desc    Get all GRNs (existing - keep as is)
exports.getGRNs = async (req, res, next) => {
  try {
    const { search, status, supplier } = req.query
    const query = {}

    if (search) {
      query.$or = [
        { grnNumber: { $regex: search, $options: 'i' } },
        { supplierName: { $regex: search, $options: 'i' } },
        { receivedBy: { $regex: search, $options: 'i' } },
        { invoiceNumber: { $regex: search, $options: 'i' } },
      ]
    }
    if (status) query.status = status
    if (supplier) query.supplier = supplier

    const grns = await GRN.find(query)
      .populate('supplier', 'name contact phone')
      .populate('createdBy', 'name username')
      .populate('approvedBy', 'name username')
      .sort({ createdAt: -1 })

    res.json({ success: true, count: grns.length, data: grns })
  } catch (error) {
    next(error)
  }
}

// @desc    Get single GRN (existing - keep as is)
exports.getGRNById = async (req, res, next) => {
  try {
    const grn = await GRN.findById(req.params.id)
      .populate('supplier')
      .populate('items.material')
      .populate('createdBy', 'name username email')
      .populate('approvedBy', 'name username')

    if (!grn) {
      return res.status(404).json({ success: false, message: 'GRN not found' })
    }

    res.json({ success: true, data: grn })
  } catch (error) {
    next(error)
  }
}

// @desc    Create GRN (UPDATED - now creates approval)
exports.createGRN = async (req, res, next) => {
  try {
    const { supplier, items, receivedDate, receivedBy, invoiceNumber, poReference, remarks, tax } = req.body

    const supplierDoc = await Supplier.findById(supplier)
    if (!supplierDoc) {
      return res.status(404).json({ success: false, message: 'Supplier not found' })
    }

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one item is required' })
    }

    const enrichedItems = []
    for (const item of items) {
      const material = await Material.findById(item.material)
      if (!material) {
        return res.status(404).json({
          success: false,
          message: `Material not found: ${item.material}`,
        })
      }

      const itemTotal = calculateItemTotal(item.quantity, item.unitPrice)

      enrichedItems.push({
        material: material._id,
        materialCode: material.code,
        materialName: material.name,
        quantity: parseInt(item.quantity),
        unit: material.unit,
        unitPrice: round(item.unitPrice),
        total: itemTotal,
      })
    }

    const subtotal = calculateGrandTotal(enrichedItems)
    const taxAmount = round(parseFloat(tax) || 0)
    const total = round(subtotal + taxAmount)

    const grnNumber = await generateGRNNumber()

    const grn = await GRN.create({
      grnNumber,
      receivedDate: receivedDate || Date.now(),
      supplier: supplierDoc._id,
      supplierName: supplierDoc.name,
      receivedBy,
      invoiceNumber,
      poReference,
      items: enrichedItems,
      subtotal,
      tax: taxAmount,
      total,
      remarks,
      createdBy: req.user._id,
    })

    // ✅ CREATE APPROVAL RECORD
    const approval = await createApprovalRecord({
      documentType: 'GRN',
      documentId: grn._id,
      documentNumber: grn.grnNumber,
      module: 'grn',
      submittedBy: req.user._id,
      submittedByName: req.user.name,
      partyName: supplierDoc.name,
      amount: total,
      itemsCount: enrichedItems.length,
    })

    // If no approval needed (auto-approved or disabled), mark as approved
    if (!approval) {
      grn.status = 'Approved'
      grn.approvedAt = new Date()
      await grn.save()
    }

    await grn.populate('supplier', 'name contact')
    await grn.populate('createdBy', 'name username')

    res.status(201).json({
      success: true,
      message: approval
        ? `GRN created and sent for approval (${approval.levelName})`
        : 'GRN created and auto-approved',
      data: grn,
      approval: approval ? { id: approval._id, level: approval.levelName } : null,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Update GRN (keep existing)
exports.updateGRN = async (req, res, next) => {
  // ... your existing code ...
  try {
    const grn = await GRN.findById(req.params.id)

    if (!grn) {
      return res.status(404).json({ success: false, message: 'GRN not found' })
    }

    if (grn.status === 'Approved' || grn.status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit approved or completed GRN',
      })
    }

    const { items, supplier, ...otherFields } = req.body

    if (items && items.length > 0) {
      const enrichedItems = []
      for (const item of items) {
        const material = await Material.findById(item.material)
        if (!material) {
          return res.status(404).json({
            success: false,
            message: `Material not found: ${item.material}`,
          })
        }

        const itemTotal = calculateItemTotal(item.quantity, item.unitPrice)

        enrichedItems.push({
          material: material._id,
          materialCode: material.code,
          materialName: material.name,
          quantity: parseInt(item.quantity),
          unit: material.unit,
          unitPrice: round(item.unitPrice),
          total: itemTotal,
        })
      }

      grn.items = enrichedItems
      grn.subtotal = calculateGrandTotal(enrichedItems)
      grn.tax = round(parseFloat(otherFields.tax) || 0)
      grn.total = round(grn.subtotal + grn.tax)
    }

    if (supplier && supplier !== grn.supplier.toString()) {
      const supplierDoc = await Supplier.findById(supplier)
      if (!supplierDoc) {
        return res.status(404).json({ success: false, message: 'Supplier not found' })
      }
      grn.supplier = supplierDoc._id
      grn.supplierName = supplierDoc.name
    }

    Object.keys(otherFields).forEach(key => {
      if (key !== 'tax') grn[key] = otherFields[key]
    })

    await grn.save()
    await grn.populate('supplier', 'name contact')

    res.json({
      success: true,
      message: 'GRN updated successfully',
      data: grn,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Delete GRN (keep existing)
exports.deleteGRN = async (req, res, next) => {
  try {
    const grn = await GRN.findById(req.params.id)

    if (!grn) {
      return res.status(404).json({ success: false, message: 'GRN not found' })
    }

    if (grn.status === 'Approved' || grn.status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete approved or completed GRN',
      })
    }

    // Also delete associated approval if exists
    await Approval.deleteOne({ documentId: grn._id, documentType: 'GRN' })

    await grn.deleteOne()

    res.json({ success: true, message: 'GRN deleted successfully' })
  } catch (error) {
    next(error)
  }
}

// @desc    Get GRN stats (keep existing)
exports.getGRNStats = async (req, res, next) => {
  try {
    const total = await GRN.countDocuments()
    const approved = await GRN.countDocuments({ status: 'Approved' })
    const pending = await GRN.countDocuments({ status: 'Pending' })
    const rejected = await GRN.countDocuments({ status: 'Rejected' })

    const valueStats = await GRN.aggregate([
      { $group: { _id: null, totalValue: { $sum: '$total' } } },
    ])
    const totalValue = valueStats[0]?.totalValue || 0

    res.json({
      success: true,
      data: { total, approved, pending, rejected, totalValue },
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get next GRN number (keep existing)
exports.getNextNumber = async (req, res, next) => {
  try {
    const grnNumber = await generateGRNNumber()
    res.json({ success: true, data: { grnNumber } })
  } catch (error) {
    next(error)
  }
}


exports.createApprovalRecord = createApprovalRecord