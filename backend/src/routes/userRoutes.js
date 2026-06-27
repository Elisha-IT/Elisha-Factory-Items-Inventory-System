const express = require('express')
const router = express.Router()
const {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  getUserStats,
} = require('../controllers/userController')
const { protect, adminOnly } = require('../middleware/authMiddleware')

// All routes are protected and admin only
router.use(protect)
router.use(adminOnly)

router.get('/stats', getUserStats)
router.get('/', getUsers)
router.post('/', createUser)
router.get('/:id', getUserById)
router.put('/:id', updateUser)
router.delete('/:id', deleteUser)

module.exports = router