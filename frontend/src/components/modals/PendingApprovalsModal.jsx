import { useState } from 'react'
import toast from 'react-hot-toast'
import {
  FiClock, FiCheck, FiX, FiEye, FiSearch,
  FiFilter, FiCheckCircle, FiXCircle, FiShield
} from 'react-icons/fi'
import { useAuth } from '../../context/AuthContext'
import GRNDetailView from './GRNDetailView'
import GoodsReturnDetailView from './GoodsReturnDetailView'
import IssuingDetailView from './IssuingDetailView'

const urgencyConfig = {
  High: { color: 'bg-red-500/20 text-red-400 border-red-500/30', dot: 'bg-red-400' },
  Medium: { color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', dot: 'bg-yellow-400' },
  Low: { color: 'bg-green-500/20 text-green-400 border-green-500/30', dot: 'bg-green-400' },
}

const typeColors = {
  GRN: 'bg-green-500/20 text-green-400',
  Return: 'bg-red-500/20 text-red-400',
  Issuing: 'bg-purple-500/20 text-purple-400',
}

function PendingApprovalsModal() {
  const { currentUser, isAdmin, getMyApprovals, approveItem, rejectItem, approvalHistory } = useAuth()
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [selectedDetail, setSelectedDetail] = useState(null)
  const [activeTab, setActiveTab] = useState('pending')

  const myApprovals = getMyApprovals()

  const filtered = myApprovals.filter(item => {
    const matchSearch = item.id.toLowerCase().includes(search.toLowerCase()) ||
      item.submittedBy.toLowerCase().includes(search.toLowerCase())
    const matchType = filterType === 'all' || item.type === filterType
    return matchSearch && matchType
  })

  const handleApprove = (id, remarks) => {
    const result = approveItem(id, remarks)
    if (result?.status === 'next-level') {
      toast.success(`Approved → ${result.nextLevel}`)
    } else {
      toast.success(`${id} fully approved! ✅`)
    }
    setSelectedDetail(null)
  }

  const handleReject = (id, remarks) => {
    rejectItem(id, remarks)
    toast.error(`${id} rejected!`)
    setSelectedDetail(null)
  }

  const handleQuickApprove = (item) => {
    const result = approveItem(item.id, 'Quick approved from list')
    if (result?.status === 'next-level') {
      toast.success(`${item.id} → ${result.nextLevel}`)
    } else {
      toast.success(`${item.id} approved! ✅`)
    }
  }

  // Render Detail View based on type
  if (selectedDetail) {
    const detailProps = {
      approval: selectedDetail,
      onBack: () => setSelectedDetail(null),
      onApprove: handleApprove,
      onReject: handleReject,
    }
    if (selectedDetail.module === 'grn') return <GRNDetailView {...detailProps} />
    if (selectedDetail.module === 'goods-return') return <GoodsReturnDetailView {...detailProps} />
    if (selectedDetail.module === 'issuing') return <IssuingDetailView {...detailProps} />
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-yellow-600 p-2 rounded-lg"><FiClock className="text-white text-xl" /></div>
          <div>
            <h2 className="text-white text-xl font-bold">Pending Approvals</h2>
            <p className="text-slate-400 text-sm">
              {isAdmin() ? 'Viewing all approvals (Admin)' : `Showing approvals for ${currentUser?.role}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <FiShield className="text-slate-400" size={14} />
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
            currentUser?.role === 'Admin' ? 'bg-red-500/20 text-red-400' :
            currentUser?.role === 'Director' ? 'bg-purple-500/20 text-purple-400' :
            currentUser?.role === 'Manager' ? 'bg-blue-500/20 text-blue-400' :
            'bg-green-500/20 text-green-400'
          }`}>{currentUser?.role}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-yellow-400">{myApprovals.length}</p>
          <p className="text-slate-400 text-xs">My Pending</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-green-400">{approvalHistory.filter(a => a.finalStatus === 'Approved').length}</p>
          <p className="text-slate-400 text-xs">Approved</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-red-400">{approvalHistory.filter(a => a.finalStatus === 'Rejected').length}</p>
          <p className="text-slate-400 text-xs">Rejected</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-blue-400">${myApprovals.reduce((s, p) => s + p.amount, 0).toLocaleString()}</p>
          <p className="text-slate-400 text-xs">Pending Value</p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-700">
        {[
          { id: 'pending', label: `Pending (${myApprovals.length})` },
          { id: 'history', label: `History (${approvalHistory.length})` }
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-all ${
              activeTab === tab.id ? 'border-yellow-500 text-yellow-400' : 'border-transparent text-slate-400 hover:text-white'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'pending' && (
        <>
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500" />
            </div>
            <div className="flex items-center gap-2">
              <FiFilter className="text-slate-400" />
              {['all', 'GRN', 'Return', 'Issuing'].map(f => (
                <button key={f} onClick={() => setFilterType(f)}
                  className={`px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    filterType === f ? 'bg-yellow-600 text-white' : 'bg-slate-800 border border-slate-700 text-slate-400'
                  }`}>{f === 'all' ? 'All' : f}</button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-16">
              <FiCheckCircle className="text-green-400 text-5xl mx-auto mb-3" />
              <p className="text-white font-semibold">All caught up!</p>
              <p className="text-slate-400 text-sm mt-1">No pending approvals</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map(item => {
                const urgency = urgencyConfig[item.urgency]
                return (
                  <div key={item.id} className="bg-slate-800 border border-slate-700 hover:border-slate-600 rounded-2xl p-5 transition-all">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="text-3xl">{item.icon}</div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="text-white font-bold">{item.id}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${typeColors[item.type]}`}>{item.type}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full border ${urgency.color}`}>{item.urgency}</span>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                            <div><p className="text-slate-500 text-xs">Submitted By</p><p className="text-white text-sm font-medium mt-0.5">{item.submittedByName || item.submittedBy?.name || 'Unknown'}</p></div>
                            <div><p className="text-slate-500 text-xs">Amount</p><p className="text-green-400 text-sm font-bold mt-0.5">${item.amount.toLocaleString()}</p></div>
                            <div><p className="text-slate-500 text-xs">Current Level</p><p className="text-blue-400 text-sm font-medium mt-0.5">{item.levelName}</p></div>
                            <div><p className="text-slate-500 text-xs">Submitted</p><p className="text-slate-300 text-sm mt-0.5">{item.submittedAt}</p></div>
                          </div>
                          <div className="mt-3">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-slate-500 text-xs">Approval Progress</span>
                              <span className="text-slate-500 text-xs">Level {item.currentLevel}/{item.totalLevels}</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                              <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(item.currentLevel / item.totalLevels) * 100}%` }} />
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 shrink-0">
                        <button
                          onClick={() => setSelectedDetail(item)}
                          className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white text-sm px-4 py-2 rounded-lg transition-all shadow-lg shadow-blue-600/20"
                        >
                          <FiEye size={14} /> Review
                        </button>
                        <button
                          onClick={() => handleQuickApprove(item)}
                          className="flex items-center gap-1.5 bg-green-600/20 hover:bg-green-600/40 text-green-400 text-sm px-4 py-2 rounded-lg border border-green-500/30 transition-all"
                        >
                          <FiCheck size={14} /> Quick Approve
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {activeTab === 'history' && (
        <div className="space-y-3">
          {approvalHistory.length === 0 ? (
            <div className="text-center py-16 text-slate-500">
              <FiClock className="text-4xl mx-auto mb-2" />
              <p>No approval history yet</p>
            </div>
          ) : approvalHistory.map((item, idx) => (
            <div key={idx} className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <span className="text-2xl">{item.icon}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-white font-bold">{item.id}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${typeColors[item.type]}`}>{item.type}</span>
                    </div>
                    <p className="text-slate-400 text-xs mt-1">{item.submittedByName || item.submittedBy?.name || 'Unknown'} • ${item.amount.toLocaleString()}</p>
                    {item.finalRemarks && <p className="text-slate-500 text-xs mt-1 italic">"{item.finalRemarks}"</p>}
                  </div>
                </div>
                <div className="text-right">
                  <span className={`flex items-center gap-1.5 text-sm font-semibold ${item.finalStatus === 'Approved' ? 'text-green-400' : 'text-red-400'}`}>
                    {item.finalStatus === 'Approved' ? <FiCheckCircle /> : <FiXCircle />} {item.finalStatus}
                  </span>
                  <p className="text-slate-500 text-xs mt-1">by {item.completedByName || item.completedBy?.name || 'Unknown'} • {item.completedAt}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default PendingApprovalsModal