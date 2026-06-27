import api from '../axios'
import { API_URL } from '../config'

export const reportService = {
  downloadGRNPDF: async (id) => {
    const token = localStorage.getItem('invtrack_token')
    const url = `${API_URL}/reports/grn/${id}/pdf`

    try {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        const text = await response.text()
        let errorMsg = 'Failed to download PDF'
        try {
          const error = JSON.parse(text)
          errorMsg = error.message || errorMsg
        } catch (e) {
          errorMsg = text || errorMsg
        }
        throw new Error(errorMsg)
      }

      const blob = await response.blob()
      const downloadUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = `GRN-${id}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(downloadUrl)
    } catch (error) {
      console.error('Download GRN PDF error:', error)
      throw error
    }
  },

  downloadIssuingPDF: async (id) => {
    const token = localStorage.getItem('invtrack_token')
    const url = `${API_URL}/reports/issuing/${id}/pdf`

    try {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        const text = await response.text()
        let errorMsg = 'Failed to download PDF'
        try {
          const error = JSON.parse(text)
          errorMsg = error.message || errorMsg
        } catch (e) {
          errorMsg = text || errorMsg
        }
        throw new Error(errorMsg)
      }

      const blob = await response.blob()
      const downloadUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = `Invoice-${id}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(downloadUrl)
    } catch (error) {
      console.error('Download Issuing PDF error:', error)
      throw error
    }
  },

  downloadInventoryPDF: async () => {
    const token = localStorage.getItem('invtrack_token')
    const url = `${API_URL}/reports/inventory/pdf`

    try {
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        const text = await response.text()
        let errorMsg = 'Failed to download PDF'
        try {
          const error = JSON.parse(text)
          errorMsg = error.message || errorMsg
        } catch (e) {
          errorMsg = text || errorMsg
        }
        throw new Error(errorMsg)
      }

      const blob = await response.blob()
      const downloadUrl = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = downloadUrl
      link.download = `Inventory-Report-${Date.now()}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(downloadUrl)
    } catch (error) {
      console.error('Download Inventory PDF error:', error)
      throw error
    }
  },

  getSalesReport: async (params = {}) => {
    const response = await api.get('/reports/sales', { params })
    return response.data
  },

  getPurchaseReport: async (params = {}) => {
    const response = await api.get('/reports/purchases', { params })
    return response.data
  },
}

export default reportService