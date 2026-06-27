import api from '../axios'
import { ENDPOINTS } from '../endpoints'
import { FEATURES } from '../config'

export const grnService = {
  getAll: async (params = {}) => {
    const response = await api.get(ENDPOINTS.GRN.LIST, { params })
    return { data: response.data, count: response.count }
  },

  getById: async (id) => {
    const response = await api.get(ENDPOINTS.GRN.GET(id))
    return response.data
  },

  create: async (data) => {
    const response = await api.post(ENDPOINTS.GRN.CREATE, data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(ENDPOINTS.GRN.UPDATE(id), data)
    return response.data
  },

  delete: async (id) => {
    const response = await api.delete(ENDPOINTS.GRN.DELETE(id))
    return response
  },

  getStats: async () => {
    const response = await api.get('/grn/stats')
    return response.data
  },

  getNextNumber: async () => {
    const response = await api.get('/grn/next-number')
    return response.data
  },
}

export default grnService