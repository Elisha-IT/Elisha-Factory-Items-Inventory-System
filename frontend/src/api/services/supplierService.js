import api from '../axios'
import { ENDPOINTS } from '../endpoints'
import { FEATURES } from '../config'

const MOCK_SUPPLIERS = [
  { id: 1, name: 'ABC Suppliers', contact: 'Mr. Johnson', phone: '+94 71 234 5678', email: 'info@abc.com', address: '123 Main St, Colombo', category: 'Electronics', status: 'Active' },
]

export const supplierService = {
  getAll: async (params = {}) => {
    if (FEATURES.USE_MOCK_DATA) {
      await new Promise(r => setTimeout(r, 500))
      return { data: MOCK_SUPPLIERS, count: MOCK_SUPPLIERS.length }
    }
    const response = await api.get(ENDPOINTS.SUPPLIERS.LIST, { params })
    return { data: response.data, count: response.count }
  },

  getById: async (id) => {
    if (FEATURES.USE_MOCK_DATA) return MOCK_SUPPLIERS.find(s => s.id === id)
    const response = await api.get(ENDPOINTS.SUPPLIERS.GET(id))
    return response.data
  },

  create: async (data) => {
    if (FEATURES.USE_MOCK_DATA) {
      await new Promise(r => setTimeout(r, 800))
      return { ...data, id: Date.now() }
    }
    const response = await api.post(ENDPOINTS.SUPPLIERS.CREATE, data)
    return response.data
  },

  update: async (id, data) => {
    if (FEATURES.USE_MOCK_DATA) return { ...data, id }
    const response = await api.put(ENDPOINTS.SUPPLIERS.UPDATE(id), data)
    return response.data
  },

  delete: async (id) => {
    if (FEATURES.USE_MOCK_DATA) return { success: true }
    const response = await api.delete(ENDPOINTS.SUPPLIERS.DELETE(id))
    return response
  },
}

export default supplierService