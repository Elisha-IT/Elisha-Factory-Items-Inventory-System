import { useState, useRef, useEffect } from 'react'
import {
  FiBell, FiSearch, FiUser, FiCheck, FiX, FiEye,
  FiClock, FiChevronRight, FiCheckCircle, FiXCircle,
  FiMessageSquare, FiShield
} from 'react-icons/fi'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

const pageTitles = {
  dashboard: 'Dashboard',
  grn: 'Goods Received Note (GRN)',
  'grn-create': 'Create New GRN',
  'goods-return': 'Goods Returns',
  'goods-return-create': 'Create Goods Return',
  issuing: 'Goods Issuing',
  'issuing-create': 'Create Goods Issue',
  inventory: 'Inventory Monitoring',
  'user-creation': 'User Creation',
  'user-permission': 'User Permission',
  'supplier-creation': 'Supplier Creation',
  'customer-creation': 'Customer Creation',
  'material-master': 'Material Master',
  'approval-config': 'Approval Configuration',
  'pending-approvals': 'Pending Approvals',
  'grn-view': 'GRN Details',
  'issuing-view': 'Issuing Details',
  receivables: 'Receivables',
}

const pageBreadcrumbs = {
  dashboard: ['Dashboard'],
  grn: ['Transactions', 'GRN'],
  'grn-create': ['Transactions', 'GRN', 'Create'],
  'goods-return': ['Transactions', 'Goods Returns'],
  'goods-return-create': ['Transactions', 'Goods Returns', 'Create'],
  issuing: ['Transactions', 'Goods Issuing'],
  'issuing-create': ['Transactions', 'Goods Issuing', 'Create'],
  inventory: ['Inventory Monitoring'],
  'user-creation': ['Settings', 'User Creation'],
  'user-permission': ['Settings', 'User Permission'],
  'supplier-creation': ['Settings', 'Supplier Creation'],
  'customer-creation': ['Settings', 'Customer Creation'],
  'material-master': ['Settings', 'Material Master'],
  'approval-config': ['Settings', 'Approval Config'],
  'pending-approvals': ['Transactions', 'Pending Approvals'],
  'grn-view': ['Transactions', 'GRN', 'Details'],
  'issuing-view': ['Transactions', 'Goods Issuing', 'Details'],
  receivables: ['Transactions', 'Receivables'],
}

const urgencyConfig = {
  High: { color: 'text-red-400', bg: 'bg-red-500/20', dot: 'bg-red-400' },
  Medium: { color: 'text-yellow-400', bg: 'bg-yellow-500/20', dot: 'bg-yellow-400' },
  Low: { color: 'text-green-400', bg: 'bg-green-500/20', dot: 'bg-green-400' },
}

const typeColors = {
  GRN: 'bg-green-500/20 text-green-400',
  Return: 'bg-red-500/20 text-red-400',
  Issuing: 'bg-purple-500/20 text-purple-400',
}

// ─── Approval Detail Modal ────────────────────────────────────────────────────
function ApprovalDetailModal({ item, onClose, onAction }) {
  const [remarks, setRemarks] = useState('')
  const [loading, setLoading] = useState(false)

  const handleAction = async (action) => {
    if (action === 'reject' && !remarks.trim()) {
      toast.error('Please provide rejection reason!')
      return
    }
    setLoading(true)
    await new Promise((r) => setTimeout(r, 800))
    onAction(item.id, action, remarks)
    setLoading(false)
    onClose()
  }

  const progressPercent = (item.currentLevel / item.totalLevels) * 100

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{item.icon}</span>
            <div>
              <h3 className="text-white font-bold text-lg">{item.id}</h3>
              <span className={`text-xs px-2 py-0.5 rounded-full ${typeColors[item.type]}`}>{item.type}</span>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-xl"><FiX /></button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-900/50 rounded-xl p-3">
              <p className="text-slate-400 text-xs">Submitted By</p>
              <p className="text-white font-medium text-sm mt-1">{item.submittedByName || item.submittedBy?.name || 'Unknown'}</p>
            </div>
            <div className="bg-slate-900/50 rounded-xl p-3">
              <p className="text-slate-400 text-xs">Amount</p>
              <p className="text-green-400 font-bold text-lg mt-1">${item.amount.toLocaleString()}</p>
            </div>
            <div className="bg-slate-900/50 rounded-xl p-3">
              <p className="text-slate-400 text-xs">Supplier / Info</p>
              <p className="text-white font-medium text-sm mt-1">{item.supplier}</p>
            </div>
            <div className="bg-slate-900/50 rounded-xl p-3">
              <p className="text-slate-400 text-xs">Submitted At</p>
              <p className="text-white font-medium text-sm mt-1">{item.submittedAt}</p>
            </div>
          </div>

          {/* Progress */}
          <div className="bg-slate-900/50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-slate-400 text-xs uppercase tracking-wide font-semibold">Progress</p>
              <span className="text-slate-400 text-xs">Level {item.currentLevel}/{item.totalLevels}</span>
            </div>
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden mb-3">
              <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${progressPercent}%` }} />
            </div>
            {/* Approval History */}
            <div className="space-y-2 mt-3">
              {item.history.map((h, idx) => (
                <div key={idx} className="flex items-center gap-3 bg-slate-800 rounded-lg p-2.5">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs ${
                    h.status === 'Approved' ? 'bg-green-500/20 text-green-400' :
                    h.status === 'Pending' ? 'bg-yellow-500/20 text-yellow-400' :
                    'bg-red-500/20 text-red-400'
                  }`}>
                    {h.status === 'Approved' ? <FiCheck size={12}/> : h.status === 'Pending' ? <FiClock size={12}/> : <FiX size={12}/>}
                  </div>
                  <div className="flex-1">
                    <p className="text-white text-xs font-medium">Level {h.level} • {h.approver || 'Approver'}</p>
                    {h.remarks && <p className="text-slate-500 text-xs italic">"{h.remarks}"</p>}
                  </div>
                  <span className={`text-xs ${h.status === 'Approved' ? 'text-green-400' : h.status === 'Pending' ? 'text-yellow-400' : 'text-red-400'}`}>
                    {h.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-600/10 border border-blue-500/30 rounded-xl p-3">
            <p className="text-blue-300 text-sm font-semibold">{item.levelName}</p>
            <p className="text-slate-400 text-xs">Your approval is required</p>
          </div>

          <div>
            <label className="text-slate-400 text-xs mb-1.5 flex items-center gap-1">
              <FiMessageSquare size={12} /> Remarks
            </label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add remarks (required for rejection)..."
              rows={3}
              className="w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          <div className="flex gap-3">
            <button onClick={() => handleAction('approve')} disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 disabled:bg-green-800 text-white font-semibold py-2.5 rounded-xl transition-all text-sm">
              <FiCheckCircle /> {loading ? 'Processing...' : 'Approve'}
            </button>
            <button onClick={() => handleAction('reject')} disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 bg-red-600 hover:bg-red-500 disabled:bg-red-800 text-white font-semibold py-2.5 rounded-xl transition-all text-sm">
              <FiXCircle /> {loading ? 'Processing...' : 'Reject'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Navbar ───────────────────────────────────────────────────────────────────
function Navbar({ activeModal, onNavigate }) {
  const { currentUser, isAdmin, canSeeApprovals, getMyApprovals, getApprovalCount, approveItem, rejectItem } = useAuth()
  const breadcrumbs = pageBreadcrumbs[activeModal] || ['Dashboard']

  const [showNotifications, setShowNotifications] = useState(false)
  const [selectedApproval, setSelectedApproval] = useState(null)
  const [notifTab, setNotifTab] = useState('approvals')
  const dropdownRef = useRef(null)

  const myApprovals = getMyApprovals()
  const approvalCount = getApprovalCount()

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowNotifications(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleApprovalAction = (id, action, remarks) => {
    if (action === 'approve') {
      const result = approveItem(id, remarks)
      if (result?.status === 'next-level') {
        toast.success(`Approved! Moved to ${result.nextLevel}`)
      } else {
        toast.success(`${id} fully approved! ✅`)
      }
    } else {
      rejectItem(id, remarks)
      toast.error(`${id} rejected!`)
    }
  }

  const handleQuickApprove = (e, item) => {
    e.stopPropagation()
    const result = approveItem(item.id, 'Quick approved')
    if (result?.status === 'next-level') {
      toast.success(`${item.id} → ${result.nextLevel}`)
    } else {
      toast.success(`${item.id} approved! ✅`)
    }
  }

  const recentNotifications = [
    { id: 1, title: 'Low Stock Alert', desc: 'Printer Paper below minimum', time: '1h ago', type: 'warning', read: false },
    { id: 2, title: 'GRN-001 Approved', desc: 'Fully approved by Director', time: '3h ago', type: 'success', read: false },
    { id: 3, title: 'System Update', desc: 'v2.1 deployed', time: '1d ago', type: 'info', read: true },
  ]

  const typeIcons = {
    warning: { bg: 'bg-yellow-500/20', dot: 'bg-yellow-400' },
    success: { bg: 'bg-green-500/20', dot: 'bg-green-400' },
    info: { bg: 'bg-blue-500/20', dot: 'bg-blue-400' },
  }

  const unreadGeneral = recentNotifications.filter((n) => !n.read).length
  const totalBadge = approvalCount + unreadGeneral

  // Check if user can approve
  const showApprovalTab = canSeeApprovals()

  return (
    <>
      <header className="h-16 bg-slate-800/50 backdrop-blur border-b border-slate-700/50 flex items-center justify-between px-6 relative z-40">
        <div>
          <h2 className="text-white font-semibold text-lg">{pageTitles[activeModal] || 'Dashboard'}</h2>
          <div className="flex items-center gap-1.5 text-xs">
            {breadcrumbs.map((crumb, index) => (
              <span key={index} className="flex items-center gap-1.5">
                {index > 0 && <span className="text-slate-600">/</span>}
                <span className={index === breadcrumbs.length - 1 ? 'text-blue-400' : 'text-slate-500'}>{crumb}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative hidden md:block">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
            <input type="text" placeholder="Search..." className="bg-slate-900/50 border border-slate-700 text-white placeholder-slate-500 rounded-lg pl-9 pr-4 py-2 text-sm w-48 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:w-64 transition-all" />
          </div>

          {/* ─── Bell ─────────────────────────────────────────────────── */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className={`relative p-2 rounded-lg transition-all ${showNotifications ? 'text-white bg-slate-700' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
            >
              <FiBell className="text-xl" />
              {totalBadge > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold animate-pulse">
                  {totalBadge}
                </span>
              )}
            </button>

            {/* Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 top-12 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-[420px] overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-slate-700 flex items-center justify-between">
                  <h3 className="text-white font-semibold text-sm">Notifications</h3>
                  {totalBadge > 0 && (
                    <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full font-bold">{totalBadge} new</span>
                  )}
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-700">
                  {showApprovalTab && (
                    <button
                      onClick={() => setNotifTab('approvals')}
                      className={`flex-1 py-2.5 text-xs font-medium transition-all relative ${notifTab === 'approvals' ? 'text-yellow-400' : 'text-slate-400 hover:text-white'}`}
                    >
                      Approvals
                      {approvalCount > 0 && (
                        <span className="ml-1.5 bg-yellow-500 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">{approvalCount}</span>
                      )}
                      {notifTab === 'approvals' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-yellow-400"></div>}
                    </button>
                  )}
                  <button
                    onClick={() => setNotifTab('notifications')}
                    className={`flex-1 py-2.5 text-xs font-medium transition-all relative ${notifTab === 'notifications' ? 'text-blue-400' : 'text-slate-400 hover:text-white'}`}
                  >
                    General
                    {unreadGeneral > 0 && (
                      <span className="ml-1.5 bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded-full font-bold">{unreadGeneral}</span>
                    )}
                    {notifTab === 'notifications' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-400"></div>}
                  </button>
                </div>

                {/* Approvals Tab */}
                {notifTab === 'approvals' && showApprovalTab && (
                  <div className="max-h-[400px] overflow-y-auto">
                    {/* Role Info Banner */}
                    <div className="px-4 py-2 bg-slate-900/50 border-b border-slate-700/50 flex items-center gap-2">
                      <FiShield className="text-slate-500" size={12} />
                      <span className="text-slate-500 text-xs">
                        Showing approvals for:{' '}
                        <span className="text-slate-300 font-medium">
                          {isAdmin() ? 'All Modules (Admin)' : `${currentUser?.role} - Assigned Modules`}
                        </span>
                      </span>
                    </div>

                    {myApprovals.length === 0 ? (
                      <div className="py-12 text-center">
                        <FiCheckCircle className="text-green-400 text-4xl mx-auto mb-2" />
                        <p className="text-white font-semibold text-sm">All caught up!</p>
                        <p className="text-slate-400 text-xs mt-1">No pending approvals for your role</p>
                      </div>
                    ) : (
                      myApprovals.map((item) => {
                        const urgency = urgencyConfig[item.urgency]
                        return (
                          <div
                            key={item.id}
                            onClick={() => { setSelectedApproval(item); setShowNotifications(false) }}
                            className="px-4 py-3 hover:bg-slate-700/50 cursor-pointer transition-all border-b border-slate-700/50 last:border-0"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-3 flex-1 min-w-0">
                                <span className="text-2xl shrink-0 mt-0.5">{item.icon}</span>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-white font-semibold text-sm">{item.id}</span>
                                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${typeColors[item.type]}`}>{item.type}</span>
                                    <span className={`text-xs px-1.5 py-0.5 rounded-full ${urgency.bg} ${urgency.color}`}>{item.urgency}</span>
                                  </div>
                                  <p className="text-slate-400 text-xs mt-1">
                                    by <span className="text-slate-300">{item.submittedByName || item.submittedBy?.name || 'Unknown'}</span> • {item.supplier}
                                  </p>
                                  <div className="flex items-center gap-3 mt-1.5">
                                    <span className="text-green-400 font-bold text-sm">${item.amount.toLocaleString()}</span>
                                    <span className="text-slate-500 text-xs">{item.levelName}</span>
                                  </div>
                                  <div className="flex items-center gap-2 mt-2">
                                    <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                                      <div className="h-full bg-blue-500 rounded-full" style={{ width: `${(item.currentLevel / item.totalLevels) * 100}%` }} />
                                    </div>
                                    <span className="text-slate-500 text-xs shrink-0">{item.currentLevel}/{item.totalLevels}</span>
                                  </div>
                                </div>
                              </div>
                              <span className="text-slate-500 text-xs shrink-0">{item.timeAgo}</span>
                            </div>

                            <div className="flex items-center gap-2 mt-3 ml-11">
                              <button
                                onClick={(e) => { e.stopPropagation(); setSelectedApproval(item); setShowNotifications(false) }}
                                className="flex items-center gap-1 bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 text-xs px-3 py-1.5 rounded-lg border border-blue-500/30 transition-all"
                              >
                                <FiEye size={12} /> Review
                              </button>
                              <button
                                onClick={(e) => handleQuickApprove(e, item)}
                                className="flex items-center gap-1 bg-green-600/20 hover:bg-green-600/40 text-green-400 text-xs px-3 py-1.5 rounded-lg border border-green-500/30 transition-all"
                              >
                                <FiCheck size={12} /> Approve
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setSelectedApproval(item)
                                  setShowNotifications(false)
                                }}
                                className="flex items-center gap-1 bg-red-600/20 hover:bg-red-600/40 text-red-400 text-xs px-3 py-1.5 rounded-lg border border-red-500/30 transition-all"
                              >
                                <FiX size={12} /> Reject
                              </button>
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>
                )}

                {/* General Tab */}
                {notifTab === 'notifications' && (
                  <div className="max-h-[400px] overflow-y-auto">
                    {recentNotifications.map((notif) => {
                      const typeStyle = typeIcons[notif.type]
                      return (
                        <div key={notif.id} className={`px-4 py-3 hover:bg-slate-700/50 cursor-pointer transition-all border-b border-slate-700/50 last:border-0 ${!notif.read ? 'bg-slate-700/20' : ''}`}>
                          <div className="flex items-start gap-3">
                            <div className={`w-8 h-8 ${typeStyle.bg} rounded-full flex items-center justify-center shrink-0 mt-0.5`}>
                              <div className={`w-2 h-2 ${typeStyle.dot} rounded-full ${!notif.read ? 'animate-pulse' : ''}`}></div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-white text-sm font-medium">{notif.title}</p>
                                {!notif.read && <span className="w-2 h-2 bg-blue-500 rounded-full shrink-0"></span>}
                              </div>
                              <p className="text-slate-400 text-xs mt-0.5">{notif.desc}</p>
                            </div>
                            <span className="text-slate-500 text-xs shrink-0">{notif.time}</span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {/* Footer */}
                <div className="px-4 py-3 border-t border-slate-700 flex items-center justify-between">
                  {showApprovalTab && (
                    <button
                      onClick={() => { if (onNavigate) onNavigate('pending-approvals'); setShowNotifications(false) }}
                      className="text-blue-400 hover:text-blue-300 text-xs font-medium flex items-center gap-1"
                    >
                      View All Approvals <FiChevronRight size={12} />
                    </button>
                  )}
                  <button className="text-slate-500 hover:text-slate-300 text-xs ml-auto">Mark all read</button>
                </div>
              </div>
            )}
          </div>

          {/* User */}
          <div className="flex items-center gap-2 bg-slate-700/50 border border-slate-600 rounded-lg px-3 py-1.5 cursor-pointer hover:bg-slate-700 transition-all">
            <div className={`rounded-full p-1 ${
              currentUser?.role === 'Admin' ? 'bg-red-600' :
              currentUser?.role === 'Director' ? 'bg-purple-600' :
              currentUser?.role === 'Manager' ? 'bg-blue-600' :
              currentUser?.role === 'Supervisor' ? 'bg-green-600' : 'bg-slate-600'
            }`}>
              <FiUser className="text-white text-sm" />
            </div>
            <div className="hidden md:block">
              <p className="text-slate-300 text-sm leading-none">{currentUser?.name}</p>
              <p className="text-slate-500 text-xs">{currentUser?.role}</p>
            </div>
          </div>
        </div>
      </header>

      {selectedApproval && (
        <ApprovalDetailModal
          item={selectedApproval}
          onClose={() => setSelectedApproval(null)}
          onAction={handleApprovalAction}
        />
      )}
    </>
  )
}

export default Navbar