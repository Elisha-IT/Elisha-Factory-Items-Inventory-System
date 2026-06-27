// ╔══════════════════════════════════════════════════════════════════════╗
// ║  🔧 API CONFIGURATION                                                ║
// ╚══════════════════════════════════════════════════════════════════════╝

const ENV = import.meta.env.MODE || 'development'

const API_URLS = {
  development: 'http://192.168.1.30:5000',
  production: 'https://api.yourdomain.com',
  staging: 'https://staging-api.yourdomain.com',
}

export const API_BASE_URL = API_URLS[ENV] || API_URLS.development
export const API_VERSION = 'v1'
export const API_PREFIX = `/api/${API_VERSION}`
export const API_URL = `${API_BASE_URL}${API_PREFIX}`

export const API_CONFIG = {
  timeout: 30000,
  withCredentials: false,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
}

export const TOKEN_KEY = 'invtrack_token'
export const USER_KEY = 'invtrack_user'

export const FEATURES = {
  USE_MOCK_DATA: false,        // false = use real backend
  ENABLE_LOGS: true,
  ENABLE_TOAST: true,
  AUTO_REFRESH_TOKEN: true,
}

export const PAGINATION = {
  defaultPage: 1,
  defaultLimit: 10,
  maxLimit: 100,
}

if (ENV === 'development' && FEATURES.ENABLE_LOGS) {
  console.log('%c🚀 API Config Loaded', 'color: #3b82f6; font-weight: bold;', {
    environment: ENV,
    baseURL: API_BASE_URL,
    fullURL: API_URL,
    useMockData: FEATURES.USE_MOCK_DATA,
  })
}