import api from '../axios'
import { ENDPOINTS } from '../endpoints'
import { TOKEN_KEY, USER_KEY, FEATURES } from '../config'

const MOCK_USERS = [
  { id: 1, name: 'Admin User', username: 'admin', password: 'admin', role: 'Admin', email: 'admin@system.com', avatar: 'A' },
]

export const authService = {
  // ─── Login ────────────────────────────────────────────────────────────
  login: async (credentials) => {
    if (FEATURES.USE_MOCK_DATA) {
      await new Promise(r => setTimeout(r, 800))
      const user = MOCK_USERS.find(
        u => u.username === credentials.username && u.password === credentials.password
      )
      if (!user) throw new Error('Invalid credentials!')
      const token = `mock-token-${user.id}-${Date.now()}`
      localStorage.setItem(TOKEN_KEY, token)
      localStorage.setItem(USER_KEY, JSON.stringify(user))
      return { user, token }
    }

    // Real API call
    const response = await api.post(ENDPOINTS.AUTH.LOGIN, credentials)

    // Backend returns: { success, message, data: { user, token } }
    const { user, token } = response.data

    if (token) {
      localStorage.setItem(TOKEN_KEY, token)
      localStorage.setItem(USER_KEY, JSON.stringify(user))
    }

    return { user, token }
  },

  // ─── Logout ───────────────────────────────────────────────────────────
  logout: async () => {
    if (FEATURES.USE_MOCK_DATA) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      return { success: true }
    }

    try {
      await api.post(ENDPOINTS.AUTH.LOGOUT)
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    }
    return { success: true }
  },

  // ─── Get Current User ─────────────────────────────────────────────────
  getCurrentUser: async () => {
    if (FEATURES.USE_MOCK_DATA) {
      const user = localStorage.getItem(USER_KEY)
      return user ? JSON.parse(user) : null
    }
    const response = await api.get(ENDPOINTS.AUTH.ME)
    return response.data
  },

  // ─── Register ─────────────────────────────────────────────────────────
  register: async (userData) => {
    if (FEATURES.USE_MOCK_DATA) {
      await new Promise(r => setTimeout(r, 800))
      return { success: true, user: { ...userData, id: Date.now() } }
    }
    const response = await api.post(ENDPOINTS.AUTH.REGISTER, userData)
    return response.data
  },

  // ─── Get Stored User (Local) ──────────────────────────────────────────
  getStoredUser: () => {
    const user = localStorage.getItem(USER_KEY)
    return user ? JSON.parse(user) : null
  },

  // ─── Get Token ────────────────────────────────────────────────────────
  getToken: () => localStorage.getItem(TOKEN_KEY),

  // ─── Check if logged in ───────────────────────────────────────────────
  isAuthenticated: () => !!localStorage.getItem(TOKEN_KEY),
}

export default authService