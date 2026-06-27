import api from '../axios'

export const dashboardService = {
  getStats: async () => {
    const response = await api.get('/dashboard/stats')
    return response.data
  },

  getRecentActivity: async () => {
    const response = await api.get('/dashboard/recent-activity')
    return { data: response.data, count: response.count }
  },

  getTopMaterials: async () => {
    const response = await api.get('/dashboard/top-materials')
    return response.data
  },

  getCharts: async () => {
    const response = await api.get('/dashboard/charts')
    return response.data
  },
}

export default dashboardService