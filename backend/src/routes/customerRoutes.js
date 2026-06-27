const express = require('express')
const router = express.Router()
const {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerStats,
} = require('../controllers/customerController')
const { protect } = require('../middleware/authMiddleware')

router.use(protect)

router.get('/stats', getCustomerStats)
router.get('/', getCustomers)
router.post('/', createCustomer)
router.get('/:id', getCustomerById)
router.put('/:id', updateCustomer)
router.delete('/:id', deleteCustomer)

module.exports = router