const express = require('express')
const router = express.Router()
const {
  getModules,
  getRolePermissions,
  getAllRolePermissions,
  updateRolePermissions,
  resetRolePermissions,
  checkPermission,
} = require('../controllers/permissionController')
const { protect, adminOnly } = require('../middleware/authMiddleware')

router.use(protect)

router.get('/modules', getModules)
router.get('/check', checkPermission)
router.get('/roles', getAllRolePermissions)

// Admin only routes
router.get('/role/:role', adminOnly, getRolePermissions)
router.put('/role/:role', adminOnly, updateRolePermissions)
router.post('/role/:role/reset', adminOnly, resetRolePermissions)

module.exports = router