import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  FiDollarSign, FiSearch, FiFilter, FiPlus, FiEye,
  FiLoader, FiAlertCircle, FiCalendar, FiUser, FiClock
} from 'react-icons/fi'
import { formatCurrency, formatCompact } from '../../utils/currency'
import { issuingService } from '../../api/services'
import AddPaymentModal from './AddPaymentModal'

function ReceivablesModal({ onNavigate }) {
  const [receivables, setReceivables] = useState([])
  const [summary, setSummary] = useState({ totalReceivable: 0, totalInvoiced: 0, totalPaid: 0 })
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [fetchLoading, setFetchLoading] = useState(true)
  const [selectedIssuing, setSelectedIssuing] = useState(null)

  useEffect(() => {
    fetchReceivables()
  }, [])

  const fetchReceivables = async () => {
    try {
      setFetchLoading(true)
      const result = await issuingService.getReceivables()
      setReceivables(result.data || [])
      setSummary(result.summary || { totalReceivable: 0, totalInvoiced: 0, totalPaid: 0 })
    } catch (error) {
      toast.error('Failed to load receivables')
      console.error(error)
    } finally {
      setFetchLoading(false)
    }
  }

  const filtered = receivables.filter((r) => {
    const matchSearch =
      r.issueNumber?.toLowerCase().includes(search.toLowerCase()) ||
      r.invoiceNumber?.toLowerCase().includes(search.toLowerCase()) ||
      r.customerName?.toLowerCase().includes(search.toLowerCase())
    const matchStatus = filterStatus === 'all' || r.paymentStatus === filterStatus
    return matchSearch && matchStatus
  })

  const handlePaymentAdded = () => {
    setSelectedIssuing(null)
    fetchReceivables()
    toast.success('Payment recorded successfully!')
  }

  const isDueSoon = (dueDate) => {
    if (!dueDate) return false
    const days = (new Date(dueDate) - new Date()) / (1000 * 60 * 60 * 24)
    return days >= 0 && days <= 7
  }

  const isOverdue = (dueDate) => {
    if (!dueDate) return false
    return new Date(dueDate) < new Date()
  }

  // Calculate stats by payment type
  const stats = {
    overdue: receivables.filter(r => isOverdue(r.dueDate)).length,
    dueSoon: receivables.filter(r => isDueSoon(r.dueDate)).length,
    pending: receivables.reduce((s, r) => s + (r.amountPending || 0), 0),
    receivable: receivables.reduce((s, r) => s + (r.amountReceivable || 0), 0),
  }

  return (
    <>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-green-600 p-2 rounded-lg">
              <FiDollarSign className="text-white text-xl" />
            </div>
            <div>
              <h2 className="text-white text-xl font-bold">Receivables</h2>
              <p className="text-slate-400 text-sm">Manage customer payments & outstanding amounts</p>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-red-600/10 to-orange-600/10 border border-red-500/30 rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-400 text-xs uppercase tracking-wide font-semibold">Total Receivable</p>
              <FiDollarSign className="text-red-400" />
            </div>
            <p className="text-red-400 text-2xl font-bold">{formatCurrency(summary.totalReceivable)}</p>
            <p className="text-slate-500 text-xs mt-1">Outstanding balance</p>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-400 text-xs uppercase tracking-wide">Total Invoiced</p>
              <FiDollarSign className="text-blue-400" />
            </div>
            <p className="text-white text-2xl font-bold">{formatCurrency(summary.totalInvoiced)}</p>
            <p className="text-slate-500 text-xs mt-1">Total invoice value</p>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-400 text-xs uppercase tracking-wide">Cheque Pending</p>
              <FiClock className="text-orange-400" />
            </div>
            <p className="text-orange-400 text-2xl font-bold">{formatCurrency(stats.pending)}</p>
            <p className="text-slate-500 text-xs mt-1">Awaiting clearance</p>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-400 text-xs uppercase tracking-wide">Alerts</p>
              <FiAlertCircle className={stats.overdue > 0 ? 'text-red-400' : 'text-slate-400'} />
            </div>
            <p className={`text-2xl font-bold ${stats.overdue > 0 ? 'text-red-400' : 'text-white'}`}>
              {stats.overdue + stats.dueSoon}
            </p>
            <p className="text-slate-500 text-xs mt-1">
              {stats.overdue} overdue, {stats.dueSoon} due soon
            </p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search invoice, customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <FiFilter className="text-slate-400" />
            {['all', 'Pending', 'Partial'].map((f) => (
              <button
                key={f}
                onClick={() => setFilterStatus(f)}
                className={`px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  filterStatus === f
                    ? 'bg-green-600 text-white'
                    : 'bg-slate-800 border border-slate-700 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {f === 'all' ? 'All' : f}
              </button>
            ))}
          </div>
        </div>

        {/* Receivables List */}
        <div className="space-y-3">
          {fetchLoading ? (
            <div className="py-16 text-center text-slate-400">
              <FiLoader className="animate-spin text-3xl mx-auto mb-2" />
              <p>Loading receivables...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <FiDollarSign className="text-green-400 text-5xl mx-auto mb-3" />
              <p className="text-white font-semibold">All cleared!</p>
              <p className="text-slate-400 text-sm mt-1">No pending receivables</p>
            </div>
          ) : (
            filtered.map((rec) => {
              const dueSoon = isDueSoon(rec.dueDate)
              const overdue = isOverdue(rec.dueDate)
              const totalOutstanding = (rec.amountReceivable || 0) + (rec.amountPending || 0) + (rec.balanceAmount || 0)
              const progress = rec.total > 0 ? (rec.amountPaid / rec.total) * 100 : 0

              return (
                <div
                  key={rec._id}
                  className={`bg-slate-800 border rounded-2xl p-5 hover:border-slate-600 transition-all ${
                    overdue ? 'border-red-500/50' : dueSoon ? 'border-yellow-500/50' : 'border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    {/* Left Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 flex-wrap mb-2">
                        <span className="text-purple-400 font-bold font-mono">{rec.issueNumber}</span>
                        {rec.invoiceNumber && (
                          <span className="text-blue-400 text-sm font-mono">{rec.invoiceNumber}</span>
                        )}
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          rec.paymentStatus === 'Partial' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'
                        }`}>
                          {rec.paymentStatus}
                        </span>
                        {overdue && (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-red-500/20 text-red-400">
                            <FiAlertCircle size={10} /> Overdue
                          </span>
                        )}
                        {dueSoon && !overdue && (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400">
                            <FiAlertCircle size={10} /> Due Soon
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mt-3">
                        <div>
                          <p className="text-slate-500 text-xs">Customer</p>
                          <p className="text-white font-medium text-sm flex items-center gap-1.5 mt-0.5">
                            <FiUser size={12} className="text-slate-500" />
                            {rec.customerName}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500 text-xs">Issue Date</p>
                          <p className="text-slate-300 text-sm mt-0.5">{new Date(rec.issueDate).toLocaleDateString()}</p>
                        </div>
                        {rec.dueDate && (
                          <div>
                            <p className="text-slate-500 text-xs">Due Date</p>
                            <p className={`text-sm font-semibold mt-0.5 flex items-center gap-1 ${
                              overdue ? 'text-red-400' : dueSoon ? 'text-yellow-400' : 'text-slate-300'
                            }`}>
                              <FiCalendar size={12} />
                              {new Date(rec.dueDate).toLocaleDateString()}
                            </p>
                          </div>
                        )}
                        <div>
                          <p className="text-slate-500 text-xs">Items</p>
                          <p className="text-slate-300 text-sm mt-0.5">{rec.items?.length || 0} items</p>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-3">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-400">Payment Progress</span>
                          <span className="text-slate-300">{Math.round(progress)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${progress > 50 ? 'bg-yellow-500' : 'bg-red-500'}`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      {/* Breakdown by Type */}
                      <div className="grid grid-cols-4 gap-2 mt-3 pt-3 border-t border-slate-700">
                        <div className="text-center">
                          <p className="text-slate-500 text-xs">Total</p>
                          <p className="text-white font-bold text-sm">{formatCurrency(rec.total)}</p>
                        </div>
                        <div className="text-center">
                          <p className="text-slate-500 text-xs">Paid</p>
                          <p className="text-green-400 font-bold text-sm">{formatCurrency(rec.amountPaid)}</p>
                        </div>
                        {(rec.amountPending > 0) && (
                          <div className="text-center">
                            <p className="text-orange-500 text-xs">Cheque Pending</p>
                            <p className="text-orange-400 font-bold text-sm">{formatCurrency(rec.amountPending)}</p>
                          </div>
                        )}
                        <div className="text-center">
                          <p className="text-red-500 text-xs">Outstanding</p>
                          <p className="text-red-400 font-bold text-sm">{formatCurrency(totalOutstanding)}</p>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2 shrink-0">
                      <button
                        onClick={() => setSelectedIssuing(rec)}
                        disabled={totalOutstanding <= 0}
                        className="flex items-center gap-1.5 bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white text-sm px-4 py-2 rounded-lg shadow-lg shadow-green-600/20"
                      >
                        <FiPlus size={14} /> Add Payment
                      </button>
                      <button
                        onClick={() => onNavigate('issuing-view', rec._id)}
                        className="flex items-center gap-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm px-4 py-2 rounded-lg"
                      >
                        <FiEye size={14} /> View
                      </button>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Add Payment Modal */}
      {selectedIssuing && (
        <AddPaymentModal
          issuing={selectedIssuing}
          onClose={() => setSelectedIssuing(null)}
          onSuccess={handlePaymentAdded}
        />
      )}
    </>
  )
}

export default ReceivablesModal