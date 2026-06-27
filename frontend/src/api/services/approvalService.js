import api from '../axios'

export const approvalService = {
  // Config
  getConfig: async () => {
    const response = await api.get('/approvals/config')
    return response.data
  },

  updateConfig: async (modules) => {
    const response = await api.put('/approvals/config', { modules })
    return response.data
  },

  getAvailableApprovers: async () => {
    const response = await api.get('/approvals/available-approvers')
    return { data: response.data, count: response.count }
  },

  // Pending Approvals
  getMyPending: async () => {
    const response = await api.get('/approvals/pending/me')
    return { data: response.data, count: response.count }
  },

  getHistory: async () => {
    const response = await api.get('/approvals/history')
    return { data: response.data, count: response.count }
  },

  approve: async (id, remarks = '') => {
    const response = await api.post(`/approvals/${id}/approve`, { remarks })
    return response
  },

  reject: async (id, remarks = '') => {
    const response = await api.post(`/approvals/${id}/reject`, { remarks })
    return response
  },

  getStats: async () => {
    const response = await api.get('/approvals/stats')
    return response.data
  },
}

export default approvalService