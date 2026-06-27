import api from '../axios'
import { ENDPOINTS } from '../endpoints'

export const returnService = {
  getAll: async (params = {}) => {
    const response = await api.get(ENDPOINTS.RETURNS.LIST, { params })
    return { data: response.data, count: response.count }
  },

  getById: async (id) => {
    const response = await api.get(ENDPOINTS.RETURNS.GET(id))
    return response.data
  },

  create: async (data) => {
    const response = await api.post(ENDPOINTS.RETURNS.CREATE, data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(ENDPOINTS.RETURNS.UPDATE(id), data)
    return response.data
  },

  delete: async (id) => {
    const response = await api.delete(ENDPOINTS.RETURNS.DELETE(id))
    return response
  },

  getNextNumber: async () => {
    const response = await api.get('/returns/next-number')
    return response.data
  },

  getAvailableGRNs: async () => {
    const response = await api.get('/returns/available-grns')
    return { data: response.data, count: response.count }
  },

  getStats: async () => {
    const response = await api.get('/returns/stats')
    return response.data
  },
}

export default returnService