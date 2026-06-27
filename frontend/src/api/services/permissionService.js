import api from '../axios'

export const permissionService = {
  getModules: async () => {
    const response = await api.get('/permissions/modules')
    return { data: response.data }
  },

  getAllRoles: async () => {
    const response = await api.get('/permissions/roles')
    return response.data
  },

  getRolePermissions: async (role) => {
    const response = await api.get(`/permissions/role/${role}`)
    return response.data
  },

  updateRolePermissions: async (role, data) => {
    const response = await api.put(`/permissions/role/${role}`, data)
    return response.data
  },

  resetRolePermissions: async (role) => {
    const response = await api.post(`/permissions/role/${role}/reset`)
    return response.data
  },

  checkPermission: async (module, action) => {
    const response = await api.get('/permissions/check', { params: { module, action } })
    return response.hasPermission
  },
}

export default permissionService