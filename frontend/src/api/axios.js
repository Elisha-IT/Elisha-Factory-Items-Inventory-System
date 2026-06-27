import axios from 'axios'
import toast from 'react-hot-toast'
import { API_URL, API_CONFIG, TOKEN_KEY, FEATURES } from './config'

// ─── Create Axios Instance ────────────────────────────────────────────────
const api = axios.create({
  baseURL: API_URL,
  ...API_CONFIG,
})

// ─── Request Interceptor (Attach Token) ───────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    if (FEATURES.ENABLE_LOGS) {
      console.log(
        `%c🔵 ${config.method?.toUpperCase()} ${config.url}`,
        'color: #3b82f6; font-weight: bold;',
        config.data || ''
      )
    }

    return config
  },
  (error) => {
    if (FEATURES.ENABLE_LOGS) {
      console.error('%c❌ Request Error', 'color: #ef4444;', error)
    }
    return Promise.reject(error)
  }
)

// ─── Response Interceptor (Handle Errors) ─────────────────────────────────
api.interceptors.response.use(
  (response) => {
    if (FEATURES.ENABLE_LOGS) {
      console.log(
        `%c🟢 ${response.config.method?.toUpperCase()} ${response.config.url} [${response.status}]`,
        'color: #22c55e; font-weight: bold;',
        response.data
      )
    }
    return response.data
  },
  (error) => {
    if (FEATURES.ENABLE_LOGS) {
      console.error(
        `%c🔴 ${error.config?.method?.toUpperCase()} ${error.config?.url} [${error.response?.status || 'NETWORK'}]`,
        'color: #ef4444; font-weight: bold;',
        error.response?.data || error.message
      )
    }

    const status = error.response?.status
    const message = error.response?.data?.message || error.message

    switch (status) {
      case 400:
        if (FEATURES.ENABLE_TOAST) toast.error(message || 'Bad request')
        break
      case 401:
        if (FEATURES.ENABLE_TOAST) toast.error('Session expired. Please login again.')
        localStorage.removeItem(TOKEN_KEY)
        if (window.location.pathname !== '/') {
          window.location.href = '/'
        }
        break
      case 403:
        if (FEATURES.ENABLE_TOAST) toast.error('You do not have permission!')
        break
      case 404:
        if (FEATURES.ENABLE_TOAST) toast.error('Resource not found')
        break
      case 500:
      case 502:
      case 503:
        if (FEATURES.ENABLE_TOAST) toast.error('Server error. Please try again later.')
        break
      default:
        if (!error.response && FEATURES.ENABLE_TOAST) {
          toast.error('Network error. Check your connection.')
        }
    }

    return Promise.reject(error)
  }
)

export default api