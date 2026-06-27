import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { FiUser, FiLock, FiEye, FiEyeOff, FiInfo } from 'react-icons/fi'
import { MdInventory } from 'react-icons/md'
import { useAuth } from '../context/AuthContext'

function Login() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [formData, setFormData] = useState({ username: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const demoAccounts = [
    { username: 'admin', password: 'admin', role: 'Admin', desc: 'Full access + all approvals' },
    { username: 'john', password: 'john123', role: 'Supervisor', desc: 'GRN & Return Level 1' },
    { username: 'jane', password: 'jane123', role: 'Manager', desc: 'GRN & Return Level 2' },
    { username: 'mike', password: 'mike123', role: 'Director', desc: 'GRN Level 3' },
    { username: 'sarah', password: 'sarah123', role: 'Supervisor', desc: 'Issuing Level 1' },
    { username: 'tom', password: 'tom123', role: 'Staff', desc: 'No approval access' },
  ]

  const validate = () => {
    const newErrors = {}
    if (!formData.username.trim()) newErrors.username = 'Username is required'
    if (!formData.password.trim()) newErrors.password = 'Password is required'
    return newErrors
  }

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: '' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      toast.error('Please fix the errors!')
      return
    }
    setLoading(true)
    await new Promise((res) => setTimeout(res, 1000))
    const result = login(formData.username, formData.password)
    if (result.success) {
      toast.success(`Welcome back, ${result.user.name}!`)
      navigate('/dashboard')
    } else {
      toast.error(result.message)
    }
    setLoading(false)
  }

  const handleQuickLogin = (account) => {
    setFormData({ username: account.username, password: account.password })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAwIDEwIEwgNDAgMTAgTSAxMCAwIEwgMTAgNDAgTSAwIDIwIEwgNDAgMjAgTSAyMCAwIEwgMjAgNDAgTSAwIDMwIEwgNDAgMzAgTSAzMCAwIEwgMzAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzMzNDE1NSIgc3Ryb2tlLXdpZHRoPSIwLjUiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-30"></div>

      <div className="relative w-[50%] max-w-4xl flex gap-6">
        {/* Login Form */}
        <div className="flex-1 bg-slate-800/70 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="bg-blue-600 p-4 rounded-2xl mb-4 shadow-lg shadow-blue-600/30">
              <MdInventory className="text-white text-4xl" />
            </div>
            <h1 className="text-2xl font-bold text-white">Inventory System</h1>
            <p className="text-slate-400 text-sm mt-1">Sign in to your account</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="text-slate-300 text-sm font-medium mb-1.5 block">Username</label>
              <div className="relative">
                <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Enter username"
                  className={`w-full bg-slate-900/50 border ${errors.username ? 'border-red-500' : 'border-slate-600'} text-white placeholder-slate-500 rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all`}
                />
              </div>
              {errors.username && <p className="text-red-400 text-xs mt-1">{errors.username}</p>}
            </div>

            <div>
              <label className="text-slate-300 text-sm font-medium mb-1.5 block">Password</label>
              <div className="relative">
                <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter password"
                  className={`w-full bg-slate-900/50 border ${errors.password ? 'border-red-500' : 'border-slate-600'} text-white placeholder-slate-500 rounded-xl pl-10 pr-12 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all`}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
              {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20 mt-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Signing in...
                </>
              ) : 'Sign In'}
            </button>
          </form>
        </div>

        {/* Demo Accounts Panel 
        <div className="hidden lg:block w-72 bg-slate-800/40 backdrop-blur-xl border border-slate-700/50 rounded-2xl shadow-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <FiInfo className="text-blue-400" />
            <h3 className="text-white font-semibold text-sm">Demo Accounts</h3>
          </div>
          <p className="text-slate-400 text-xs mb-4">
            Click to auto-fill credentials. Each role sees different approvals.
          </p>
          <div className="space-y-2">
            {demoAccounts.map((account) => (
              <button
                key={account.username}
                onClick={() => handleQuickLogin(account)}
                className={`w-full text-left p-3 rounded-xl border transition-all hover:scale-[1.02] ${
                  formData.username === account.username
                    ? 'bg-blue-600/20 border-blue-500/50'
                    : 'bg-slate-900/30 border-slate-700 hover:border-slate-500'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-white text-sm font-medium">{account.username}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    account.role === 'Admin' ? 'bg-red-500/20 text-red-400' :
                    account.role === 'Director' ? 'bg-purple-500/20 text-purple-400' :
                    account.role === 'Manager' ? 'bg-blue-500/20 text-blue-400' :
                    account.role === 'Supervisor' ? 'bg-green-500/20 text-green-400' :
                    'bg-slate-600/50 text-slate-400'
                  }`}>
                    {account.role}
                  </span>
                </div>
                <p className="text-slate-500 text-xs">{account.desc}</p>
              </button>
            ))}
          </div>
        </div>*/}
      </div>
    </div>
  )
}

export default Login