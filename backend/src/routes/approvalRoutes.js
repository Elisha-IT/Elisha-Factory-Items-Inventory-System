const express = require('express')
const router = express.Router()
const {
  getConfig,
  updateConfig,
  getAvailableApprovers,
  getMyPendingApprovals,
  getHistory,
  approveItem,
  rejectItem,
  getStats,
} = require('../controllers/approvalController')
const { protect } = require('../middleware/authMiddleware')

router.use(protect)

// Config
router.get('/config', getConfig)
router.put('/config', updateConfig)
router.get('/available-approvers', getAvailableApprovers)

// Pending approvals
router.get('/stats', getStats)
router.get('/pending/me', getMyPendingApprovals)
router.get('/history', getHistory)

// Actions
router.post('/:id/approve', approveItem)
router.post('/:id/reject', rejectItem)

module.exports = router