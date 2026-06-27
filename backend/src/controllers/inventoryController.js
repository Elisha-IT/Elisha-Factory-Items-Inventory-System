const Material = require('../models/Material')
const GRN = require('../models/GRN')
const Issuing = require('../models/Issuing')
const Return = require('../models/Return')

// ─── Calculate stock for a single material ───────────────────────────────
// ✅ Only count APPROVED and COMPLETED transactions
const calculateStock = async (materialId) => {
  // ✅ Only APPROVED/COMPLETED GRNs add to stock
  const grnData = await GRN.aggregate([
    { $match: { status: { $in: ['Approved', 'Completed'] } } },
    { $unwind: '$items' },
    { $match: { 'items.material': materialId } },
    { $group: { _id: null, total: { $sum: '$items.quantity' } } },
  ])
  const stockIn = grnData[0]?.total || 0

  // ✅ Only APPROVED/COMPLETED Issuings remove from stock
  const issueData = await Issuing.aggregate([
    { $match: { status: { $in: ['Approved', 'Completed'] } } },
    { $unwind: '$items' },
    { $match: { 'items.material': materialId } },
    { $group: { _id: null, total: { $sum: '$items.quantity' } } },
  ])
  const stockOut = issueData[0]?.total || 0

  // ✅ Only APPROVED/COMPLETED Returns reduce from stock
  const returnData = await Return.aggregate([
    { $match: { status: { $in: ['Approved', 'Completed'] } } },
    { $unwind: '$items' },
    { $match: { 'items.material': materialId } },
    { $group: { _id: null, total: { $sum: '$items.returnQty' } } },
  ])
  const returns = returnData[0]?.total || 0

  const currentStock = stockIn - stockOut - returns

  return {
    stockIn,
    stockOut,
    returns,
    currentStock: Math.max(0, currentStock),
  }
}

// ─── Get status based on stock level ─────────────────────────────────────
const getStockStatus = (currentStock, reorderLevel) => {
  if (currentStock === 0) return 'out'
  if (currentStock <= reorderLevel) return 'low'
  return 'good'
}

// @desc    Get inventory overview
// @route   GET /api/v1/inventory
exports.getInventory = async (req, res, next) => {
  try {
    const { search, category, status } = req.query

    const query = { status: 'Active' }
    if (search) {
      query.$or = [
        { code: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
      ]
    }
    if (category) query.category = category

    const materials = await Material.find(query).sort({ name: 1 })

    const inventory = await Promise.all(
      materials.map(async (material) => {
        const stockData = await calculateStock(material._id)
        const stockStatus = getStockStatus(stockData.currentStock, material.reorderLevel)

        return {
          _id: material._id,
          code: material.code,
          name: material.name,
          category: material.category,
          unit: material.unit,
          reorderLevel: material.reorderLevel,
          stockIn: stockData.stockIn,
          stockOut: stockData.stockOut,
          returns: stockData.returns,
          currentStock: stockData.currentStock,
          status: stockStatus,
          description: material.description,
        }
      })
    )

    const filtered = status && status !== 'all'
      ? inventory.filter(i => i.status === status)
      : inventory

    const summary = {
      totalMaterials: filtered.length,
      totalStockValue: filtered.reduce((s, i) => s + i.currentStock, 0),
      goodCount: filtered.filter(i => i.status === 'good').length,
      lowCount: filtered.filter(i => i.status === 'low').length,
      outCount: filtered.filter(i => i.status === 'out').length,
    }

    res.json({
      success: true,
      count: filtered.length,
      data: filtered,
      summary,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get single material stock details
// @route   GET /api/v1/inventory/:id
exports.getMaterialStock = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id)
    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found' })
    }

    const stockData = await calculateStock(material._id)
    const status = getStockStatus(stockData.currentStock, material.reorderLevel)

    // ✅ Only show APPROVED transactions in recent movements
    const recentGRNs = await GRN.find({
      'items.material': material._id,
      status: { $in: ['Approved', 'Completed'] },
    })
      .populate('supplier', 'name')
      .sort({ createdAt: -1 })
      .limit(5)
      .select('grnNumber receivedDate supplierName items status')

    const recentIssuings = await Issuing.find({
      'items.material': material._id,
      status: { $in: ['Approved', 'Completed'] },
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('issueNumber issueDate issuedTo customerName items status')

    res.json({
      success: true,
      data: {
        material: {
          _id: material._id,
          code: material.code,
          name: material.name,
          category: material.category,
          unit: material.unit,
          reorderLevel: material.reorderLevel,
          description: material.description,
        },
        stock: {
          ...stockData,
          status,
        },
        recentMovements: {
          grns: recentGRNs,
          issuings: recentIssuings,
        },
      },
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get low stock alerts
// @route   GET /api/v1/inventory/alerts/low-stock
exports.getLowStockAlerts = async (req, res, next) => {
  try {
    const materials = await Material.find({ status: 'Active' })

    const alerts = []
    for (const material of materials) {
      const stockData = await calculateStock(material._id)
      const status = getStockStatus(stockData.currentStock, material.reorderLevel)

      if (status === 'low' || status === 'out') {
        alerts.push({
          _id: material._id,
          code: material.code,
          name: material.name,
          category: material.category,
          unit: material.unit,
          reorderLevel: material.reorderLevel,
          currentStock: stockData.currentStock,
          status,
        })
      }
    }

    res.json({
      success: true,
      count: alerts.length,
      data: alerts,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get stock movements (all transactions including pending)
// @route   GET /api/v1/inventory/:id/movements
exports.getMovements = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id)
    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found' })
    }

    // Get ALL transactions (including pending) for movement history
    const grns = await GRN.find({
      'items.material': material._id,
    })
      .populate('supplier', 'name')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .lean()

    const issuings = await Issuing.find({
      'items.material': material._id,
    })
      .populate('customer', 'name')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .lean()

    const returns = await Return.find({
      'items.material': material._id,
    })
      .populate('supplier', 'name')
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .lean()

    const movements = []

    grns.forEach(grn => {
      const item = grn.items.find(i => i.material.toString() === material._id.toString())
      if (item) {
        movements.push({
          type: 'IN',
          source: 'GRN',
          reference: grn.grnNumber,
          referenceId: grn._id,
          date: grn.receivedDate,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.total,
          partyName: grn.supplierName,
          status: grn.status,
          createdBy: grn.createdBy?.name,
          createdAt: grn.createdAt,
        })
      }
    })

    issuings.forEach(iss => {
      const item = iss.items.find(i => i.material.toString() === material._id.toString())
      if (item) {
        movements.push({
          type: 'OUT',
          source: 'Issuing',
          reference: iss.issueNumber,
          referenceId: iss._id,
          date: iss.issueDate,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.total,
          partyName: iss.issueType === 'Internal' ? `${iss.issuedTo} (${iss.department})` : iss.customerName,
          partyType: iss.issueType,
          status: iss.status,
          createdBy: iss.createdBy?.name,
          createdAt: iss.createdAt,
        })
      }
    })

    returns.forEach(ret => {
      const item = ret.items.find(i => i.material.toString() === material._id.toString())
      if (item) {
        movements.push({
          type: 'RETURN',
          source: 'Return',
          reference: ret.returnNumber,
          referenceId: ret._id,
          date: ret.returnDate,
          quantity: item.returnQty,
          unitPrice: item.unitPrice,
          total: item.total,
          partyName: ret.supplierName,
          reason: ret.returnReason,
          status: ret.status,
          createdBy: ret.createdBy?.name,
          createdAt: ret.createdAt,
        })
      }
    })

    // Sort by date (newest first)
    movements.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

    res.json({
      success: true,
      count: movements.length,
      data: {
        material: {
          _id: material._id,
          code: material.code,
          name: material.name,
          unit: material.unit,
        },
        movements,
      },
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get dashboard stats
// @route   GET /api/v1/inventory/stats
exports.getStats = async (req, res, next) => {
  try {
    const materials = await Material.find({ status: 'Active' })
    const totalMaterials = materials.length

    let goodCount = 0, lowCount = 0, outCount = 0
    let totalQuantity = 0

    for (const material of materials) {
      const stockData = await calculateStock(material._id)
      const status = getStockStatus(stockData.currentStock, material.reorderLevel)

      totalQuantity += stockData.currentStock
      if (status === 'good') goodCount++
      else if (status === 'low') lowCount++
      else outCount++
    }

    res.json({
      success: true,
      data: {
        totalMaterials,
        totalQuantity,
        goodCount,
        lowCount,
        outCount,
        healthScore: totalMaterials > 0 ? Math.round((goodCount / totalMaterials) * 100) : 0,
      },
    })
  } catch (error) {
    next(error)
  }
}