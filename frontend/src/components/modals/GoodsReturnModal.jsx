import { useState, useEffect } from 'react'
import { FiPlus, FiSearch, FiEye, FiEdit2, FiTrash2, FiFilter, FiDownload, FiLoader } from 'react-icons/fi'
import toast from 'react-hot-toast'
import { formatCurrency, formatCompact } from '../../utils/currency'
import { returnService } from '../../api/services'

const statusConfig = {
  Approved: { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30', dot: 'bg-green-400' },
  Pending: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30', dot: 'bg-yellow-400' },
  Rejected: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30', dot: 'bg-red-400' },
  Completed: { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30', dot: 'bg-blue-400' },
}

function GoodsReturnModal({ onNavigate }) {
  const [returnList, setReturnList] = useState([])
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [fetchLoading, setFetchLoading] = useState(true)

  useEffect(() => {
    fetchReturns()
  }, [])

  const fetchReturns = async () => {
    try {
      setFetchLoading(true)
      const result = await returnService.getAll()
      setReturnList(result.data || [])
    } catch (error) {
      toast.error('Failed to load returns')
      console.error(error)
    } finally {
      setFetchLoading(false)
    }
  }

  const filtered = returnList.filter((r) => {
    const matchSearch =
      r.returnNumber?.toLowerCase().includes(search.toLowerCase()) ||
      r.grnNumber?.toLowerCase().includes(search.toLowerCase()) ||
      r.supplierName?.toLowerCase().includes(search.toLowerCase())
    const matchFilter = filterStatus === 'all' || r.status === filterStatus
    return matchSearch && matchFilter
  })

  const stats = {
    total: returnList.length,
    approved: returnList.filter((r) => r.status === 'Approved').length,
    pending: returnList.filter((r) => r.status === 'Pending').length,
    totalValue: returnList.reduce((s, r) => s + (r.total || 0), 0),
  }

  // ─── View Return Details ─────────────────────────────────────────────
  const handleView = (id) => {
    onNavigate('goods-return-view', id)
  }

  // ─── Edit Return ─────────────────────────────────────────────────────
  const handleEdit = (id) => {
    onNavigate('goods-return-edit', id)
  }

  // ─── Delete Return ───────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!confirm('Delete this return?')) return
    try {
      await returnService.delete(id)
      toast.success('Return deleted!')
      fetchReturns()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed')
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white text-xl font-bold">Goods Returns</h2>
          <p className="text-slate-400 text-sm">Manage all return records</p>
        </div>
        <button
          onClick={() => onNavigate('goods-return-create')}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all shadow-lg shadow-red-600/20"
        >
          <FiPlus /> Create New Return
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-white">{stats.total}</p>
          <p className="text-slate-400 text-xs">Total Returns</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-green-400">{stats.approved}</p>
          <p className="text-slate-400 text-xs">Approved</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-yellow-400">{stats.pending}</p>
          <p className="text-slate-400 text-xs">Pending</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-xl font-bold text-red-400">{formatCompact(stats.totalValue)}</p>
          <p className="text-slate-400 text-xs">Total Value</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search return, GRN, supplier..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <FiFilter className="text-slate-400" />
          {['all', 'Pending', 'Approved', 'Rejected', 'Completed'].map((f) => (
            <button
              key={f}
              onClick={() => setFilterStatus(f)}
              className={`px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                filterStatus === f
                  ? 'bg-red-600 text-white'
                  : 'bg-slate-800 border border-slate-700 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {f === 'all' ? 'All' : f}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
        {fetchLoading ? (
          <div className="py-16 text-center text-slate-400">
            <FiLoader className="animate-spin text-3xl mx-auto mb-2" />
            <p>Loading returns...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wide">
                  <th className="text-left px-4 py-3">Return No</th>
                  <th className="text-left px-4 py-3">Date</th>
                  <th className="text-left px-4 py-3">GRN Ref</th>
                  <th className="text-left px-4 py-3">Supplier</th>
                  <th className="text-left px-4 py-3">Reason</th>
                  <th className="text-center px-4 py-3">Items</th>
                  <th className="text-right px-4 py-3">Value</th>
                  <th className="text-center px-4 py-3">Status</th>
                  <th className="text-center px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-12 text-slate-500">No returns found</td></tr>
                ) : filtered.map((ret) => {
                  const st = statusConfig[ret.status] || statusConfig.Pending
                  return (
                    <tr key={ret._id} className="border-t border-slate-700/50 hover:bg-slate-700/20 transition-colors">
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleView(ret._id)}
                          className="text-red-400 hover:text-red-300 font-medium font-mono hover:underline"
                        >
                          {ret.returnNumber}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{new Date(ret.returnDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3"><span className="text-blue-400 font-mono">{ret.grnNumber}</span></td>
                      <td className="px-4 py-3 text-white font-medium">{ret.supplierName}</td>
                      <td className="px-4 py-3"><span className="bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full text-xs">{ret.returnReason}</span></td>
                      <td className="px-4 py-3 text-center text-slate-300">{ret.items?.length || 0}</td>
                      <td className="px-4 py-3 text-right text-red-400 font-semibold">{formatCurrency(ret.total)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1.5 border px-2.5 py-1 rounded-full text-xs font-medium ${st.bg} ${st.text} ${st.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`}></span>
                          {ret.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          {/* ✅ View Button - Connected */}
                          <button
                            onClick={() => handleView(ret._id)}
                            className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-all"
                            title="View Details"
                          >
                            <FiEye size={14} />
                          </button>

                          {/* ✅ Edit Button - Connected */}
                          <button
                            onClick={() => handleEdit(ret._id)}
                            className="p-1.5 text-slate-400 hover:text-yellow-400 hover:bg-yellow-400/10 rounded-lg transition-all"
                            title="Edit"
                            disabled={ret.status === 'Approved' || ret.status === 'Completed'}
                          >
                            <FiEdit2 size={14} />
                          </button>

                          {/* ✅ Delete Button */}
                          <button
                            onClick={() => handleDelete(ret._id)}
                            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
                            title="Delete"
                            disabled={ret.status === 'Approved' || ret.status === 'Completed'}
                          >
                            <FiTrash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-4 py-3 border-t border-slate-700 flex items-center justify-between">
          <p className="text-slate-500 text-xs">Showing {filtered.length} of {returnList.length} records</p>
          <button className="flex items-center gap-1.5 text-slate-400 hover:text-white text-xs"><FiDownload size={12} /> Export</button>
        </div>
      </div>
    </div>
  )
}

export default GoodsReturnModal