const Return = require('../models/Return')
const GRN = require('../models/GRN')
const Approval = require('../models/Approval')
const ApprovalConfig = require('../models/ApprovalConfig')
const { calculateGrandTotal, calculateItemTotal, round } = require('../utils/currency')
const { getAvailableStock } = require('../utils/stockHelper')

const generateReturnNumber = async () => {
  const count = await Return.countDocuments()
  const number = String(count + 1).padStart(3, '0')
  return `RET-${number}`
}

// ─── Helper: Create approval record ──────────────────────────────────────
const createApprovalRecord = async ({
  documentType, documentId, documentNumber, module,
  submittedBy, submittedByName, partyName, amount, itemsCount
}) => {
  const config = await ApprovalConfig.findOne({ moduleKey: module })
  if (!config || !config.enabled) return null
  if (amount < config.autoApproveBelow) return null

  const applicableLevel = config.levels.find(level => {
    const min = level.minAmount || 0
    const max = level.maxAmount || Infinity
    return amount >= min && amount <= max
  }) || config.levels[0]

  if (!applicableLevel || applicableLevel.approvers.length === 0) {
    console.warn(`No approvers configured for ${module}`)
    return null
  }

  let urgency = 'Low'
  if (amount > 50000) urgency = 'High'
  else if (amount > 10000) urgency = 'Medium'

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

// @desc    Get all returns
// @route   GET /api/v1/returns
exports.getReturns = async (req, res, next) => {
  try {
    const { search, status } = req.query
    const query = {}

    if (search) {
      query.$or = [
        { returnNumber: { $regex: search, $options: 'i' } },
        { grnNumber: { $regex: search, $options: 'i' } },
        { supplierName: { $regex: search, $options: 'i' } },
        { returnedBy: { $regex: search, $options: 'i' } },
      ]
    }
    if (status) query.status = status

    const returns = await Return.find(query)
      .populate('supplier', 'name contact')
      .populate('createdBy', 'name username')
      .sort({ createdAt: -1 })

    res.json({ success: true, count: returns.length, data: returns })
  } catch (error) {
    next(error)
  }
}

// @desc    Get single return
// @route   GET /api/v1/returns/:id
exports.getReturnById = async (req, res, next) => {
  try {
    const returnDoc = await Return.findById(req.params.id)
      .populate('supplier')
      .populate('grn')
      .populate('createdBy', 'name username email')

    if (!returnDoc) {
      return res.status(404).json({ success: false, message: 'Return not found' })
    }

    res.json({ success: true, data: returnDoc })
  } catch (error) {
    next(error)
  }
}

// @desc    Create return
// @route   POST /api/v1/returns
exports.createReturn = async (req, res, next) => {
  try {
    const { grn, items, returnDate, returnedBy, returnReason, remarks } = req.body

    const grnDoc = await GRN.findById(grn).populate('supplier')
    if (!grnDoc) {
      return res.status(404).json({ success: false, message: 'GRN not found' })
    }

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one item is required' })
    }

    if (!returnedBy) {
      return res.status(400).json({ success: false, message: 'Returned by is required' })
    }

    if (!returnReason) {
      return res.status(400).json({ success: false, message: 'Return reason is required' })
    }

    const enrichedItems = []
    for (const item of items) {
      const grnItem = grnDoc.items.find(i => i._id.toString() === item.grnItemId)

      if (!grnItem) {
        return res.status(400).json({
          success: false,
          message: `Item not found in GRN: ${item.grnItemId}`,
        })
      }

      const returnQty = parseInt(item.returnQty)

      if (!returnQty || returnQty <= 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid return quantity for ${grnItem.materialName}`
        })
      }

      if (returnQty > grnItem.quantity) {
        return res.status(400).json({
          success: false,
          message: `Return quantity exceeds received quantity for ${grnItem.materialName}. Received: ${grnItem.quantity}, Trying to return: ${returnQty}`,
        })
      }

      const availableStock = await getAvailableStock(grnItem.material)

      if (returnQty > availableStock) {
        return res.status(400).json({
          success: false,
          message: `Cannot return ${returnQty} ${grnItem.unit} of "${grnItem.materialName}". Only ${availableStock} ${grnItem.unit} available in stock.`,
          details: {
            material: grnItem.materialName,
            code: grnItem.materialCode,
            available: availableStock,
            requested: returnQty,
            unit: grnItem.unit,
          },
        })
      }

      const itemTotal = calculateItemTotal(returnQty, grnItem.unitPrice)

      enrichedItems.push({
        material: grnItem.material,
        materialCode: grnItem.materialCode,
        materialName: grnItem.materialName,
        receivedQty: grnItem.quantity,
        returnQty: returnQty,
        unit: grnItem.unit,
        unitPrice: grnItem.unitPrice,
        total: itemTotal,
        itemReason: item.itemReason || '',
      })
    }

    const subtotal = calculateGrandTotal(enrichedItems.map(i => ({
      quantity: i.returnQty,
      unitPrice: i.unitPrice,
    })))

    const returnNumber = await generateReturnNumber()

    const returnDoc = await Return.create({
      returnNumber,
      returnDate: returnDate || Date.now(),
      grn: grnDoc._id,
      grnNumber: grnDoc.grnNumber,
      supplier: grnDoc.supplier._id,
      supplierName: grnDoc.supplierName,
      returnedBy,
      returnReason,
      items: enrichedItems,
      subtotal,
      total: subtotal,
      remarks,
      createdBy: req.user._id,
    })

    // ✅ CREATE APPROVAL RECORD
    const approval = await createApprovalRecord({
      documentType: 'Return',
      documentId: returnDoc._id,
      documentNumber: returnDoc.returnNumber,
      module: 'goods-return',
      submittedBy: req.user._id,
      submittedByName: req.user.name,
      partyName: grnDoc.supplierName,
      amount: subtotal,
      itemsCount: enrichedItems.length,
    })

    if (!approval) {
      returnDoc.status = 'Approved'
      returnDoc.approvedAt = new Date()
      await returnDoc.save()
    }

    await returnDoc.populate('supplier', 'name contact')
    await returnDoc.populate('createdBy', 'name username')

    res.status(201).json({
      success: true,
      message: approval
        ? `Return created and sent for approval (${approval.levelName})`
        : 'Return created and auto-approved',
      data: returnDoc,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Update return
// @route   PUT /api/v1/returns/:id
exports.updateReturn = async (req, res, next) => {
  try {
    const returnDoc = await Return.findById(req.params.id)

    if (!returnDoc) {
      return res.status(404).json({ success: false, message: 'Return not found' })
    }

    if (returnDoc.status === 'Approved' || returnDoc.status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit approved or completed return',
      })
    }

    const { returnDate, returnedBy, returnReason, remarks } = req.body
    if (returnDate) returnDoc.returnDate = returnDate
    if (returnedBy) returnDoc.returnedBy = returnedBy
    if (returnReason) returnDoc.returnReason = returnReason
    if (remarks !== undefined) returnDoc.remarks = remarks

    await returnDoc.save()

    res.json({
      success: true,
      message: 'Return updated successfully',
      data: returnDoc,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Delete return
// @route   DELETE /api/v1/returns/:id
exports.deleteReturn = async (req, res, next) => {
  try {
    const returnDoc = await Return.findById(req.params.id)

    if (!returnDoc) {
      return res.status(404).json({ success: false, message: 'Return not found' })
    }

    if (returnDoc.status === 'Approved' || returnDoc.status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete approved or completed return',
      })
    }

    // Delete associated approval
    await Approval.deleteOne({ documentId: returnDoc._id, documentType: 'Return' })

    await returnDoc.deleteOne()
    res.json({ success: true, message: 'Return deleted successfully' })
  } catch (error) {
    next(error)
  }
}

// @desc    Get next return number
// @route   GET /api/v1/returns/next-number
exports.getNextNumber = async (req, res, next) => {
  try {
    const returnNumber = await generateReturnNumber()
    res.json({ success: true, data: { returnNumber } })
  } catch (error) {
    next(error)
  }
}

// @desc    Get GRNs available for return
// @route   GET /api/v1/returns/available-grns
exports.getAvailableGRNs = async (req, res, next) => {
  try {
    const grns = await GRN.find({
      status: { $in: ['Approved', 'Completed', 'Pending'] }
    })
      .populate('supplier', 'name contact')
      .select('grnNumber receivedDate supplierName items total status')
      .sort({ createdAt: -1 })

    res.json({ success: true, count: grns.length, data: grns })
  } catch (error) {
    next(error)
  }
}

// @desc    Get stats
// @route   GET /api/v1/returns/stats
exports.getStats = async (req, res, next) => {
  try {
    const total = await Return.countDocuments()
    const pending = await Return.countDocuments({ status: 'Pending' })
    const approved = await Return.countDocuments({ status: 'Approved' })
    const rejected = await Return.countDocuments({ status: 'Rejected' })

    const valueStats = await Return.aggregate([
      { $group: { _id: null, totalValue: { $sum: '$total' } } },
    ])
    const totalValue = valueStats[0]?.totalValue || 0

    res.json({
      success: true,
      data: { total, pending, approved, rejected, totalValue },
    })
  } catch (error) {
    next(error)
  }
}