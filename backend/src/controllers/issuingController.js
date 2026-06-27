const Issuing = require('../models/Issuing')
const Material = require('../models/Material')
const Customer = require('../models/Customer')
const Approval = require('../models/Approval')
const ApprovalConfig = require('../models/ApprovalConfig')
const { calculateItemTotal, round } = require('../utils/currency')
const { getAvailableStock } = require('../utils/stockHelper')

const generateIssueNumber = async () => {
  const count = await Issuing.countDocuments()
  const number = String(count + 1).padStart(3, '0')
  return `ISS-${number}`
}

// ─── Helper: Create approval record ──────────────────────────────────────
const createApprovalRecord = async ({
  documentType, documentId, documentNumber, module,
  submittedBy, submittedByName, partyName, amount, itemsCount
}) => {
  console.log(`🔵 Creating approval for ${module}:`, { documentNumber, amount })

  const config = await ApprovalConfig.findOne({ moduleKey: module })

  if (!config) {
    console.log(`⚠️ No approval config found for ${module}`)
    return null
  }

  if (!config.enabled) {
    console.log(`⚠️ Approval disabled for ${module}`)
    return null
  }

  if (amount < config.autoApproveBelow) {
    console.log(`✅ Auto-approved (below threshold): ${amount} < ${config.autoApproveBelow}`)
    return null
  }

  const applicableLevel = config.levels.find(level => {
    const min = level.minAmount || 0
    const max = level.maxAmount || Infinity
    return amount >= min && amount <= max
  }) || config.levels[0]

  if (!applicableLevel || applicableLevel.approvers.length === 0) {
    console.warn(`⚠️ No approvers configured for ${module}`)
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

  console.log(`✅ Approval created: ${approval._id}`)
  return approval
}

// ─── Validate payment data based on method ───────────────────────────────
const validatePayment = (payment) => {
  const { paymentMethod, amount, chequeNumber, chequeDate, bankName, referenceNumber } = payment

  if (!paymentMethod) return { valid: false, message: 'Payment method is required' }
  if (!amount || amount <= 0) return { valid: false, message: 'Payment amount must be greater than 0' }

  if (paymentMethod === 'Cheque') {
    if (!chequeNumber) return { valid: false, message: 'Cheque number is required' }
    if (!chequeDate) return { valid: false, message: 'Cheque date is required' }
    if (!bankName) return { valid: false, message: 'Bank name is required for cheque' }
  }

  if (['Card', 'Bank Transfer'].includes(paymentMethod) && !referenceNumber) {
    return { valid: false, message: `Reference number is required for ${paymentMethod}` }
  }

  return { valid: true }
}

// @desc    Get all issuings
exports.getIssuings = async (req, res, next) => {
  try {
    const { search, status, issueType, department } = req.query
    const query = {}

    if (search) {
      query.$or = [
        { issueNumber: { $regex: search, $options: 'i' } },
        { issuedTo: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { invoiceNumber: { $regex: search, $options: 'i' } },
      ]
    }
    if (status) query.status = status
    if (issueType) query.issueType = issueType
    if (department) query.department = department

    const issuings = await Issuing.find(query)
      .populate('customer', 'name contact phone')
      .populate('createdBy', 'name username')
      .sort({ createdAt: -1 })

    res.json({ success: true, count: issuings.length, data: issuings })
  } catch (error) {
    next(error)
  }
}

// @desc    Get single issuing
exports.getIssuingById = async (req, res, next) => {
  try {
    const issuing = await Issuing.findById(req.params.id)
      .populate('items.material')
      .populate('customer')
      .populate('createdBy', 'name username email')
      .populate('receivablePayments.receivedBy', 'name username')

    if (!issuing) {
      return res.status(404).json({ success: false, message: 'Issuing not found' })
    }

    res.json({ success: true, data: issuing })
  } catch (error) {
    next(error)
  }
}

// @desc    Create issuing
exports.createIssuing = async (req, res, next) => {
  try {
    const {
      issueType, items, issueDate, issuedTo, department,
      customer, invoiceNumber, dueDate,
      initialPayments,
      purpose, authorizedBy, remarks, tax, discount
    } = req.body

    if (!issueType || !['Internal', 'Customer'].includes(issueType)) {
      return res.status(400).json({ success: false, message: 'Valid issue type is required' })
    }

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one item is required' })
    }

    let customerDoc = null
    if (issueType === 'Internal') {
      if (!department || !issuedTo) {
        return res.status(400).json({
          success: false,
          message: 'Department and Issued To are required for internal issuing'
        })
      }
    } else if (issueType === 'Customer') {
      if (!customer) {
        return res.status(400).json({ success: false, message: 'Customer is required' })
      }
      customerDoc = await Customer.findById(customer)
      if (!customerDoc) {
        return res.status(404).json({ success: false, message: 'Customer not found' })
      }
    }

    // Validate items + stock
    const enrichedItems = []
    let subtotal = 0

    for (const item of items) {
      const material = await Material.findById(item.material)
      if (!material) {
        return res.status(404).json({
          success: false,
          message: `Material not found: ${item.material}`
        })
      }

      const requestedQty = parseInt(item.quantity)
      if (!requestedQty || requestedQty <= 0) {
        return res.status(400).json({
          success: false,
          message: `Invalid quantity for ${material.name}`
        })
      }

      const availableStock = await getAvailableStock(material._id)
      if (requestedQty > availableStock) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${material.name}". Available: ${availableStock} ${material.unit}, Requested: ${requestedQty} ${material.unit}`,
        })
      }

      const unitPrice = parseFloat(item.unitPrice) || 0
      const itemTotal = calculateItemTotal(requestedQty, unitPrice)
      subtotal += itemTotal

      enrichedItems.push({
        material: material._id,
        materialCode: material.code,
        materialName: material.name,
        quantity: requestedQty,
        unit: material.unit,
        unitPrice: round(unitPrice),
        total: itemTotal,
      })
    }

    const taxAmount = round(parseFloat(tax) || 0)
    const discountAmount = round(parseFloat(discount) || 0)
    const total = round(subtotal + taxAmount - discountAmount)

    // Validate Customer Payments
    let validatedPayments = []
    if (issueType === 'Customer') {
      if (!initialPayments || initialPayments.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'At least one payment method is required for customer issuing'
        })
      }

      let totalPayment = 0
      for (const payment of initialPayments) {
        const validation = validatePayment(payment)
        if (!validation.valid) {
          return res.status(400).json({ success: false, message: validation.message })
        }

        totalPayment += parseFloat(payment.amount)

        let paymentStatus = 'Cleared'
        if (payment.paymentMethod === 'Cheque') paymentStatus = 'Pending'
        if (['Bank Transfer', 'Credit'].includes(payment.paymentMethod)) paymentStatus = 'Cleared'

        validatedPayments.push({
          paymentMethod: payment.paymentMethod,
          amount: round(parseFloat(payment.amount)),
          chequeNumber: payment.chequeNumber || undefined,
          chequeDate: payment.chequeDate || undefined,
          bankName: payment.bankName || undefined,
          referenceNumber: payment.referenceNumber || undefined,
          status: paymentStatus,
          notes: payment.notes || undefined,
        })
      }

      totalPayment = round(totalPayment)
      if (totalPayment > total + 0.01) {
        return res.status(400).json({
          success: false,
          message: `Total payments (${totalPayment}) cannot exceed invoice total (${total})`
        })
      }
    }

    const issueNumber = await generateIssueNumber()

    const issuingData = {
      issueNumber,
      issueDate: issueDate || Date.now(),
      issueType,
      items: enrichedItems,
      subtotal: round(subtotal),
      tax: taxAmount,
      discount: discountAmount,
      total,
      purpose,
      authorizedBy,
      remarks,
      createdBy: req.user._id,
    }

    if (issueType === 'Internal') {
      issuingData.department = department
      issuingData.issuedTo = issuedTo
    } else {
      issuingData.customer = customerDoc._id
      issuingData.customerName = customerDoc.name
      issuingData.invoiceNumber = invoiceNumber
      issuingData.initialPayments = validatedPayments
      if (dueDate) issuingData.dueDate = dueDate
    }

    // ─── CREATE ISSUING ─────────────────────────────────────────────────
    const issuing = await Issuing.create(issuingData)
    console.log(`✅ Issuing created: ${issuing.issueNumber}`)

    // ─── ✅ CREATE APPROVAL RECORD ──────────────────────────────────────
    const partyName = issueType === 'Internal'
      ? `${issuedTo} (${department})`
      : customerDoc?.name

    const approval = await createApprovalRecord({
      documentType: 'Issuing',
      documentId: issuing._id,
      documentNumber: issuing.issueNumber,
      module: 'issuing',
      submittedBy: req.user._id,
      submittedByName: req.user.name,
      partyName,
      amount: total,
      itemsCount: enrichedItems.length,
    })

    // If no approval needed (auto-approved or disabled), mark as approved
    if (!approval) {
      issuing.status = 'Approved'
      issuing.approvedAt = new Date()
      await issuing.save()
      console.log(`✅ Auto-approved: ${issuing.issueNumber}`)
    }

    await issuing.populate('createdBy', 'name username')
    if (issueType === 'Customer') {
      await issuing.populate('customer', 'name contact')
    }

    res.status(201).json({
      success: true,
      message: approval
        ? `Issuing created and sent for approval (${approval.levelName})`
        : 'Issuing created and auto-approved',
      data: issuing,
      approval: approval ? { id: approval._id, level: approval.levelName } : null,
    })
  } catch (error) {
    console.error('❌ Create Issuing Error:', error)
    next(error)
  }
}

// @desc    Update issuing
exports.updateIssuing = async (req, res, next) => {
  try {
    const issuing = await Issuing.findById(req.params.id)

    if (!issuing) {
      return res.status(404).json({ success: false, message: 'Issuing not found' })
    }

    if (issuing.status === 'Approved' || issuing.status === 'Completed') {
      return res.status(400).json({ success: false, message: 'Cannot edit approved or completed issuing' })
    }

    const { items, ...otherFields } = req.body

    if (items && items.length > 0) {
      const enrichedItems = []
      let subtotal = 0

      for (const item of items) {
        const material = await Material.findById(item.material)
        if (!material) {
          return res.status(404).json({ success: false, message: `Material not found: ${item.material}` })
        }

        const unitPrice = parseFloat(item.unitPrice) || 0
        const itemTotal = calculateItemTotal(item.quantity, unitPrice)
        subtotal += itemTotal

        enrichedItems.push({
          material: material._id,
          materialCode: material.code,
          materialName: material.name,
          quantity: parseInt(item.quantity),
          unit: material.unit,
          unitPrice: round(unitPrice),
          total: itemTotal,
        })
      }

      issuing.items = enrichedItems
      issuing.subtotal = round(subtotal)
      issuing.tax = round(parseFloat(otherFields.tax) || 0)
      issuing.discount = round(parseFloat(otherFields.discount) || 0)
      issuing.total = round(subtotal + issuing.tax - issuing.discount)
    }

    Object.keys(otherFields).forEach(key => {
      if (!['tax', 'discount', 'subtotal', 'total'].includes(key)) {
        issuing[key] = otherFields[key]
      }
    })

    await issuing.save()
    res.json({ success: true, message: 'Issuing updated successfully', data: issuing })
  } catch (error) {
    next(error)
  }
}

// @desc    Delete issuing
exports.deleteIssuing = async (req, res, next) => {
  try {
    const issuing = await Issuing.findById(req.params.id)

    if (!issuing) {
      return res.status(404).json({ success: false, message: 'Issuing not found' })
    }

    if (issuing.status === 'Approved' || issuing.status === 'Completed') {
      return res.status(400).json({ success: false, message: 'Cannot delete approved or completed issuing' })
    }

    // Delete associated approval if exists
    await Approval.deleteOne({ documentId: issuing._id, documentType: 'Issuing' })

    await issuing.deleteOne()
    res.json({ success: true, message: 'Issuing deleted successfully' })
  } catch (error) {
    next(error)
  }
}

exports.getNextNumber = async (req, res, next) => {
  try {
    const issueNumber = await generateIssueNumber()
    res.json({ success: true, data: { issueNumber } })
  } catch (error) {
    next(error)
  }
}

exports.getStats = async (req, res, next) => {
  try {
    const total = await Issuing.countDocuments()
    const internal = await Issuing.countDocuments({ issueType: 'Internal' })
    const customer = await Issuing.countDocuments({ issueType: 'Customer' })
    const pending = await Issuing.countDocuments({ status: 'Pending' })
    const approved = await Issuing.countDocuments({ status: 'Approved' })

    res.json({
      success: true,
      data: { total, internal, customer, pending, approved },
    })
  } catch (error) {
    next(error)
  }
}

// ─── Receivables ────────────────────────────────────────────────────────
exports.getReceivables = async (req, res, next) => {
  try {
    const { search, paymentStatus, customer } = req.query

    const query = {
      issueType: 'Customer',
      $or: [
        { amountReceivable: { $gt: 0 } },
        { amountPending: { $gt: 0 } },
        { balanceAmount: { $gt: 0 } },
      ],
    }

    if (search) {
      query.$and = [{
        $or: [
          { issueNumber: { $regex: search, $options: 'i' } },
          { invoiceNumber: { $regex: search, $options: 'i' } },
          { customerName: { $regex: search, $options: 'i' } },
        ]
      }]
    }

    if (paymentStatus && paymentStatus !== 'all') query.paymentStatus = paymentStatus
    if (customer) query.customer = customer

    const receivables = await Issuing.find(query)
      .populate('customer', 'name contact phone email')
      .populate('createdBy', 'name username')
      .sort({ createdAt: -1 })

    const totalReceivable = receivables.reduce((sum, r) =>
      sum + (r.amountReceivable || 0) + (r.amountPending || 0) + (r.balanceAmount || 0), 0)
    const totalInvoiced = receivables.reduce((sum, r) => sum + (r.total || 0), 0)
    const totalPaid = receivables.reduce((sum, r) => sum + (r.amountPaid || 0), 0)

    res.json({
      success: true,
      count: receivables.length,
      data: receivables,
      summary: {
        totalReceivable: round(totalReceivable),
        totalInvoiced: round(totalInvoiced),
        totalPaid: round(totalPaid),
      },
    })
  } catch (error) {
    next(error)
  }
}

// ─── Add Payment ────────────────────────────────────────────────────────
exports.addPayment = async (req, res, next) => {
  try {
    const {
      amount, paymentMethod, paymentDate, referenceNumber,
      chequeNumber, chequeDate, bankName,
      notes, proofUrl, proofFileName
    } = req.body

    const validation = validatePayment({ paymentMethod, amount, chequeNumber, chequeDate, bankName, referenceNumber })
    if (!validation.valid) {
      return res.status(400).json({ success: false, message: validation.message })
    }

    const issuing = await Issuing.findById(req.params.id)

    if (!issuing) {
      return res.status(404).json({ success: false, message: 'Issuing not found' })
    }

    if (issuing.issueType !== 'Customer') {
      return res.status(400).json({ success: false, message: 'Payments can only be added to customer issuings' })
    }

    if (issuing.paymentStatus === 'Paid') {
      return res.status(400).json({ success: false, message: 'This invoice is already fully paid' })
    }

    const paymentAmount = round(parseFloat(amount))
    const totalOutstanding = issuing.amountReceivable + issuing.amountPending + issuing.balanceAmount

    if (paymentAmount > totalOutstanding) {
      return res.status(400).json({
        success: false,
        message: `Payment exceeds outstanding amount. Outstanding: ${totalOutstanding}, Trying to pay: ${paymentAmount}`,
      })
    }

    issuing.receivablePayments.push({
      paymentDate: paymentDate || Date.now(),
      amount: paymentAmount,
      paymentMethod,
      chequeNumber,
      chequeDate,
      bankName,
      referenceNumber,
      notes,
      proofUrl,
      proofFileName,
      receivedBy: req.user._id,
      receivedByName: req.user.name,
    })

    await issuing.save()
    await issuing.populate('customer', 'name contact')
    await issuing.populate('receivablePayments.receivedBy', 'name username')

    res.status(201).json({
      success: true,
      message: `Payment of ${paymentAmount} added successfully`,
      data: issuing,
    })
  } catch (error) {
    next(error)
  }
}

exports.getPayments = async (req, res, next) => {
  try {
    const issuing = await Issuing.findById(req.params.id)
      .populate('receivablePayments.receivedBy', 'name username')

    if (!issuing) {
      return res.status(404).json({ success: false, message: 'Issuing not found' })
    }

    res.json({
      success: true,
      data: {
        issueNumber: issuing.issueNumber,
        customerName: issuing.customerName,
        total: issuing.total,
        amountPaid: issuing.amountPaid,
        amountPending: issuing.amountPending,
        amountReceivable: issuing.amountReceivable,
        balanceAmount: issuing.balanceAmount,
        paymentStatus: issuing.paymentStatus,
        initialPayments: issuing.initialPayments,
        receivablePayments: issuing.receivablePayments,
      },
    })
  } catch (error) {
    next(error)
  }
}

exports.deletePayment = async (req, res, next) => {
  try {
    const issuing = await Issuing.findById(req.params.id)

    if (!issuing) {
      return res.status(404).json({ success: false, message: 'Issuing not found' })
    }

    const payment = issuing.receivablePayments.id(req.params.paymentId)

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' })
    }

    issuing.receivablePayments.pull(req.params.paymentId)
    await issuing.save()

    res.json({ success: true, message: 'Payment deleted successfully', data: issuing })
  } catch (error) {
    next(error)
  }
}