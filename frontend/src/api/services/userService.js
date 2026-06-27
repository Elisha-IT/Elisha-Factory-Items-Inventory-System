import api from '../axios'
import { ENDPOINTS } from '../endpoints'
import { FEATURES } from '../config'

const MOCK_USERS = [
  { id: 1, name: 'John Doe', username: 'john', email: 'john@system.com', role: 'Admin', status: 'Active' },
]

export const userService = {
  // Get all users
  getAll: async (params = {}) => {
    if (FEATURES.USE_MOCK_DATA) {
      await new Promise(r => setTimeout(r, 500))
      return { data: MOCK_USERS, count: MOCK_USERS.length }
    }
    const response = await api.get(ENDPOINTS.USERS.LIST, { params })
    return { data: response.data, count: response.count }
  },

  // Get single user
  getById: async (id) => {
    if (FEATURES.USE_MOCK_DATA) return MOCK_USERS.find(u => u.id === id)
    const response = await api.get(ENDPOINTS.USERS.GET(id))
    return response.data
  },

  // Create user
  create: async (data) => {
    if (FEATURES.USE_MOCK_DATA) {
      await new Promise(r => setTimeout(r, 800))
      return { ...data, id: Date.now() }
    }
    const response = await api.post(ENDPOINTS.USERS.CREATE, data)
    return response.data
  },

  // Update user
  update: async (id, data) => {
    if (FEATURES.USE_MOCK_DATA) return { ...data, id }
    const response = await api.put(ENDPOINTS.USERS.UPDATE(id), data)
    return response.data
  },

  // Delete user
  delete: async (id) => {
    if (FEATURES.USE_MOCK_DATA) return { success: true }
    const response = await api.delete(ENDPOINTS.USERS.DELETE(id))
    return response
  },

  // Get stats
  getStats: async () => {
    if (FEATURES.USE_MOCK_DATA) {
      return { total: 5, active: 4, inactive: 1, byRole: [] }
    }
    const response = await api.get(ENDPOINTS.USERS.STATS)
    return response.data
  },
}

export default userService