import api from '../axios'
import { ENDPOINTS } from '../endpoints'
import { FEATURES } from '../config'

const MOCK_MATERIALS = [
  { id: 1, code: 'MAT-001', name: 'Office Chair', category: 'Furniture', unit: 'pcs', reorderLevel: 5, status: 'Active' },
]

export const materialService = {
  getAll: async (params = {}) => {
    if (FEATURES.USE_MOCK_DATA) {
      await new Promise(r => setTimeout(r, 500))
      return { data: MOCK_MATERIALS, count: MOCK_MATERIALS.length }
    }
    const response = await api.get(ENDPOINTS.MATERIALS.LIST, { params })
    return { data: response.data, count: response.count }
  },

  getById: async (id) => {
    if (FEATURES.USE_MOCK_DATA) return MOCK_MATERIALS.find(m => m.id === id)
    const response = await api.get(ENDPOINTS.MATERIALS.GET(id))
    return response.data
  },

  create: async (data) => {
    if (FEATURES.USE_MOCK_DATA) {
      await new Promise(r => setTimeout(r, 800))
      return { ...data, id: Date.now() }
    }
    const response = await api.post(ENDPOINTS.MATERIALS.CREATE, data)
    return response.data
  },

  update: async (id, data) => {
    if (FEATURES.USE_MOCK_DATA) return { ...data, id }
    const response = await api.put(ENDPOINTS.MATERIALS.UPDATE(id), data)
    return response.data
  },

  delete: async (id) => {
    if (FEATURES.USE_MOCK_DATA) return { success: true }
    const response = await api.delete(ENDPOINTS.MATERIALS.DELETE(id))
    return response
  },

  getNextCode: async () => {
    if (FEATURES.USE_MOCK_DATA) {
      return { code: `MAT-${String(MOCK_MATERIALS.length + 1).padStart(3, '0')}` }
    }
    const response = await api.get('/materials/next-code')
    return response.data
  },
}

export default materialService