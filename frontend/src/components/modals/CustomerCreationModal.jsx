import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { FiUsers, FiPlus, FiSave, FiEdit2, FiTrash2, FiSearch, FiX, FiPhone, FiMail, FiMapPin, FiLoader } from 'react-icons/fi'
import { formatCurrency, formatCompact, getCurrencySymbol } from '../../utils/currency'
import { customerService } from '../../api/services'

const typeColors = {
  Corporate: 'bg-blue-500/20 text-blue-400',
  Retail: 'bg-green-500/20 text-green-400',
  Wholesale: 'bg-purple-500/20 text-purple-400',
  Government: 'bg-orange-500/20 text-orange-400',
}

function CustomerCreationModal() {
  const [customers, setCustomers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetchLoading, setFetchLoading] = useState(true)

  const [formData, setFormData] = useState({
    name: '', contact: '', phone: '', email: '', address: '',
    type: '', creditLimit: '', status: 'Active', notes: ''
  })

  // ─── Fetch customers ─────────────────────────────────────────────────
  useEffect(() => {
    fetchCustomers()
  }, [])

  const fetchCustomers = async () => {
    try {
      setFetchLoading(true)
      const result = await customerService.getAll()
      setCustomers(result.data || [])
    } catch (error) {
      toast.error('Failed to load customers')
      console.error(error)
    } finally {
      setFetchLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({
      name: '', contact: '', phone: '', email: '', address: '',
      type: '', creditLimit: '', status: 'Active', notes: ''
    })
    setShowForm(false)
    setEditingCustomer(null)
  }

  const handleEdit = (customer) => {
    setEditingCustomer(customer)
    setFormData({
      name: customer.name,
      contact: customer.contact,
      phone: customer.phone,
      email: customer.email || '',
      address: customer.address || '',
      type: customer.type,
      creditLimit: customer.creditLimit || '',
      status: customer.status,
      notes: customer.notes || '',
    })
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this customer?')) return
    try {
      await customerService.delete(id)
      toast.success('Customer deleted!')
      fetchCustomers()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name || !formData.contact || !formData.phone || !formData.type) {
      toast.error('Please fill required fields!')
      return
    }

    setLoading(true)
    try {
      const dataToSend = {
        ...formData,
        creditLimit: parseFloat(formData.creditLimit) || 0,
      }

      if (editingCustomer) {
        await customerService.update(editingCustomer._id || editingCustomer.id, dataToSend)
        toast.success('Customer updated!')
      } else {
        await customerService.create(dataToSend)
        toast.success('Customer created!')
      }
      fetchCustomers()
      resetForm()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    } finally {
      setLoading(false)
    }
  }

  const filtered = customers.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.contact?.toLowerCase().includes(search.toLowerCase()) ||
    c.type?.toLowerCase().includes(search.toLowerCase())
  )

  const totalCredit = customers.reduce((sum, c) => sum + (parseFloat(c.creditLimit) || 0), 0)
  const activeCount = customers.filter(c => c.status === 'Active').length
  const corporateCount = customers.filter(c => c.type === 'Corporate').length

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-cyan-600 p-2 rounded-lg">
            <FiUsers className="text-white text-xl" />
          </div>
          <div>
            <h2 className="text-white text-xl font-bold">Customer Creation</h2>
            <p className="text-slate-400 text-sm">Manage your customers</p>
          </div>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(!showForm) }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
            showForm ? 'bg-slate-700 text-slate-300' : 'bg-cyan-600 text-white hover:bg-cyan-500'
          }`}
        >
          {showForm ? <><FiX /> Close</> : <><FiPlus /> New Customer</>}
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-white">{customers.length}</p>
          <p className="text-slate-400 text-xs">Total Customers</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-green-400">{activeCount}</p>
          <p className="text-slate-400 text-xs">Active</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-blue-400">{corporateCount}</p>
          <p className="text-slate-400 text-xs">Corporate</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-xl font-bold text-cyan-400">{formatCompact(totalCredit)}</p>
          <p className="text-slate-400 text-xs">Total Credit Limit</p>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">
            {editingCustomer ? 'Edit Customer' : 'Add New Customer'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Company / Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Acme Corporation"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Contact Person *</label>
                <input
                  type="text"
                  value={formData.contact}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  placeholder="Mr. Smith"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Phone *</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+94 77 111 2222"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="info@company.com"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Customer Type *</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value="">Select Type</option>
                  <option>Corporate</option>
                  <option>Retail</option>
                  <option>Wholesale</option>
                  <option>Government</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Credit Limit (LKR)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">{getCurrencySymbol()}</span>
                  <input
                    type="number"
                    value={formData.creditLimit}
                    onChange={(e) => setFormData({ ...formData, creditLimit: e.target.value })}
                    placeholder="500000"
                    min="0"
                    className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg pl-10 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option>Active</option>
                  <option>Inactive</option>
                </select>
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="123 Business Ave, Colombo"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold px-5 py-2.5 rounded-xl transition-all text-sm"
              >
                {loading ? <FiLoader className="animate-spin" /> : <FiSave />}
                {loading ? 'Saving...' : editingCustomer ? 'Update' : 'Create Customer'}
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
          placeholder="Search customers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
        />
      </div>

      {/* Cards */}
      {fetchLoading ? (
        <div className="py-16 text-center text-slate-400">
          <FiLoader className="animate-spin text-3xl mx-auto mb-2" />
          <p>Loading customers...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(customer => (
            <div key={customer._id || customer.id} className="bg-slate-800 border border-slate-700 rounded-xl p-5 hover:border-slate-600 transition-all">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0">
                    {customer.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-white font-semibold text-sm">{customer.name}</h4>
                    <p className="text-slate-400 text-xs">{customer.contact}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                    customer.status === 'Active' ? 'bg-green-500/20 text-green-400' : 'bg-slate-600/50 text-slate-400'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${customer.status === 'Active' ? 'bg-green-400' : 'bg-slate-500'}`}></span>
                    {customer.status}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${typeColors[customer.type] || 'bg-slate-600/50 text-slate-400'}`}>
                    {customer.type}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 mb-3">
                <div className="flex items-center gap-2 text-slate-400 text-xs">
                  <FiPhone size={12} /> <span>{customer.phone}</span>
                </div>
                {customer.email && (
                  <div className="flex items-center gap-2 text-slate-400 text-xs">
                    <FiMail size={12} /> <span className="truncate">{customer.email}</span>
                  </div>
                )}
                {customer.address && (
                  <div className="flex items-center gap-2 text-slate-400 text-xs">
                    <FiMapPin size={12} /> <span className="truncate">{customer.address}</span>
                  </div>
                )}
              </div>

              <div className="bg-slate-900/50 rounded-lg px-3 py-2 mb-3">
                <p className="text-slate-500 text-xs">Credit Limit</p>
                <p className="text-cyan-400 font-bold text-sm">{formatCurrency(customer.creditLimit || 0)}</p>
              </div>

              <div className="flex gap-2 pt-3 border-t border-slate-700">
                <button
                  onClick={() => handleEdit(customer)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-slate-300 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-all"
                >
                  <FiEdit2 size={12} /> Edit
                </button>
                <button
                  onClick={() => handleDelete(customer._id || customer.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-slate-300 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
                >
                  <FiTrash2 size={12} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!fetchLoading && filtered.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          <FiUsers className="mx-auto text-4xl mb-2" />
          <p>No customers found</p>
        </div>
      )}
    </div>
  )
}

export default CustomerCreationModal