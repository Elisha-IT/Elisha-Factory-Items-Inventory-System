const express = require('express')
const router = express.Router()
const {
  getGRNs,
  getGRNById,
  createGRN,
  updateGRN,
  deleteGRN,
  getGRNStats,
  getNextNumber,
} = require('../controllers/grnController')
const { protect } = require('../middleware/authMiddleware')

router.use(protect)

// ✅ SPECIFIC ROUTES FIRST
router.get('/stats', getGRNStats)
router.get('/next-number', getNextNumber)

// ✅ GENERAL ROUTES
router.get('/', getGRNs)
router.post('/', createGRN)

// ✅ ID ROUTES LAST (they catch everything)
router.get('/:id', getGRNById)
router.put('/:id', updateGRN)
router.delete('/:id', deleteGRN)

module.exports = router