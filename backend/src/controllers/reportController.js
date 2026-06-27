const { generateGRNPDF, generateIssuingPDF, generateInventoryPDF } = require('../utils/pdfGenerator')
const GRN = require('../models/GRN')
const Issuing = require('../models/Issuing')
const Return = require('../models/Return')
const Material = require('../models/Material')

// @desc    Download GRN PDF
exports.downloadGRNPDF = async (req, res, next) => {
  try {
    const grn = await GRN.findById(req.params.id)
      .populate('supplier')
      .populate('createdBy', 'name')

    if (!grn) {
      return res.status(404).json({ success: false, message: 'GRN not found' })
    }

    const pdfBuffer = await generateGRNPDF(grn)

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename=${grn.grnNumber}.pdf`)
    res.send(pdfBuffer)
  } catch (error) {
    next(error)
  }
}

// @desc    Download Issuing PDF (Invoice)
exports.downloadIssuingPDF = async (req, res, next) => {
  try {
    const issuing = await Issuing.findById(req.params.id)
      .populate('customer')
      .populate('createdBy', 'name')

    if (!issuing) {
      return res.status(404).json({ success: false, message: 'Issuing not found' })
    }

    const pdfBuffer = await generateIssuingPDF(issuing)

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename=${issuing.issueNumber}.pdf`)
    res.send(pdfBuffer)
  } catch (error) {
    next(error)
  }
}

// @desc    Download Inventory Report
exports.downloadInventoryReport = async (req, res, next) => {
  try {
    const materials = await Material.find({ status: 'Active' }).sort({ name: 1 })

    const inventory = await Promise.all(
      materials.map(async (material) => {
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

        const stockIn = grnIn[0]?.total || 0
        const stockOut = issueOut[0]?.total || 0
        const returns = returnOut[0]?.total || 0
        const currentStock = Math.max(0, stockIn - stockOut - returns)

        let status = 'good'
        if (currentStock === 0) status = 'out'
        else if (currentStock <= material.reorderLevel) status = 'low'

        return {
          code: material.code,
          name: material.name,
          category: material.category,
          unit: material.unit,
          reorderLevel: material.reorderLevel,
          stockIn,
          stockOut,
          returns,
          currentStock,
          status,
        }
      })
    )

    const summary = {
      totalMaterials: inventory.length,
      goodCount: inventory.filter(i => i.status === 'good').length,
      lowCount: inventory.filter(i => i.status === 'low').length,
      outCount: inventory.filter(i => i.status === 'out').length,
    }

    const pdfBuffer = await generateInventoryPDF(inventory, summary)

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename=inventory-report-${Date.now()}.pdf`)
    res.send(pdfBuffer)
  } catch (error) {
    next(error)
  }
}

// @desc    Get sales report data
exports.getSalesReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query

    const dateFilter = {}
    if (startDate) dateFilter.$gte = new Date(startDate)
    if (endDate) dateFilter.$lte = new Date(endDate)

    const matchQuery = {
      issueType: 'Customer',
      ...(Object.keys(dateFilter).length && { issueDate: dateFilter }),
    }

    // Sales summary
    const salesData = await Issuing.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: null,
          totalSales: { $sum: '$total' },
          totalPaid: { $sum: '$amountPaid' },
          totalPending: { $sum: '$balanceAmount' },
          count: { $sum: 1 },
        },
      },
    ])

    // Top customers
    const topCustomers = await Issuing.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$customer',
          customerName: { $first: '$customerName' },
          totalSales: { $sum: '$total' },
          count: { $sum: 1 },
        },
      },
      { $sort: { totalSales: -1 } },
      { $limit: 10 },
    ])

    // Daily sales (last 30 days)
    const last30Days = new Date()
    last30Days.setDate(last30Days.getDate() - 30)

    const dailySales = await Issuing.aggregate([
      {
        $match: {
          issueType: 'Customer',
          issueDate: { $gte: last30Days },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$issueDate' },
          },
          totalSales: { $sum: '$total' },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ])

    res.json({
      success: true,
      data: {
        summary: salesData[0] || {
          totalSales: 0,
          totalPaid: 0,
          totalPending: 0,
          count: 0,
        },
        topCustomers,
        dailySales,
      },
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get purchase report data
exports.getPurchaseReport = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query

    const dateFilter = {}
    if (startDate) dateFilter.$gte = new Date(startDate)
    if (endDate) dateFilter.$lte = new Date(endDate)

    const matchQuery = Object.keys(dateFilter).length
      ? { receivedDate: dateFilter }
      : {}

    const purchaseData = await GRN.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$status',
          total: { $sum: '$total' },
          count: { $sum: 1 },
        },
      },
    ])

    const topSuppliers = await GRN.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$supplier',
          supplierName: { $first: '$supplierName' },
          totalPurchases: { $sum: '$total' },
          count: { $sum: 1 },
        },
      },
      { $sort: { totalPurchases: -1 } },
      { $limit: 10 },
    ])

    res.json({
      success: true,
      data: {
        purchaseData,
        topSuppliers,
      },
    })
  } catch (error) {
    next(error)
  }
}