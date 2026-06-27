const express = require('express')
const router = express.Router()
const {
  getDashboardStats,
  getRecentActivity,
  getTopMaterials,
  getCharts,
} = require('../controllers/dashboardController')
const { protect } = require('../middleware/authMiddleware')

router.use(protect)

router.get('/stats', getDashboardStats)
router.get('/recent-activity', getRecentActivity)
router.get('/top-materials', getTopMaterials)
router.get('/charts', getCharts)

module.exports = router