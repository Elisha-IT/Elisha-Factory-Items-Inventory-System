const ApprovalConfig = require('../models/ApprovalConfig')
const Approval = require('../models/Approval')
const User = require('../models/User')
const GRN = require('../models/GRN')
const Return = require('../models/Return')
const Issuing = require('../models/Issuing')

// ─── Helper: Get module display info ─────────────────────────────────────
const moduleInfo = {
  grn: { label: 'Goods Received Note (GRN)', icon: '📦', color: 'green', type: 'GRN' },
  'goods-return': { label: 'Goods Returns', icon: '↩️', color: 'red', type: 'Return' },
  issuing: { label: 'Goods Issuing', icon: '📤', color: 'purple', type: 'Issuing' },
}

// ═══════════════════════════════════════════════════════════════════════════
// CONFIG ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════

// @desc    Get all approval configs
// @route   GET /api/v1/approvals/config
exports.getConfig = async (req, res, next) => {
  try {
    let configs = await ApprovalConfig.find()

    // Initialize default configs if none exist
    if (configs.length === 0) {
      const defaultConfigs = [
        {
          moduleKey: 'grn',
          label: 'Goods Received Note (GRN)',
          icon: '📦',
          color: 'green',
          enabled: true,
          autoApproveBelow: 0,
          levels: [
            { level: 1, name: 'Level 1 - Supervisor', approvers: [], minAmount: 0, maxAmount: null },
          ],
        },
        {
          moduleKey: 'goods-return',
          label: 'Goods Returns',
          icon: '↩️',
          color: 'red',
          enabled: true,
          autoApproveBelow: 0,
          levels: [
            { level: 1, name: 'Level 1 - Supervisor', approvers: [], minAmount: 0, maxAmount: null },
          ],
        },
        {
          moduleKey: 'issuing',
          label: 'Goods Issuing',
          icon: '📤',
          color: 'purple',
          enabled: false,
          autoApproveBelow: 0,
          levels: [
            { level: 1, name: 'Level 1 - Supervisor', approvers: [], minAmount: 0, maxAmount: null },
          ],
        },
      ]

      configs = await ApprovalConfig.insertMany(defaultConfigs)
    }

    // Convert to object format expected by frontend
    const configObject = {}
    configs.forEach(config => {
      configObject[config.moduleKey] = config.toObject()
    })

    res.json({ success: true, data: configObject })
  } catch (error) {
    next(error)
  }
}

// @desc    Update approval config
// @route   PUT /api/v1/approvals/config
exports.updateConfig = async (req, res, next) => {
  try {
    const { modules } = req.body

    if (!modules) {
      return res.status(400).json({ success: false, message: 'Modules data is required' })
    }

    // Validate
    for (const [key, config] of Object.entries(modules)) {
      if (config.enabled) {
        for (let i = 0; i < config.levels.length; i++) {
          const level = config.levels[i]
          if (!level.approvers || level.approvers.length === 0) {
            return res.status(400).json({
              success: false,
              message: `${config.label} - Level ${i + 1} requires at least one approver`,
            })
          }
        }
      }
    }

    // Update each module
    const updated = []
    for (const [key, config] of Object.entries(modules)) {
      // Normalize approvers
      const normalizedLevels = config.levels.map((level, idx) => ({
        level: idx + 1,
        name: level.name,
        minAmount: parseFloat(level.minAmount) || 0,
        maxAmount: level.maxAmount ? parseFloat(level.maxAmount) : null,
        approvers: (level.approvers || []).map(a => ({
          user: a.user || a._id || a.id,
          name: a.name,
          role: a.role,
        })),
      }))

      const result = await ApprovalConfig.findOneAndUpdate(
        { moduleKey: key },
        {
          moduleKey: key,
          label: config.label,
          icon: config.icon,
          color: config.color,
          enabled: config.enabled,
          autoApproveBelow: parseFloat(config.autoApproveBelow) || 0,
          levels: normalizedLevels,
        },
        { new: true, upsert: true, runValidators: true }
      )
      updated.push(result)
    }

    res.json({
      success: true,
      message: 'Approval configuration saved successfully',
      data: updated,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get available approvers (active users)
// @route   GET /api/v1/approvals/available-approvers
exports.getAvailableApprovers = async (req, res, next) => {
  try {
    const users = await User.find({
      status: 'Active',
      role: { $in: ['Admin', 'Director', 'Manager', 'Supervisor'] },
    }).select('_id name email role avatar')

    res.json({ success: true, count: users.length, data: users })
  } catch (error) {
    next(error)
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// APPROVAL ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════

// @desc    Get pending approvals for current user
// @route   GET /api/v1/approvals/pending/me
exports.getMyPendingApprovals = async (req, res, next) => {
  try {
    const user = req.user
    const isAdmin = user.role === 'Admin'

    const query = { status: 'Pending' }

    if (!isAdmin) {
      // Filter to only show approvals for current user
      query.$or = [
        { currentApproverIds: user._id },
        { currentApproverRoles: user.role },
      ]
    }

    const approvals = await Approval.find(query)
      .populate('submittedBy', 'name email')
      .sort({ createdAt: -1 })

    // Add timeAgo
    const formatted = approvals.map(a => {
      const obj = a.toObject()
      const now = new Date()
      const diff = now - new Date(a.createdAt)
      const hours = Math.floor(diff / (1000 * 60 * 60))
      const days = Math.floor(hours / 24)

      if (days > 0) obj.timeAgo = `${days} day${days > 1 ? 's' : ''} ago`
      else if (hours > 0) obj.timeAgo = `${hours} hour${hours > 1 ? 's' : ''} ago`
      else {
        const mins = Math.floor(diff / (1000 * 60))
        obj.timeAgo = `${mins} min${mins !== 1 ? 's' : ''} ago`
      }

      // Add display fields for frontend
      const info = moduleInfo[a.module] || {}
      obj.id = a._id  // For backward compatibility
      obj.icon = info.icon
      obj.type = info.type
      obj.supplier = obj.partyName

      return obj
    })

    res.json({ success: true, count: formatted.length, data: formatted })
  } catch (error) {
    next(error)
  }
}

// @desc    Get approval history
// @route   GET /api/v1/approvals/history
exports.getHistory = async (req, res, next) => {
  try {
    const approvals = await Approval.find({
      status: { $in: ['Approved', 'Rejected'] }
    })
      .populate('submittedBy', 'name')
      .populate('completedBy', 'name')
      .sort({ completedAt: -1 })
      .limit(100)

    const formatted = approvals.map(a => {
      const obj = a.toObject()
      const info = moduleInfo[a.module] || {}
      obj.id = a._id
      obj.icon = info.icon
      obj.type = info.type
      obj.finalStatus = a.status
      return obj
    })

    res.json({ success: true, count: formatted.length, data: formatted })
  } catch (error) {
    next(error)
  }
}

// @desc    Approve item
// @route   POST /api/v1/approvals/:id/approve
exports.approveItem = async (req, res, next) => {
  try {
    const { remarks = '' } = req.body
    const user = req.user

    const approval = await Approval.findById(req.params.id)
    if (!approval) {
      return res.status(404).json({ success: false, message: 'Approval not found' })
    }

    if (approval.status !== 'Pending') {
      return res.status(400).json({ success: false, message: 'Approval already processed' })
    }

    // Check permission
    const isAdmin = user.role === 'Admin'
    const canApprove = isAdmin ||
      approval.currentApproverIds.some(id => id.toString() === user._id.toString()) ||
      approval.currentApproverRoles.includes(user.role)

    if (!canApprove) {
      return res.status(403).json({ success: false, message: 'Not authorized to approve this' })
    }

    // Update current history entry
    const currentEntry = approval.history.find(h => h.level === approval.currentLevel && h.status === 'Pending')
    if (currentEntry) {
      currentEntry.status = 'Approved'
      currentEntry.approver = user.name
      currentEntry.approverId = user._id
      currentEntry.time = new Date()
      currentEntry.remarks = remarks
    }

    // Check if more levels exist
    if (approval.currentLevel < approval.totalLevels) {
      // Move to next level
      const config = await ApprovalConfig.findOne({ moduleKey: approval.module })
      const nextLevelConfig = config?.levels.find(l => l.level === approval.currentLevel + 1)

      if (nextLevelConfig) {
        approval.currentLevel += 1
        approval.levelName = nextLevelConfig.name
        approval.currentApproverIds = nextLevelConfig.approvers.map(a => a.user)
        approval.currentApproverRoles = [...new Set(nextLevelConfig.approvers.map(a => a.role))]

        // Add new pending entry
        approval.history.push({
          level: approval.currentLevel,
          status: 'Pending',
          approver: nextLevelConfig.approvers[0]?.name || 'Approver',
          approverId: nextLevelConfig.approvers[0]?.user,
        })

        await approval.save()

        return res.json({
          success: true,
          status: 'next-level',
          message: `Approved! Moved to ${nextLevelConfig.name}`,
          nextLevel: nextLevelConfig.name,
          data: approval,
        })
      }
    }

    // Final approval
    approval.status = 'Approved'
    approval.completedAt = new Date()
    approval.completedBy = user._id
    approval.completedByName = user.name
    approval.finalRemarks = remarks

    await approval.save()

    // Update the actual document status
    await updateDocumentStatus(approval.documentType, approval.documentId, 'Approved', user._id)

    res.json({
      success: true,
      status: 'approved',
      message: 'Fully approved!',
      data: approval,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Reject item
// @route   POST /api/v1/approvals/:id/reject
exports.rejectItem = async (req, res, next) => {
  try {
    const { remarks = '' } = req.body
    const user = req.user

    if (!remarks.trim()) {
      return res.status(400).json({ success: false, message: 'Rejection reason is required' })
    }

    const approval = await Approval.findById(req.params.id)
    if (!approval) {
      return res.status(404).json({ success: false, message: 'Approval not found' })
    }

    if (approval.status !== 'Pending') {
      return res.status(400).json({ success: false, message: 'Approval already processed' })
    }

    const isAdmin = user.role === 'Admin'
    const canApprove = isAdmin ||
      approval.currentApproverIds.some(id => id.toString() === user._id.toString()) ||
      approval.currentApproverRoles.includes(user.role)

    if (!canApprove) {
      return res.status(403).json({ success: false, message: 'Not authorized' })
    }

    // Update current history entry
    const currentEntry = approval.history.find(h => h.level === approval.currentLevel && h.status === 'Pending')
    if (currentEntry) {
      currentEntry.status = 'Rejected'
      currentEntry.approver = user.name
      currentEntry.approverId = user._id
      currentEntry.time = new Date()
      currentEntry.remarks = remarks
    }

    approval.status = 'Rejected'
    approval.completedAt = new Date()
    approval.completedBy = user._id
    approval.completedByName = user.name
    approval.finalRemarks = remarks

    await approval.save()

    // Update document status
    await updateDocumentStatus(approval.documentType, approval.documentId, 'Rejected', user._id)

    res.json({
      success: true,
      status: 'rejected',
      message: 'Rejected!',
      data: approval,
    })
  } catch (error) {
    next(error)
  }
}

// ─── Helper: Update document status ──────────────────────────────────────
const updateDocumentStatus = async (docType, docId, status, userId) => {
  let Model
  if (docType === 'GRN') Model = GRN
  else if (docType === 'Return') Model = Return
  else if (docType === 'Issuing') Model = Issuing

  if (Model) {
    const update = { status }
    if (status === 'Approved') {
      update.approvedBy = userId
      update.approvedAt = new Date()
    }
    await Model.findByIdAndUpdate(docId, update)
  }
}

// @desc    Get stats
// @route   GET /api/v1/approvals/stats
exports.getStats = async (req, res, next) => {
  try {
    const user = req.user
    const isAdmin = user.role === 'Admin'

    const baseQuery = isAdmin ? {} : {
      $or: [
        { currentApproverIds: user._id },
        { currentApproverRoles: user.role },
      ]
    }

    const pending = await Approval.countDocuments({ ...baseQuery, status: 'Pending' })
    const approved = await Approval.countDocuments({ status: 'Approved' })
    const rejected = await Approval.countDocuments({ status: 'Rejected' })

    const pendingValue = await Approval.aggregate([
      { $match: { ...baseQuery, status: 'Pending' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ])

    res.json({
      success: true,
      data: {
        pending,
        approved,
        rejected,
        pendingValue: pendingValue[0]?.total || 0,
      },
    })
  } catch (error) {
    next(error)
  }
}