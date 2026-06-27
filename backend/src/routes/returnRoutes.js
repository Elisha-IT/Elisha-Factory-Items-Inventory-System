const express = require('express')
const router = express.Router()
const {
  getReturns,
  getReturnById,
  createReturn,
  updateReturn,
  deleteReturn,
  getNextNumber,
  getAvailableGRNs,
  getStats,
} = require('../controllers/returnController')
const { protect } = require('../middleware/authMiddleware')

router.use(protect)

// ✅ Specific routes FIRST
router.get('/stats', getStats)
router.get('/next-number', getNextNumber)
router.get('/available-grns', getAvailableGRNs)

// General routes
router.get('/', getReturns)
router.post('/', createReturn)

// ID routes LAST
router.get('/:id', getReturnById)
router.put('/:id', updateReturn)
router.delete('/:id', deleteReturn)

module.exports = router