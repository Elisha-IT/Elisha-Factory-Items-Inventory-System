const express = require('express')
const router = express.Router()
const {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} = require('../controllers/supplierController')
const { protect } = require('../middleware/authMiddleware')

router.use(protect)

router.get('/', getSuppliers)
router.post('/', createSupplier)
router.get('/:id', getSupplierById)
router.put('/:id', updateSupplier)
router.delete('/:id', deleteSupplier)

module.exports = router