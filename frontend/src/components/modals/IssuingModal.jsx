import { useState, useEffect } from 'react'
import { FiPlus, FiSearch, FiEye, FiEdit2, FiTrash2, FiFilter, FiDownload, FiLoader, FiUsers, FiBriefcase } from 'react-icons/fi'
import toast from 'react-hot-toast'
import { formatCurrency, formatCompact } from '../../utils/currency'
import { issuingService } from '../../api/services'

const statusConfig = {
  Approved: { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
  Pending: { bg: 'bg-yellow-500/20', text: 'text-yellow-400', border: 'border-yellow-500/30' },
  Rejected: { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/30' },
  Completed: { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30' },
}

const paymentStatusConfig = {
  Paid: { bg: 'bg-green-500/20', text: 'text-green-400' },
  Partial: { bg: 'bg-yellow-500/20', text: 'text-yellow-400' },
  Pending: { bg: 'bg-red-500/20', text: 'text-red-400' },
}

function IssuingModal({ onNavigate }) {
  const [issuingList, setIssuingList] = useState([])
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [fetchLoading, setFetchLoading] = useState(true)

  useEffect(() => {
    fetchIssuings()
  }, [])

  const fetchIssuings = async () => {
    try {
      setFetchLoading(true)
      const result = await issuingService.getAll()
      setIssuingList(result.data || [])
    } catch (error) {
      toast.error('Failed to load issuings')
      console.error(error)
    } finally {
      setFetchLoading(false)
    }
  }

  const filtered = issuingList.filter((iss) => {
    const matchSearch =
      iss.issueNumber?.toLowerCase().includes(search.toLowerCase()) ||
      iss.issuedTo?.toLowerCase().includes(search.toLowerCase()) ||
      iss.customerName?.toLowerCase().includes(search.toLowerCase()) ||
      iss.department?.toLowerCase().includes(search.toLowerCase()) ||
      iss.invoiceNumber?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = filterStatus === 'all' || iss.status === filterStatus
    const matchType = filterType === 'all' || iss.issueType === filterType
    return matchSearch && matchStatus && matchType
  })

  const stats = {
    total: issuingList.length,
    internal: issuingList.filter(i => i.issueType === 'Internal').length,
    customer: issuingList.filter(i => i.issueType === 'Customer').length,
    totalValue: issuingList.reduce((s, i) => s + (i.total || 0), 0),
  }

  // ─── View Issuing Details ────────────────────────────────────────────
  const handleView = (id) => {
    onNavigate('issuing-view', id)
  }

  // ─── Delete Issuing ──────────────────────────────────────────────────
  const handleDelete = async (id) => {
    if (!confirm('Delete this issuing?')) return
    try {
      await issuingService.delete(id)
      toast.success('Issuing deleted!')
      fetchIssuings()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Delete failed')
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white text-xl font-bold">Goods Issuing</h2>
          <p className="text-slate-400 text-sm">Manage internal & customer issuings</p>
        </div>
        <button
          onClick={() => onNavigate('issuing-create')}
          className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all shadow-lg shadow-purple-600/20"
        >
          <FiPlus /> Create New Issuing
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-white">{stats.total}</p>
          <p className="text-slate-400 text-xs">Total Issuings</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-blue-400">{stats.internal}</p>
          <p className="text-slate-400 text-xs">Internal</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-purple-400">{stats.customer}</p>
          <p className="text-slate-400 text-xs">Customer</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-xl font-bold text-green-400">{formatCompact(stats.totalValue)}</p>
          <p className="text-slate-400 text-xs">Total Value</p>
        </div>
      </div>

      {/* Search & Type Filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search issue no, recipient, customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
          />
        </div>
        <div className="flex items-center gap-2">
          {['all', 'Internal', 'Customer'].map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                filterType === t
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-800 border border-slate-700 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {t === 'all' ? 'All Types' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex items-center gap-2 flex-wrap">
        <FiFilter className="text-slate-400" />
        {['all', 'Pending', 'Approved', 'Rejected', 'Completed'].map((f) => (
          <button
            key={f}
            onClick={() => setFilterStatus(f)}
            className={`px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
              filterStatus === f
                ? 'bg-purple-600 text-white'
                : 'bg-slate-800 border border-slate-700 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {f === 'all' ? 'All Status' : f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
        {fetchLoading ? (
          <div className="py-16 text-center text-slate-400">
            <FiLoader className="animate-spin text-3xl mx-auto mb-2" />
            <p>Loading issuings...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wide">
                  <th className="text-left px-4 py-3">Issue No</th>
                  <th className="text-left px-4 py-3">Date</th>
                  <th className="text-left px-4 py-3">Type</th>
                  <th className="text-left px-4 py-3">Issued To / Customer</th>
                  <th className="text-center px-4 py-3">Items</th>
                  <th className="text-right px-4 py-3">Total (LKR)</th>
                  <th className="text-center px-4 py-3">Payment</th>
                  <th className="text-center px-4 py-3">Status</th>
                  <th className="text-center px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={9} className="text-center py-12 text-slate-500">No issuings found</td></tr>
                ) : filtered.map((iss) => {
                  const st = statusConfig[iss.status] || statusConfig.Pending
                  const ps = paymentStatusConfig[iss.paymentStatus]
                  return (
                    <tr key={iss._id} className="border-t border-slate-700/50 hover:bg-slate-700/20 transition-colors">
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleView(iss._id)}
                          className="text-purple-400 hover:text-purple-300 font-medium font-mono hover:underline"
                        >
                          {iss.issueNumber}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-slate-300">{new Date(iss.issueDate).toLocaleDateString()}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full ${
                          iss.issueType === 'Internal' ? 'bg-blue-500/20 text-blue-400' : 'bg-purple-500/20 text-purple-400'
                        }`}>
                          {iss.issueType === 'Internal' ? <FiBriefcase size={10}/> : <FiUsers size={10}/>}
                          {iss.issueType}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-white font-medium">
                        {iss.issueType === 'Internal' ? iss.issuedTo : iss.customerName}
                        {iss.issueType === 'Internal' && iss.department && (
                          <span className="text-slate-500 text-xs ml-1">({iss.department})</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center text-slate-300">{iss.items?.length || 0}</td>
                      <td className="px-4 py-3 text-right text-purple-400 font-semibold">{formatCurrency(iss.total)}</td>
                      <td className="px-4 py-3 text-center">
                        {iss.issueType === 'Customer' && ps ? (
                          <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${ps.bg} ${ps.text}`}>
                            {iss.paymentStatus}
                          </span>
                        ) : (
                          <span className="text-slate-500 text-xs">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1.5 border px-2.5 py-1 rounded-full text-xs font-medium ${st.bg} ${st.text} ${st.border}`}>
                          {iss.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          {/* ✅ View Button - Connected */}
                          <button
                            onClick={() => handleView(iss._id)}
                            className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-all"
                            title="View Details"
                          >
                            <FiEye size={14} />
                          </button>

                          {/* Delete - Only for Pending */}
                          <button
                            onClick={() => handleDelete(iss._id)}
                            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                            title="Delete"
                            disabled={iss.status === 'Approved' || iss.status === 'Completed'}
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
          <p className="text-slate-500 text-xs">Showing {filtered.length} of {issuingList.length} records</p>
          <button className="flex items-center gap-1.5 text-slate-400 hover:text-white text-xs"><FiDownload size={12} /> Export</button>
        </div>
      </div>
    </div>
  )
}

export default IssuingModal