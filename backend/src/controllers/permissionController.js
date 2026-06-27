const RolePermission = require('../models/RolePermission')

// ─── Define modules and available permissions ────────────────────────────
const MODULES = [
  { name: 'Dashboard', permissions: ['view'] },
  { name: 'GRN', permissions: ['view', 'create', 'edit', 'delete', 'approve'] },
  { name: 'Goods Returns', permissions: ['view', 'create', 'edit', 'delete', 'approve'] },
  { name: 'Goods Issuing', permissions: ['view', 'create', 'edit', 'delete', 'approve'] },
  { name: 'Inventory Monitoring', permissions: ['view', 'export'] },
  { name: 'Receivables', permissions: ['view', 'create', 'edit'] },
  { name: 'User Management', permissions: ['view', 'create', 'edit', 'delete'] },
  { name: 'Supplier Management', permissions: ['view', 'create', 'edit', 'delete'] },
  { name: 'Customer Management', permissions: ['view', 'create', 'edit', 'delete'] },
  { name: 'Material Master', permissions: ['view', 'create', 'edit', 'delete'] },
  { name: 'Approval Config', permissions: ['view', 'edit'] },
  { name: 'User Permissions', permissions: ['view', 'edit'] },
]

// ─── Default permissions per role ────────────────────────────────────────
const getDefaultPermissions = (role) => {
  return MODULES.map(mod => {
    const perms = { module: mod.name }
    mod.permissions.forEach(p => {
      if (role === 'Admin') {
        perms[p] = true  // Admin gets everything
      } else if (role === 'Director') {
        perms[p] = true  // Director also gets everything except delete
        if (p === 'delete') perms[p] = false
      } else if (role === 'Manager') {
        perms[p] = ['view', 'create', 'edit', 'approve', 'export'].includes(p)
      } else if (role === 'Supervisor') {
        perms[p] = ['view', 'create', 'edit', 'approve'].includes(p)
      } else {
        // Staff - only view
        perms[p] = p === 'view'
      }
    })
    return perms
  })
}

// @desc    Get available modules
// @route   GET /api/v1/permissions/modules
exports.getModules = async (req, res, next) => {
  try {
    res.json({ success: true, data: MODULES })
  } catch (error) {
    next(error)
  }
}

// @desc    Get permissions for a role
// @route   GET /api/v1/permissions/role/:role
exports.getRolePermissions = async (req, res, next) => {
  try {
    const { role } = req.params

    if (!['Admin', 'Director', 'Manager', 'Supervisor', 'Staff'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' })
    }

    let rolePerm = await RolePermission.findOne({ role })

    // Auto-create with default permissions if doesn't exist
    if (!rolePerm) {
      rolePerm = await RolePermission.create({
        role,
        description: `Default permissions for ${role}`,
        permissions: getDefaultPermissions(role),
      })
    }

    res.json({ success: true, data: rolePerm })
  } catch (error) {
    next(error)
  }
}

// @desc    Get all role permissions
// @route   GET /api/v1/permissions/roles
exports.getAllRolePermissions = async (req, res, next) => {
  try {
    const roles = ['Admin', 'Director', 'Manager', 'Supervisor', 'Staff']
    const result = {}

    for (const role of roles) {
      let rolePerm = await RolePermission.findOne({ role })

      if (!rolePerm) {
        rolePerm = await RolePermission.create({
          role,
          description: `Default permissions for ${role}`,
          permissions: getDefaultPermissions(role),
        })
      }

      result[role] = rolePerm
    }

    res.json({ success: true, data: result })
  } catch (error) {
    next(error)
  }
}

// @desc    Update role permissions
// @route   PUT /api/v1/permissions/role/:role
exports.updateRolePermissions = async (req, res, next) => {
  try {
    const { role } = req.params
    const { permissions, description } = req.body

    if (!['Admin', 'Director', 'Manager', 'Supervisor', 'Staff'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' })
    }

    if (!permissions || !Array.isArray(permissions)) {
      return res.status(400).json({ success: false, message: 'Permissions array is required' })
    }

    // Validate permissions structure
    for (const perm of permissions) {
      if (!perm.module) {
        return res.status(400).json({ success: false, message: 'Each permission must have a module' })
      }
    }

    const updated = await RolePermission.findOneAndUpdate(
      { role },
      {
        role,
        description: description || `Permissions for ${role}`,
        permissions,
      },
      { new: true, upsert: true, runValidators: true }
    )

    res.json({
      success: true,
      message: `Permissions updated for ${role}`,
      data: updated,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Reset role to defaults
// @route   POST /api/v1/permissions/role/:role/reset
exports.resetRolePermissions = async (req, res, next) => {
  try {
    const { role } = req.params

    if (!['Admin', 'Director', 'Manager', 'Supervisor', 'Staff'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' })
    }

    const defaultPerms = getDefaultPermissions(role)

    const updated = await RolePermission.findOneAndUpdate(
      { role },
      {
        role,
        description: `Default permissions for ${role}`,
        permissions: defaultPerms,
      },
      { new: true, upsert: true }
    )

    res.json({
      success: true,
      message: `Permissions reset to defaults for ${role}`,
      data: updated,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Check user permission for a module action
// @route   GET /api/v1/permissions/check
exports.checkPermission = async (req, res, next) => {
  try {
    const { module, action } = req.query
    const user = req.user

    // Admin always has all permissions
    if (user.role === 'Admin') {
      return res.json({ success: true, hasPermission: true })
    }

    const rolePerm = await RolePermission.findOne({ role: user.role })

    if (!rolePerm) {
      return res.json({ success: true, hasPermission: false })
    }

    const modulePerm = rolePerm.permissions.find(p => p.module === module)
    const hasPermission = modulePerm ? !!modulePerm[action] : false

    res.json({ success: true, hasPermission })
  } catch (error) {
    next(error)
  }
}