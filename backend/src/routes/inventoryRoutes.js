const express = require('express')
const router = express.Router()
const {
  getInventory,
  getMaterialStock,
  getLowStockAlerts,
  getMovements,
  getStats,
} = require('../controllers/inventoryController')
const { protect } = require('../middleware/authMiddleware')

router.use(protect)

// Specific routes FIRST
router.get('/stats', getStats)
router.get('/alerts/low-stock', getLowStockAlerts)

// General
router.get('/', getInventory)

// ID routes LAST
router.get('/:id', getMaterialStock)
router.get('/:id/movements', getMovements)

module.exports = router