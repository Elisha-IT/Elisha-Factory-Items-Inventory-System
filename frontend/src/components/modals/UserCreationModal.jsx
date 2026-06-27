import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { FiUserPlus, FiSave, FiEdit2, FiTrash2, FiEye, FiEyeOff, FiSearch, FiX, FiLoader } from 'react-icons/fi'
import { userService } from '../../api/services'
import SearchableDropdown from '../SearchableDropdown'

const roleColors = {
  Admin: 'bg-red-500/20 text-red-400 border-red-500/30',
  Director: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  Manager: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  Supervisor: 'bg-green-500/20 text-green-400 border-green-500/30',
  Staff: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
}

function UserCreationModal() {
  const [users, setUsers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [showPassword, setShowPassword] = useState(false)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetchLoading, setFetchLoading] = useState(true)

  const [formData, setFormData] = useState({
    name: '', username: '', email: '', password: '', confirmPassword: '', role: '', status: 'Active'
  })

  // ─── Fetch users on mount ────────────────────────────────────────────
  useEffect(() => {
    fetchUsers()
  }, [])

  const fetchUsers = async () => {
    try {
      setFetchLoading(true)
      const result = await userService.getAll()
      setUsers(result.data || [])
    } catch (error) {
      toast.error('Failed to load users')
      console.error(error)
    } finally {
      setFetchLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({ name: '', username: '', email: '', password: '', confirmPassword: '', role: '', status: 'Active' })
    setShowForm(false)
    setEditingUser(null)
  }

  const handleEdit = (user) => {
    setEditingUser(user)
    setFormData({
      name: user.name,
      username: user.username,
      email: user.email,
      password: '',
      confirmPassword: '',
      role: user.role,
      status: user.status,
    })
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this user?')) return

    try {
      await userService.delete(id)
      toast.success('User deleted!')
      fetchUsers()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.name || !formData.username || !formData.email || !formData.role) {
      toast.error('Please fill all required fields!')
      return
    }
    if (!editingUser && !formData.password) {
      toast.error('Password is required!')
      return
    }
    if (formData.password && formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match!')
      return
    }

    setLoading(true)
    try {
      const dataToSend = { ...formData }
      delete dataToSend.confirmPassword
      if (!dataToSend.password) delete dataToSend.password

      if (editingUser) {
        await userService.update(editingUser._id || editingUser.id, dataToSend)
        toast.success('User updated!')
      } else {
        await userService.create(dataToSend)
        toast.success('User created!')
      }
      fetchUsers()
      resetForm()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    } finally {
      setLoading(false)
    }
  }

  const filteredUsers = users.filter(u =>
    u.name?.toLowerCase().includes(search.toLowerCase()) ||
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <FiUserPlus className="text-white text-xl" />
          </div>
          <div>
            <h2 className="text-white text-xl font-bold">User Creation</h2>
            <p className="text-slate-400 text-sm">Manage system users</p>
          </div>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(!showForm) }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
            showForm ? 'bg-slate-700 text-slate-300 hover:bg-slate-600' : 'bg-indigo-600 text-white hover:bg-indigo-500'
          }`}
        >
          {showForm ? <><FiX /> Close Form</> : <><FiUserPlus /> New User</>}
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">
            {editingUser ? 'Edit User' : 'Create New User'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Full Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="John Doe"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Username *</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="johndoe"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Email *</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="john@system.com"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Role *</label>
                <SearchableDropdown
  options={['Admin', 'Director', 'Manager', 'Supervisor', 'Staff'].map(r => ({
    value: r,
    label: r,
  }))}
  value={formData.role}
  onChange={(value) => setFormData({ ...formData, role: value })}
  placeholder="Select Role"
  searchPlaceholder="Search roles..."
  size="md"
/>
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">
                  Password {editingUser ? '(leave blank to keep)' : '*'}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                    {showPassword ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Confirm Password</label>
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option>Active</option>
                  <option>Inactive</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-semibold px-5 py-2.5 rounded-xl transition-all text-sm"
              >
                {loading ? <FiLoader className="animate-spin" /> : <FiSave />}
                {loading ? 'Saving...' : editingUser ? 'Update User' : 'Create User'}
              </button>
              <button type="button" onClick={resetForm} className="px-5 py-2.5 rounded-xl border border-slate-600 text-slate-300 hover:bg-slate-700 transition-all text-sm">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Search users..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Table */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
        {fetchLoading ? (
          <div className="py-16 text-center text-slate-400">
            <FiLoader className="animate-spin text-3xl mx-auto mb-2" />
            <p>Loading users...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wide">
                  <th className="text-left px-4 py-3">#</th>
                  <th className="text-left px-4 py-3">Name</th>
                  <th className="text-left px-4 py-3">Username</th>
                  <th className="text-left px-4 py-3">Email</th>
                  <th className="text-left px-4 py-3">Role</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3">Created</th>
                  <th className="text-center px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-500">No users found</td>
                  </tr>
                ) : filteredUsers.map((user, index) => (
                  <tr key={user._id || user.id} className="border-t border-slate-700/50 hover:bg-slate-700/30 transition-colors">
                    <td className="px-4 py-3 text-slate-500">{index + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                          {user.name?.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-white font-medium">{user.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-300">@{user.username}</td>
                    <td className="px-4 py-3 text-slate-300">{user.email}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${roleColors[user.role] || roleColors.Staff}`}>
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`flex items-center gap-1.5 text-xs font-medium ${user.status === 'Active' ? 'text-green-400' : 'text-slate-500'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${user.status === 'Active' ? 'bg-green-400 animate-pulse' : 'bg-slate-500'}`}></span>
                        {user.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => handleEdit(user)} className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-all">
                          <FiEdit2 size={14} />
                        </button>
                        <button onClick={() => handleDelete(user._id || user.id)} className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all">
                          <FiTrash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-4 py-3 border-t border-slate-700">
          <p className="text-slate-500 text-xs">Total: {filteredUsers.length} user(s)</p>
        </div>
      </div>
    </div>
  )
}

export default UserCreationModal