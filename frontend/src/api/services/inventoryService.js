import api from '../axios'

export const inventoryService = {
  getAll: async (params = {}) => {
    const response = await api.get('/inventory', { params })
    return { data: response.data, count: response.count, summary: response.summary }
  },

  getById: async (id) => {
    const response = await api.get(`/inventory/${id}`)
    return response.data
  },

  getMovements: async (id) => {
    const response = await api.get(`/inventory/${id}/movements`)
    return response.data
  },

  getLowStockAlerts: async () => {
    const response = await api.get('/inventory/alerts/low-stock')
    return { data: response.data, count: response.count }
  },

  getStats: async () => {
    const response = await api.get('/inventory/stats')
    return response.data
  },
}

export default inventoryService