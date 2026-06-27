const GRN = require('../models/GRN')
const Issuing = require('../models/Issuing')
const Return = require('../models/Return')
const Material = require('../models/Material')
const Supplier = require('../models/Supplier')
const Customer = require('../models/Customer')
const User = require('../models/User')
const Approval = require('../models/Approval')

// @desc    Get dashboard stats
// @route   GET /api/v1/dashboard/stats
exports.getDashboardStats = async (req, res, next) => {
  try {
    // Get all stats in parallel
    const [
      grnStats,
      issuingStats,
      returnStats,
      materialStats,
      supplierCount,
      customerCount,
      pendingApprovals,
      receivablesTotal,
    ] = await Promise.all([
      // GRN Stats
      GRN.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalValue: { $sum: '$total' },
          }
        }
      ]),

      // Issuing Stats
      Issuing.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalValue: { $sum: '$total' },
          }
        }
      ]),

      // Return Stats
      Return.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalValue: { $sum: '$total' },
          }
        }
      ]),

      // Material count
      Material.countDocuments({ status: 'Active' }),

      // Supplier count
      Supplier.countDocuments({ status: 'Active' }),

      // Customer count
      Customer.countDocuments({ status: 'Active' }),

      // Pending approvals
      Approval.countDocuments({ status: 'Pending' }),

      // Total receivables
      Issuing.aggregate([
        {
          $match: {
            issueType: 'Customer',
            $or: [
              { amountReceivable: { $gt: 0 } },
              { amountPending: { $gt: 0 } },
              { balanceAmount: { $gt: 0 } },
            ],
          }
        },
        {
          $group: {
            _id: null,
            total: {
              $sum: {
                $add: [
                  { $ifNull: ['$amountReceivable', 0] },
                  { $ifNull: ['$amountPending', 0] },
                  { $ifNull: ['$balanceAmount', 0] },
                ]
              }
            }
          }
        }
      ]),
    ])

    // Calculate GRN totals
    const grnTotal = grnStats.reduce((sum, s) => sum + s.count, 0)
    const grnApproved = grnStats.find(s => s._id === 'Approved')?.count || 0
    const grnPending = grnStats.find(s => s._id === 'Pending')?.count || 0
    const grnTotalValue = grnStats.reduce((sum, s) => sum + (s.totalValue || 0), 0)

    // Calculate Issuing totals
    const issuingTotal = issuingStats.reduce((sum, s) => sum + s.count, 0)
    const issuingApproved = issuingStats.find(s => s._id === 'Approved')?.count || 0
    const issuingPending = issuingStats.find(s => s._id === 'Pending')?.count || 0
    const issuingTotalValue = issuingStats.reduce((sum, s) => sum + (s.totalValue || 0), 0)

    // Calculate Return totals
    const returnTotal = returnStats.reduce((sum, s) => sum + s.count, 0)
    const returnTotalValue = returnStats.reduce((sum, s) => sum + (s.totalValue || 0), 0)

    // Calculate Low Stock (need to check inventory)
    const materials = await Material.find({ status: 'Active' })
    let lowStockCount = 0
    let outOfStockCount = 0
    let totalStockQuantity = 0

    for (const material of materials) {
      // Quick stock calculation
      const [grnIn, issueOut, returnOut] = await Promise.all([
        GRN.aggregate([
          { $match: { status: { $in: ['Approved', 'Completed'] } } },
          { $unwind: '$items' },
          { $match: { 'items.material': material._id } },
          { $group: { _id: null, total: { $sum: '$items.quantity' } } },
        ]),
        Issuing.aggregate([
          { $match: { status: { $in: ['Approved', 'Completed'] } } },
          { $unwind: '$items' },
          { $match: { 'items.material': material._id } },
          { $group: { _id: null, total: { $sum: '$items.quantity' } } },
        ]),
        Return.aggregate([
          { $match: { status: { $in: ['Approved', 'Completed'] } } },
          { $unwind: '$items' },
          { $match: { 'items.material': material._id } },
          { $group: { _id: null, total: { $sum: '$items.returnQty' } } },
        ]),
      ])

      const stock = Math.max(0, (grnIn[0]?.total || 0) - (issueOut[0]?.total || 0) - (returnOut[0]?.total || 0))
      totalStockQuantity += stock

      if (stock === 0) outOfStockCount++
      else if (stock <= material.reorderLevel) lowStockCount++
    }

    res.json({
      success: true,
      data: {
        grn: {
          total: grnTotal,
          approved: grnApproved,
          pending: grnPending,
          totalValue: grnTotalValue,
        },
        issuing: {
          total: issuingTotal,
          approved: issuingApproved,
          pending: issuingPending,
          totalValue: issuingTotalValue,
        },
        returns: {
          total: returnTotal,
          totalValue: returnTotalValue,
        },
        inventory: {
          totalMaterials: materialStats,
          totalStock: totalStockQuantity,
          lowStock: lowStockCount,
          outOfStock: outOfStockCount,
        },
        suppliers: supplierCount,
        customers: customerCount,
        pendingApprovals,
        totalReceivables: receivablesTotal[0]?.total || 0,
      },
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get recent activity
// @route   GET /api/v1/dashboard/recent-activity
exports.getRecentActivity = async (req, res, next) => {
  try {
    const [recentGRNs, recentIssuings, recentReturns, recentApprovals] = await Promise.all([
      GRN.find()
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      Issuing.find()
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      Return.find()
        .populate('createdBy', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      Approval.find({ status: 'Pending' })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ])

    // Combine and format
    const activities = []

    recentGRNs.forEach(grn => {
      activities.push({
        type: 'GRN',
        action: `GRN ${grn.grnNumber} Created`,
        detail: `${grn.supplierName} - ${grn.items?.length || 0} items - LKR ${grn.total?.toLocaleString()}`,
        status: grn.status,
        time: grn.createdAt,
        color: grn.status === 'Approved' ? 'bg-green-500' : grn.status === 'Pending' ? 'bg-yellow-500' : 'bg-red-500',
        icon: '📦',
      })
    })

    recentIssuings.forEach(iss => {
      activities.push({
        type: 'Issuing',
        action: `Issue ${iss.issueNumber} Created`,
        detail: `${iss.issueType === 'Internal' ? iss.issuedTo : iss.customerName} - ${iss.items?.length || 0} items - LKR ${iss.total?.toLocaleString()}`,
        status: iss.status,
        time: iss.createdAt,
        color: 'bg-purple-500',
        icon: '📤',
      })
    })

    recentReturns.forEach(ret => {
      activities.push({
        type: 'Return',
        action: `Return ${ret.returnNumber} Created`,
        detail: `${ret.supplierName} - ${ret.returnReason} - LKR ${ret.total?.toLocaleString()}`,
        status: ret.status,
        time: ret.createdAt,
        color: 'bg-red-500',
        icon: '↩️',
      })
    })

    recentApprovals.forEach(app => {
      activities.push({
        type: 'Approval',
        action: `${app.documentNumber} Pending Approval`,
        detail: `${app.documentType} - ${app.levelName} - LKR ${app.amount?.toLocaleString()}`,
        status: 'Pending',
        time: app.createdAt,
        color: 'bg-yellow-500',
        icon: '⏳',
      })
    })

    // Sort by time (newest first)
    activities.sort((a, b) => new Date(b.time) - new Date(a.time))

    // Add relative time
    const formatted = activities.slice(0, 10).map(act => {
      const now = new Date()
      const diff = now - new Date(act.time)
      const mins = Math.floor(diff / (1000 * 60))
      const hours = Math.floor(mins / 60)
      const days = Math.floor(hours / 24)

      let timeAgo
      if (days > 0) timeAgo = `${days} day${days > 1 ? 's' : ''} ago`
      else if (hours > 0) timeAgo = `${hours} hour${hours > 1 ? 's' : ''} ago`
      else if (mins > 0) timeAgo = `${mins} min${mins > 1 ? 's' : ''} ago`
      else timeAgo = 'Just now'

      return { ...act, timeAgo }
    })

    res.json({
      success: true,
      count: formatted.length,
      data: formatted,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get top materials (most issued/received)
// @route   GET /api/v1/dashboard/top-materials
exports.getTopMaterials = async (req, res, next) => {
  try {
    // Top issued materials
    const topIssued = await Issuing.aggregate([
      { $match: { status: { $in: ['Approved', 'Completed'] } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.material',
          materialName: { $first: '$items.materialName' },
          materialCode: { $first: '$items.materialCode' },
          totalQty: { $sum: '$items.quantity' },
          totalValue: { $sum: '$items.total' },
          count: { $sum: 1 },
        }
      },
      { $sort: { totalQty: -1 } },
      { $limit: 5 },
    ])

    res.json({
      success: true,
      data: { topIssued },
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get monthly chart data
// @route   GET /api/v1/dashboard/charts
exports.getCharts = async (req, res, next) => {
  try {
    // Last 6 months
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5)
    sixMonthsAgo.setDate(1)
    sixMonthsAgo.setHours(0, 0, 0, 0)

    const [grnMonthly, issuingMonthly] = await Promise.all([
      GRN.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            count: { $sum: 1 },
            totalValue: { $sum: '$total' },
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),

      Issuing.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
            },
            count: { $sum: 1 },
            totalValue: { $sum: '$total' },
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
    ])

    res.json({
      success: true,
      data: {
        grnMonthly,
        issuingMonthly,
      },
    })
  } catch (error) {
    next(error)
  }
}