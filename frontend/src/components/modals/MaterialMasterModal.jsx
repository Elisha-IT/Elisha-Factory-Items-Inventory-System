import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { FiBox, FiPlus, FiSave, FiEdit2, FiTrash2, FiSearch, FiX, FiFilter, FiLoader } from 'react-icons/fi'
import { materialService } from '../../api/services'
import SearchableDropdown from '../SearchableDropdown'

// ─── UPDATED CATEGORIES FOR CLOTHING ────────────────────────────────────
const categories = [
  'All',
   'Blouse',
  'Cargo Pant',
  'Cargo Short',
  'Dangaree',
  'Frock',
  'Skirt',
  'Hot Short',
  'Cinen Pant',
  'Denim Pant',
  'Denim Short',
  'Children Item',
  'Swimming Item',
  'Shirt',
  'Jacket',
  ' ',
  'other'
]

const units = ['pcs', 'kg', 'ltr', 'box', 'set', 'mtr', 'roll', 'pair']

// ─── UPDATED CATEGORY COLORS FOR CLOTHING ───────────────────────────────
const categoryColors = {
  'T-Shirts': 'bg-blue-500/20 text-blue-400',
  'Shirts': 'bg-cyan-500/20 text-cyan-400',
  'Trousers': 'bg-purple-500/20 text-purple-400',
  'Shorts': 'bg-yellow-500/20 text-yellow-400',
  'Jackets': 'bg-orange-500/20 text-orange-400',
  'Kids Wear': 'bg-pink-500/20 text-pink-400',
  'Ladies Wear': 'bg-rose-500/20 text-rose-400',
  'Mens Wear': 'bg-indigo-500/20 text-indigo-400',
  'Uniforms': 'bg-green-500/20 text-green-400',
  'Other': 'bg-slate-500/20 text-slate-400',
}

function MaterialMasterModal() {
  const [materials, setMaterials] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState(null)
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('All')
  const [loading, setLoading] = useState(false)
  const [fetchLoading, setFetchLoading] = useState(true)

  const [formData, setFormData] = useState({
    code: '', name: '', category: '', unit: '', reorderLevel: '', description: '', status: 'Active'
  })

  useEffect(() => {
    fetchMaterials()
  }, [])

  const fetchMaterials = async () => {
    try {
      setFetchLoading(true)
      const result = await materialService.getAll()
      setMaterials(result.data || [])
    } catch (error) {
      toast.error('Failed to load materials')
      console.error(error)
    } finally {
      setFetchLoading(false)
    }
  }

  const resetForm = () => {
    setFormData({ code: '', name: '', category: '', unit: '', reorderLevel: '', description: '', status: 'Active' })
    setShowForm(false)
    setEditingMaterial(null)
  }

  const handleNew = async () => {
    resetForm()
    try {
      const result = await materialService.getNextCode()
      setFormData(prev => ({ ...prev, code: result.code }))
    } catch (error) {
      console.error('Failed to generate code:', error)
    }
    setShowForm(true)
  }

  const handleEdit = (material) => {
    setEditingMaterial(material)
    setFormData({
      code: material.code,
      name: material.name,
      category: material.category,
      unit: material.unit,
      reorderLevel: material.reorderLevel || '',
      description: material.description || '',
      status: material.status,
    })
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!confirm('Delete this material?')) return
    try {
      await materialService.delete(id)
      toast.success('Material deleted!')
      fetchMaterials()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name || !formData.category || !formData.unit) {
      toast.error('Please fill required fields!')
      return
    }

    setLoading(true)
    try {
      const dataToSend = {
        ...formData,
        reorderLevel: parseInt(formData.reorderLevel) || 0,
      }

      if (editingMaterial) {
        await materialService.update(editingMaterial._id || editingMaterial.id, dataToSend)
        toast.success('Material updated!')
      } else {
        await materialService.create(dataToSend)
        toast.success('Material created!')
      }
      fetchMaterials()
      resetForm()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed')
    } finally {
      setLoading(false)
    }
  }

  const filtered = materials.filter(m => {
    const matchSearch =
      m.name?.toLowerCase().includes(search.toLowerCase()) ||
      m.code?.toLowerCase().includes(search.toLowerCase()) ||
      m.description?.toLowerCase().includes(search.toLowerCase())
    const matchCategory = filterCategory === 'All' || m.category === filterCategory
    return matchSearch && matchCategory
  })

  const categoryCounts = {}
  materials.forEach(m => {
    categoryCounts[m.category] = (categoryCounts[m.category] || 0) + 1
  })

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-orange-600 p-2 rounded-lg">
            <FiBox className="text-white text-xl" />
          </div>
          <div>
            <h2 className="text-white text-xl font-bold">Material Master</h2>
            <p className="text-slate-400 text-sm">Manage clothing & apparel catalog</p>
          </div>
        </div>
        <button
          onClick={() => showForm ? resetForm() : handleNew()}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
            showForm ? 'bg-slate-700 text-slate-300' : 'bg-orange-600 text-white hover:bg-orange-500'
          }`}
        >
          {showForm ? <><FiX /> Close</> : <><FiPlus /> New Material</>}
        </button>
      </div>

      {/* Stats - Updated for clothing categories */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-white">{materials.length}</p>
          <p className="text-slate-400 text-xs">Total Items</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-green-400">{materials.filter(m => m.status === 'Active').length}</p>
          <p className="text-slate-400 text-xs">Active</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-blue-400">{categoryCounts['T-Shirts'] || 0}</p>
          <p className="text-slate-400 text-xs">T-Shirts</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-purple-400">{categoryCounts['Trousers'] || 0}</p>
          <p className="text-slate-400 text-xs">Trousers</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-pink-400">{categoryCounts['Kids Wear'] || 0}</p>
          <p className="text-slate-400 text-xs">Kids Wear</p>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">
            {editingMaterial ? 'Edit Material' : 'Add New Material'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Material Code</label>
                <input
                  type="text"
                  value={formData.code}
                  readOnly
                  className="w-full bg-slate-900 border border-slate-700 text-slate-400 rounded-lg px-3 py-2.5 text-sm cursor-not-allowed font-mono"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Material Name *</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Cotton T-Shirt Round Neck"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Category *</label>
               <SearchableDropdown
  options={categories.filter(c => c !== 'All').map(c => ({
    value: c,
    label: c,
  }))}
  value={formData.category}
  onChange={(value) => setFormData({ ...formData, category: value })}
  placeholder="Select Category"
  searchPlaceholder="Search categories..."
  size="md"
/>
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Unit *</label>
               <SearchableDropdown
  options={units.map(u => ({ value: u, label: u }))}
  value={formData.unit}
  onChange={(value) => setFormData({ ...formData, unit: value })}
  placeholder="Select Unit"
  searchPlaceholder="Search units..."
  size="md"
/>
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Reorder Level</label>
                <input
                  type="number"
                  value={formData.reorderLevel}
                  onChange={(e) => setFormData({ ...formData, reorderLevel: e.target.value })}
                  placeholder="0"
                  min="0"
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="text-slate-400 text-xs mb-1.5 block">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option>Active</option>
                  <option>Inactive</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="text-slate-400 text-xs mb-1.5 block">Description</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Size, color, fabric type..."
                  className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 bg-orange-600 hover:bg-orange-500 disabled:bg-orange-800 text-white font-semibold px-5 py-2.5 rounded-xl transition-all text-sm"
              >
                {loading ? <FiLoader className="animate-spin" /> : <FiSave />}
                {loading ? 'Saving...' : editingMaterial ? 'Update' : 'Create Material'}
              </button>
              <button type="button" onClick={resetForm} className="px-5 py-2.5 rounded-xl border border-slate-600 text-slate-300 hover:bg-slate-700 transition-all text-sm">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search code, name, description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <FiFilter className="text-slate-400" />
          {categories.map(c => (
            <button
              key={c}
              onClick={() => setFilterCategory(c)}
              className={`px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                filterCategory === c ? 'bg-orange-600 text-white' : 'bg-slate-800 border border-slate-700 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
        {fetchLoading ? (
          <div className="py-16 text-center text-slate-400">
            <FiLoader className="animate-spin text-3xl mx-auto mb-2" />
            <p>Loading materials...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wide">
                  <th className="text-left px-4 py-3">Code</th>
                  <th className="text-left px-4 py-3">Material Name</th>
                  <th className="text-left px-4 py-3">Category</th>
                  <th className="text-center px-4 py-3">Unit</th>
                  <th className="text-center px-4 py-3">Reorder Level</th>
                  <th className="text-left px-4 py-3">Description</th>
                  <th className="text-center px-4 py-3">Status</th>
                  <th className="text-center px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={8} className="text-center py-12 text-slate-500">No materials found</td></tr>
                ) : filtered.map((mat) => (
                  <tr key={mat._id || mat.id} className="border-t border-slate-700/50 hover:bg-slate-700/20 transition-colors">
                    <td className="px-4 py-3"><span className="text-orange-400 font-mono font-medium text-xs">{mat.code}</span></td>
                    <td className="px-4 py-3 text-white font-medium">{mat.name}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${categoryColors[mat.category] || categoryColors.Other}`}>
                        {mat.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-slate-300">{mat.unit}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full text-xs">{mat.reorderLevel}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs max-w-48 truncate">{mat.description || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`flex items-center justify-center gap-1.5 text-xs font-medium ${mat.status === 'Active' ? 'text-green-400' : 'text-slate-500'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${mat.status === 'Active' ? 'bg-green-400 animate-pulse' : 'bg-slate-500'}`}></span>
                        {mat.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => handleEdit(mat)} className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-all">
                          <FiEdit2 size={14} />
                        </button>
                        <button onClick={() => handleDelete(mat._id || mat.id)} className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all">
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
          <p className="text-slate-500 text-xs">Showing {filtered.length} of {materials.length} materials</p>
        </div>
      </div>
    </div>
  )
}

export default MaterialMasterModal