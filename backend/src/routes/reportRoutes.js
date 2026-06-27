const express = require('express')
const router = express.Router()
const {
  downloadGRNPDF,
  downloadIssuingPDF,
  downloadInventoryReport,
  getSalesReport,
  getPurchaseReport,
} = require('../controllers/reportController')
const { protect } = require('../middleware/authMiddleware')

router.use(protect)

// PDF Downloads
router.get('/grn/:id/pdf', downloadGRNPDF)
router.get('/issuing/:id/pdf', downloadIssuingPDF)
router.get('/inventory/pdf', downloadInventoryReport)

// Report Data
router.get('/sales', getSalesReport)
router.get('/purchases', getPurchaseReport)

module.exports = router