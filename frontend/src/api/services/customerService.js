import api from '../axios'
import { ENDPOINTS } from '../endpoints'
import { FEATURES } from '../config'

const MOCK_CUSTOMERS = [
  { id: 1, name: 'Acme Corp', contact: 'Mr. Smith', phone: '+94 77 111 2222', type: 'Corporate', status: 'Active', creditLimit: 500000 },
]

export const customerService = {
  getAll: async (params = {}) => {
    if (FEATURES.USE_MOCK_DATA) {
      await new Promise(r => setTimeout(r, 500))
      return { data: MOCK_CUSTOMERS, count: MOCK_CUSTOMERS.length }
    }
    const response = await api.get(ENDPOINTS.CUSTOMERS.LIST, { params })
    return { data: response.data, count: response.count }
  },

  getById: async (id) => {
    if (FEATURES.USE_MOCK_DATA) return MOCK_CUSTOMERS.find(c => c.id === id)
    const response = await api.get(ENDPOINTS.CUSTOMERS.GET(id))
    return response.data
  },

  create: async (data) => {
    if (FEATURES.USE_MOCK_DATA) {
      await new Promise(r => setTimeout(r, 800))
      return { ...data, id: Date.now() }
    }
    const response = await api.post(ENDPOINTS.CUSTOMERS.CREATE, data)
    return response.data
  },

  update: async (id, data) => {
    if (FEATURES.USE_MOCK_DATA) return { ...data, id }
    const response = await api.put(ENDPOINTS.CUSTOMERS.UPDATE(id), data)
    return response.data
  },

  delete: async (id) => {
    if (FEATURES.USE_MOCK_DATA) return { success: true }
    const response = await api.delete(ENDPOINTS.CUSTOMERS.DELETE(id))
    return response
  },

  getStats: async () => {
    if (FEATURES.USE_MOCK_DATA) {
      return { total: 4, active: 3, corporate: 2, totalCredit: 1500000 }
    }
    const response = await api.get('/customers/stats')
    return response.data
  },
}

export default customerService