const GRN = require('../models/GRN')
const Issuing = require('../models/Issuing')
const Return = require('../models/Return')

// ─── Get current available stock for a material ──────────────────────────
// ✅ Only count APPROVED and COMPLETED transactions
const getAvailableStock = async (materialId) => {
  // Total received from APPROVED GRNs only
  const grnData = await GRN.aggregate([
    { $match: { status: { $in: ['Approved', 'Completed'] } } },  // ✅ Only Approved
    { $unwind: '$items' },
    { $match: { 'items.material': materialId } },
    { $group: { _id: null, total: { $sum: '$items.quantity' } } },
  ])
  const totalIn = grnData[0]?.total || 0

  // Total issued from APPROVED Issuings only
  const issueData = await Issuing.aggregate([
    { $match: { status: { $in: ['Approved', 'Completed'] } } },  // ✅ Only Approved
    { $unwind: '$items' },
    { $match: { 'items.material': materialId } },
    { $group: { _id: null, total: { $sum: '$items.quantity' } } },
  ])
  const totalOut = issueData[0]?.total || 0

  // Total returned from APPROVED Returns only
  const returnData = await Return.aggregate([
    { $match: { status: { $in: ['Approved', 'Completed'] } } },  // ✅ Only Approved
    { $unwind: '$items' },
    { $match: { 'items.material': materialId } },
    { $group: { _id: null, total: { $sum: '$items.returnQty' } } },
  ])
  const totalReturns = returnData[0]?.total || 0

  return Math.max(0, totalIn - totalOut - totalReturns)
}

module.exports = { getAvailableStock }