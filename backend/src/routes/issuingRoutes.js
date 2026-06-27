const express = require('express')
const router = express.Router()
const {
  getIssuings,
  getIssuingById,
  createIssuing,
  updateIssuing,
  deleteIssuing,
  getNextNumber,
  getStats,
  getReceivables,
  addPayment,
  getPayments,
  deletePayment,
} = require('../controllers/issuingController')
const { protect } = require('../middleware/authMiddleware')
const upload = require('../middleware/uploadMiddleware')

router.use(protect)

// ─── Upload payment proof (BEFORE :id routes) ────────────────────────────
router.post('/upload-proof', upload.single('proof'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No file uploaded' })
  }

  res.json({
    success: true,
    data: {
      proofUrl: `/uploads/payments/${req.file.filename}`,
      proofFileName: req.file.originalname,
    },
  })
})

// ─── Specific routes FIRST (before /:id) ─────────────────────────────────
router.get('/stats', getStats)
router.get('/next-number', getNextNumber)
router.get('/receivables', getReceivables)

// ─── General routes ──────────────────────────────────────────────────────
router.get('/', getIssuings)
router.post('/', createIssuing)

// ─── ID routes ───────────────────────────────────────────────────────────
router.get('/:id', getIssuingById)
router.put('/:id', updateIssuing)
router.delete('/:id', deleteIssuing)

// ─── Payment routes ──────────────────────────────────────────────────────
router.get('/:id/payments', getPayments)
router.post('/:id/payments', addPayment)
router.delete('/:id/payments/:paymentId', deletePayment)

module.exports = router