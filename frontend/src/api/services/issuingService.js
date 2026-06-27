import api from '../axios'
import { ENDPOINTS } from '../endpoints'

export const issuingService = {
  // ─── Basic CRUD ────────────────────────────────────────────────────────
  getAll: async (params = {}) => {
    const response = await api.get(ENDPOINTS.ISSUING.LIST, { params })
    return { data: response.data, count: response.count }
  },

  getById: async (id) => {
    const response = await api.get(ENDPOINTS.ISSUING.GET(id))
    return response.data
  },

  create: async (data) => {
    const response = await api.post(ENDPOINTS.ISSUING.CREATE, data)
    return response.data
  },

  update: async (id, data) => {
    const response = await api.put(ENDPOINTS.ISSUING.UPDATE(id), data)
    return response.data
  },

  delete: async (id) => {
    const response = await api.delete(ENDPOINTS.ISSUING.DELETE(id))
    return response
  },

  // ─── Helpers ──────────────────────────────────────────────────────────
  getNextNumber: async () => {
    const response = await api.get('/issuing/next-number')
    return response.data
  },

  getStats: async () => {
    const response = await api.get('/issuing/stats')
    return response.data
  },

  // ─── Receivables ──────────────────────────────────────────────────────
  getReceivables: async (params = {}) => {
    const response = await api.get('/issuing/receivables', { params })
    return {
      data: response.data,
      count: response.count,
      summary: response.summary,
    }
  },

  // ─── Payments ─────────────────────────────────────────────────────────
  getPayments: async (id) => {
    const response = await api.get(`/issuing/${id}/payments`)
    return response.data
  },

  addPayment: async (id, paymentData) => {
    const response = await api.post(`/issuing/${id}/payments`, paymentData)
    return response.data
  },

  deletePayment: async (id, paymentId) => {
    const response = await api.delete(`/issuing/${id}/payments/${paymentId}`)
    return response
  },

  uploadProof: async (file) => {
    const formData = new FormData()
    formData.append('proof', file)

    const response = await api.post('/issuing/upload-proof', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return response.data
  },
}

export default issuingService