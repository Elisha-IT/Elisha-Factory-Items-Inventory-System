import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { FiTruck, FiPlus, FiSave, FiEdit2, FiTrash2, FiSearch, FiX, FiPhone, FiMail, FiMapPin, FiLoader } from 'react-icons/fi'
import { supplierService } from '../../api/services'
import SearchableDropdown from '../SearchableDropdown'

const supplierCategories = [
  'Fabric Supplier',
  'Garment Manufacturer',
  'Accessories',
  'Packaging',
  'Printing',
  'Embroidery',
  'Logistics',
  'Other'
]

function SupplierCreationModal() {
  const [suppliers, setSuppliers] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [fetchLoading, setFetchLoading] = useState(true)

  const [formData, setFormData] = useState({
    name: '', contact: '', phone: '', email: '', address: '', category: '', status: 'Active', notes: ''
  })

  // ─── Fetch suppliers ─────────────────────────────────────────────────
  useEffect(() => {
    fetchSuppliers()
  }, [])

  const fetchSuppliers = async () => {
    try {
      setFetchLoading(true)
      const result = await supplierService.getAll()
      setSuppliers(result.data || [])
    } catch (error) {
      toast.error('Failed to load suppliers')
      console.error(error)
    } finally {
      setFetchLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({ name: '', contact: '', phone: '', email: '', address: '', category: '', status: 'Active', notes: '' })
    setShowForm(false)
    setEditingSupplier(null)
  }

  const handleEdit = (supplier) => {
    setEditingSupplier(supplier)
    setFormData({
      name: supplier.name,
      contact: supplier.contact,
      phone: supplier.phone,
      email: supplier.email || '',
      address: supplier.address || '',
      category: supplier.category || '',
      status: supplier.status,
      notes: supplier.notes || '',
    })
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this supplier?')) return
    try {
      await supplierService.delete(id)
      toast.success('Supplier deleted!')
      fetchSuppliers()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name || !formData.contact || !formData.phone) {
      toast.error('Please fill required fields!')
      return
    }

    setLoading(true)
    try {
      if (editingSupplier) {
        await supplierService.update(editingSupplier._id || editingSupplier.id, formData)
        toast.success('Supplier updated!')
      } else {
        await supplierService.create(formData)
        toast.success('Supplier created!')
      }
      fetchSuppliers()
      resetForm()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    } finally {
      setLoading(false)
    }
  }

  const filtered = suppliers.filter(s =>
    s.name?.toLowerCase().includes(search.toLowerCase()) ||
    s.contact?.toLowerCase().includes(search.toLowerCase()) ||
    s.category?.toLowerCase().includes(search.toLowerCase())
  )

  // ─── Build dropdown options ──────────────────────────────────────────
  const categoryOptions = supplierCategories.map(c => ({
    value: c,
    label: c,
  }))

  const statusOptions = [
    { value: 'Active', label: 'Active' },
    { value: 'Inactive', label: 'Inactive' },
  ]

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-teal-600 p-2 rounded-lg">
            <FiTruck className="text-white text-xl" />
          </div>
          <div>
            <h2 className="text-white text-xl font-bold">Supplier Creation</h2>
            <p className="text-slate-400 text-sm">Manage your suppliers</p>
          </div>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(!showForm) }}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
            showForm ? 'bg-slate-700 text-slate-300' : 'bg-teal-600 text-white hover:bg-teal-500'
          }`}
        >
          {showForm ? <><FiX /> Close</> : <><FiPlus /> New Supplier</>}
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">
            {editingSupplier ? 'Edit Supplier' : 'Add New Supplier'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Company Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="ABC Suppliers Ltd"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Contact Person *</label>
                <input
                  type="text"
                  value={formData.contact}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  placeholder="Mr. John"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Phone *</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+94 71 234 5678"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="info@supplier.com"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* ✅ SEARCHABLE CATEGORY DROPDOWN */}
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Category</label>
                <SearchableDropdown
                  options={categoryOptions}
                  value={formData.category}
                  onChange={(value) => setFormData({ ...formData, category: value })}
                  placeholder="Select Category"
                  searchPlaceholder="Search categories..."
                  size="md"
                />
              </div>

              {/* ✅ SEARCHABLE STATUS DROPDOWN */}
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Status</label>
                <SearchableDropdown
                  options={statusOptions}
                  value={formData.status}
                  onChange={(value) => setFormData({ ...formData, status: value })}
                  placeholder="Select Status"
                  searchPlaceholder="Search status..."
                  size="md"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-slate-400 text-xs mb-1.5 block">Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="123 Main Street, City"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 bg-teal-600 hover:bg-teal-500 disabled:bg-teal-800 text-white font-semibold px-5 py-2.5 rounded-xl transition-all text-sm"
              >
                {loading ? <FiLoader className="animate-spin" /> : <FiSave />}
                {loading ? 'Saving...' : editingSupplier ? 'Update' : 'Create Supplier'}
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
          placeholder="Search suppliers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
      </div>

      {/* Cards */}
      {fetchLoading ? (
        <div className="py-16 text-center text-slate-400">
          <FiLoader className="animate-spin text-3xl mx-auto mb-2" />
          <p>Loading suppliers...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(supplier => (
            <div key={supplier._id || supplier.id} className="bg-slate-800 border border-slate-700 rounded-xl p-5 hover:border-slate-600 transition-all">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="text-white font-semibold">{supplier.name}</h4>
                  <p className="text-slate-400 text-sm">{supplier.contact}</p>
                </div>
                <span className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                  supplier.status === 'Active' ? 'bg-green-500/20 text-green-400' : 'bg-slate-600/50 text-slate-400'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${supplier.status === 'Active' ? 'bg-green-400' : 'bg-slate-500'}`}></span>
                  {supplier.status}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-slate-400 text-sm">
                  <FiPhone size={13} />
                  <span>{supplier.phone}</span>
                </div>
                {supplier.email && (
                  <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <FiMail size={13} />
                    <span className="truncate">{supplier.email}</span>
                  </div>
                )}
                {supplier.address && (
                  <div className="flex items-center gap-2 text-slate-400 text-sm">
                    <FiMapPin size={13} />
                    <span className="truncate">{supplier.address}</span>
                  </div>
                )}
              </div>

              {supplier.category && (
                <span className="inline-block bg-teal-500/20 text-teal-400 text-xs px-2 py-0.5 rounded-full mb-3">
                  {supplier.category}
                </span>
              )}

              <div className="flex gap-2 pt-3 border-t border-slate-700">
                <button
                  onClick={() => handleEdit(supplier)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-slate-300 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-all"
                >
                  <FiEdit2 size={12} /> Edit
                </button>
                <button
                  onClick={() => handleDelete(supplier._id || supplier.id)}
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
          <FiTruck className="mx-auto text-4xl mb-2" />
          <p>No suppliers found</p>
        </div>
      )}
    </div>
  )
}

export default SupplierCreationModal