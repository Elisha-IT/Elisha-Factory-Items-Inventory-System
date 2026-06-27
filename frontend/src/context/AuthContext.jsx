import { createContext, useContext, useState, useEffect } from 'react'
import { authService, approvalService } from '../api/services'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [pendingApprovals, setPendingApprovals] = useState([])
  const [approvalHistory, setApprovalHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (authService.isAuthenticated()) {
          const user = authService.getStoredUser()
          if (user) {
            setCurrentUser(user)
            await loadApprovals()
          }
        }
      } catch (error) {
        console.error('Auth init error:', error)
      } finally {
        setLoading(false)
      }
    }
    initAuth()
  }, [])

  const loadApprovals = async () => {
    try {
      const result = await approvalService.getMyPending()
      setPendingApprovals(result.data || [])
    } catch (error) {
      console.error('Load approvals error:', error)
    }
  }

  const login = async (username, password) => {
    try {
      const result = await authService.login({ username, password })
      setCurrentUser(result.user)
      await loadApprovals()
      return { success: true, user: result.user }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || error.message || 'Login failed',
      }
    }
  }

  const logout = async () => {
    await authService.logout()
    setCurrentUser(null)
    setPendingApprovals([])
  }

  const isAdmin = () => currentUser?.role === 'Admin'

  const canSeeApprovals = () => {
    if (!currentUser) return false
    if (isAdmin()) return true
    return ['Supervisor', 'Manager', 'Director'].includes(currentUser.role)
  }

  const getMyApprovals = () => pendingApprovals
  const getApprovalCount = () => pendingApprovals.length

  const approveItem = async (id, remarks = '') => {
    try {
      const result = await approvalService.approve(id, remarks)
      await loadApprovals()
      return result
    } catch (error) {
      console.error('Approve error:', error)
      return { success: false, error: error.response?.data?.message }
    }
  }

  const rejectItem = async (id, remarks = '') => {
    try {
      const result = await approvalService.reject(id, remarks)
      await loadApprovals()
      return result
    } catch (error) {
      console.error('Reject error:', error)
      return { success: false, error: error.response?.data?.message }
    }
  }

  const value = {
    currentUser,
    loading,
    login,
    logout,
    isAdmin,
    canSeeApprovals,
    getMyApprovals,
    getApprovalCount,
    approveItem,
    rejectItem,
    pendingApprovals,
    approvalHistory,
    refreshApprovals: loadApprovals,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}

export default AuthContext