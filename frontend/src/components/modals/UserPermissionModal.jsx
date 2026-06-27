import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  FiShield, FiSave, FiCheck, FiX, FiLoader, FiRefreshCw,
  FiAlertCircle, FiInfo
} from 'react-icons/fi'
import { permissionService } from '../../api/services'

const roles = [
  { id: 'Admin', name: 'Admin', color: 'bg-red-500/20 text-red-400 border-red-500/30', desc: 'Full system access' },
  { id: 'Director', name: 'Director', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30', desc: 'Executive access' },
  { id: 'Manager', name: 'Manager', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30', desc: 'Manage operations' },
  { id: 'Supervisor', name: 'Supervisor', color: 'bg-green-500/20 text-green-400 border-green-500/30', desc: 'Supervise team' },
  { id: 'Staff', name: 'Staff', color: 'bg-slate-500/20 text-slate-400 border-slate-500/30', desc: 'Basic access' },
]

const permissionLabels = {
  view: { label: 'View', color: 'bg-blue-500', desc: 'Can view records' },
  create: { label: 'Create', color: 'bg-green-500', desc: 'Can create new records' },
  edit: { label: 'Edit', color: 'bg-yellow-500', desc: 'Can modify records' },
  delete: { label: 'Delete', color: 'bg-red-500', desc: 'Can delete records' },
  approve: { label: 'Approve', color: 'bg-purple-500', desc: 'Can approve transactions' },
  export: { label: 'Export', color: 'bg-teal-500', desc: 'Can export data' },
}

function UserPermissionModal() {
  const [selectedRole, setSelectedRole] = useState('Admin')
  const [modules, setModules] = useState([])
  const [permissions, setPermissions] = useState({})
  const [loading, setLoading] = useState(false)
  const [fetchLoading, setFetchLoading] = useState(true)
  const [resetting, setResetting] = useState(false)
  const [savedAt, setSavedAt] = useState(null)

  useEffect(() => {
    loadInitialData()
  }, [])

  useEffect(() => {
    if (modules.length > 0) loadRolePermissions(selectedRole)
  }, [selectedRole, modules.length])

  const loadInitialData = async () => {
    try {
      setFetchLoading(true)
      const modulesRes = await permissionService.getModules()
      setModules(modulesRes.data || [])
    } catch (error) {
      toast.error('Failed to load modules')
      console.error(error)
    } finally {
      setFetchLoading(false)
    }
  }

  const loadRolePermissions = async (role) => {
    try {
      const data = await permissionService.getRolePermissions(role)

      // Convert array to object format for easier access
      const permsObj = {}
      modules.forEach(mod => {
        permsObj[mod.name] = {}
        mod.permissions.forEach(p => {
          permsObj[mod.name][p] = false
        })
      })

      // Override with actual permissions from DB
      data.permissions?.forEach(perm => {
        if (permsObj[perm.module]) {
          Object.keys(perm).forEach(key => {
            if (key !== 'module' && key !== '_id') {
              permsObj[perm.module][key] = perm[key]
            }
          })
        }
      })

      setPermissions(permsObj)
    } catch (error) {
      toast.error('Failed to load permissions')
      console.error(error)
    }
  }

  const handleRoleChange = (roleId) => {
    setSelectedRole(roleId)
  }

  const togglePermission = (module, permission) => {
    setPermissions(prev => ({
      ...prev,
      [module]: {
        ...prev[module],
        [permission]: !prev[module]?.[permission]
      }
    }))
  }

  const toggleModuleAll = (moduleName, perms) => {
    const allChecked = perms.every(p => permissions[moduleName]?.[p])
    setPermissions(prev => {
      const updated = { ...prev }
      updated[moduleName] = {}
      perms.forEach(p => {
        updated[moduleName][p] = !allChecked
      })
      return updated
    })
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      // Convert permissions object to array format for backend
      const permissionsArray = modules.map(mod => {
        const perm = { module: mod.name }
        mod.permissions.forEach(p => {
          perm[p] = !!permissions[mod.name]?.[p]
        })
        return perm
      })

      await permissionService.updateRolePermissions(selectedRole, {
        permissions: permissionsArray,
        description: roles.find(r => r.id === selectedRole)?.desc,
      })

      setSavedAt(new Date().toLocaleTimeString())
      toast.success(`Permissions saved for ${selectedRole}!`)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save permissions')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = async () => {
    if (!confirm(`Reset ${selectedRole} permissions to defaults?`)) return

    setResetting(true)
    try {
      await permissionService.resetRolePermissions(selectedRole)
      await loadRolePermissions(selectedRole)
      toast.success(`${selectedRole} permissions reset to defaults!`)
    } catch (error) {
      toast.error('Failed to reset permissions')
    } finally {
      setResetting(false)
    }
  }

  // Calculate stats
  const totalPermissions = modules.reduce((sum, mod) => sum + mod.permissions.length, 0)
  const grantedPermissions = modules.reduce((sum, mod) => {
    return sum + mod.permissions.filter(p => permissions[mod.name]?.[p]).length
  }, 0)
  const permissionPercent = totalPermissions > 0 ? Math.round((grantedPermissions / totalPermissions) * 100) : 0

  if (fetchLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <FiLoader className="animate-spin text-4xl text-amber-400 mx-auto mb-2" />
          <p className="text-slate-400">Loading permissions...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-amber-600 p-2 rounded-lg">
            <FiShield className="text-white text-xl" />
          </div>
          <div>
            <h2 className="text-white text-xl font-bold">User Permissions</h2>
            <p className="text-slate-400 text-sm">Configure role-based access control (RBAC)</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {savedAt && (
            <span className="text-slate-400 text-xs flex items-center gap-1">
              <FiInfo size={12} /> Saved at {savedAt}
            </span>
          )}
          <button
            onClick={handleReset}
            disabled={resetting || loading}
            className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 text-slate-300 text-sm px-4 py-2.5 rounded-xl transition-all"
          >
            <FiRefreshCw className={resetting ? 'animate-spin' : ''} size={14} />
            {resetting ? 'Resetting...' : 'Reset to Default'}
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 disabled:bg-amber-800 text-white font-semibold px-5 py-2.5 rounded-xl transition-all text-sm shadow-lg shadow-amber-600/20"
          >
            {loading ? <FiLoader className="animate-spin" /> : <FiSave />}
            {loading ? 'Saving...' : 'Save Permissions'}
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-amber-600/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3">
        <FiAlertCircle className="text-amber-400 mt-0.5 shrink-0" />
        <div>
          <p className="text-amber-300 text-sm font-medium">Permission Management</p>
          <p className="text-slate-400 text-xs mt-1">
            Configure what each role can do in the system. Admin always has full access (cannot be modified for safety).
            Changes apply immediately to all users with that role.
          </p>
        </div>
      </div>

      {/* Role Selector */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {roles.map(role => (
          <button
            key={role.id}
            onClick={() => handleRoleChange(role.id)}
            className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
              selectedRole === role.id
                ? 'bg-amber-600/20 border-amber-500 ring-1 ring-amber-500/30'
                : 'bg-slate-800 border-slate-700 hover:border-slate-500'
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${role.color}`}>
                {role.name}
              </span>
              {selectedRole === role.id && (
                <FiCheck className="text-amber-400 ml-auto" />
              )}
            </div>
            <p className="text-slate-400 text-xs mt-1">{role.desc}</p>
          </button>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-slate-400 text-xs uppercase">Total Modules</p>
          <p className="text-2xl font-bold text-white mt-1">{modules.length}</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-slate-400 text-xs uppercase">Granted Permissions</p>
          <p className="text-2xl font-bold text-green-400 mt-1">{grantedPermissions} / {totalPermissions}</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-slate-400 text-xs uppercase">Access Level</p>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-2xl font-bold text-amber-400">{permissionPercent}%</p>
            <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all"
                style={{ width: `${permissionPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Permissions Matrix */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-700 flex items-center justify-between">
          <h3 className="text-white font-semibold text-sm">
            {selectedRole} Permissions Matrix
          </h3>
          <span className="text-slate-500 text-xs">
            Click cells to toggle permissions
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wide">
                <th className="text-left px-4 py-3 w-56">Module</th>
                {Object.entries(permissionLabels).map(([key, val]) => (
                  <th key={key} className="text-center px-3 py-3" title={val.desc}>
                    <span className={`inline-block w-2 h-2 rounded-full ${val.color} mr-1.5`}></span>
                    {val.label}
                  </th>
                ))}
                <th className="text-center px-3 py-3">All</th>
              </tr>
            </thead>
            <tbody>
              {modules.map((mod) => (
                <tr key={mod.name} className="border-t border-slate-700/50 hover:bg-slate-700/20 transition-colors">
                  <td className="px-4 py-3">
                    <span className="text-white font-medium">{mod.name}</span>
                  </td>
                  {Object.keys(permissionLabels).map(perm => (
                    <td key={perm} className="text-center px-3 py-3">
                      {mod.permissions.includes(perm) ? (
                        <button
                          onClick={() => togglePermission(mod.name, perm)}
                          disabled={selectedRole === 'Admin'}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 mx-auto ${
                            permissions[mod.name]?.[perm]
                              ? 'bg-green-500/20 text-green-400 border border-green-500/30 hover:bg-green-500/30'
                              : 'bg-slate-900 text-slate-600 border border-slate-700 hover:border-slate-500'
                          } ${selectedRole === 'Admin' ? 'opacity-60 cursor-not-allowed' : ''}`}
                          title={selectedRole === 'Admin' ? 'Admin has full access' : ''}
                        >
                          {permissions[mod.name]?.[perm] ? <FiCheck size={14} /> : <FiX size={14} />}
                        </button>
                      ) : (
                        <span className="text-slate-700">—</span>
                      )}
                    </td>
                  ))}
                  <td className="text-center px-3 py-3">
                    <button
                      onClick={() => toggleModuleAll(mod.name, mod.permissions)}
                      disabled={selectedRole === 'Admin'}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                        mod.permissions.every(p => permissions[mod.name]?.[p])
                          ? 'bg-green-600/20 text-green-400 hover:bg-green-600/30'
                          : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                      } ${selectedRole === 'Admin' ? 'opacity-60 cursor-not-allowed' : ''}`}
                    >
                      {mod.permissions.every(p => permissions[mod.name]?.[p]) ? 'All ✓' : 'Select All'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {selectedRole === 'Admin' && (
          <div className="px-4 py-3 bg-red-500/10 border-t border-red-500/30">
            <p className="text-red-300 text-xs flex items-center gap-2">
              <FiAlertCircle size={12} />
              Admin role has full access and cannot be modified for security reasons
            </p>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
        <p className="text-slate-400 text-xs font-semibold mb-3 uppercase tracking-wide">Permission Types</p>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {Object.entries(permissionLabels).map(([key, val]) => (
            <div key={key} className="flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${val.color}`}></span>
              <div>
                <p className="text-slate-300 text-xs font-medium">{val.label}</p>
                <p className="text-slate-500 text-xs">{val.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Role Hierarchy */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4">
        <p className="text-slate-400 text-xs font-semibold mb-3 uppercase tracking-wide">Role Hierarchy</p>
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {roles.map((role, idx) => (
            <div key={role.id} className="flex items-center gap-2 shrink-0">
              <div className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${role.color}`}>
                {role.name}
              </div>
              {idx < roles.length - 1 && <span className="text-slate-600">→</span>}
            </div>
          ))}
        </div>
        <p className="text-slate-500 text-xs mt-2">Higher roles typically have more permissions</p>
      </div>
    </div>
  )
}

export default UserPermissionModal