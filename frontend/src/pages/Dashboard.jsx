import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'
import Navbar from '../components/Navbar'
import GRNModal from '../components/modals/GRNModal'
import GRNFormModal from '../components/modals/GRNFormModal'
import GRNDetailView from '../components/modals/GRNDetailView'
import IssuingModal from '../components/modals/IssuingModal'
import IssuingFormModal from '../components/modals/IssuingFormModal'
import GoodsReturnModal from '../components/modals/GoodsReturnModal'
import GoodsReturnFormModal from '../components/modals/GoodsReturnFormModal'
import InventoryMonitoringModal from '../components/modals/InventoryMonitoringModal'
import UserCreationModal from '../components/modals/UserCreationModal'
import UserPermissionModal from '../components/modals/UserPermissionModal'
import SupplierCreationModal from '../components/modals/SupplierCreationModal'
import CustomerCreationModal from '../components/modals/CustomerCreationModal'
import MaterialMasterModal from '../components/modals/MaterialMasterModal'
import ApprovalConfigModal from '../components/modals/ApprovalConfigModal'
import PendingApprovalsModal from '../components/modals/PendingApprovalsModal'
import GoodsReturnDetailView from '../components/modals/GoodsReturnDetailView'
import IssuingDetailView from '../components/modals/IssuingDetailView'
import ReceivablesModal from '../components/modals/ReceivablesModal'
import {
  FiShoppingCart, FiBarChart2, FiPackage,
  FiCornerDownLeft, FiSend, FiTruck, FiBox, FiClock,
  FiDollarSign, FiUsers, FiLoader, FiRefreshCw, FiTrendingUp,
  FiAlertTriangle, FiCheckCircle
} from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { dashboardService } from '../api/services'
import { formatCurrency, formatCompact } from '../utils/currency'
import toast from 'react-hot-toast'

import ReportsModal from '../components/modals/ReportsModal'


const quickActions = [
  { id: 'grn', label: 'GRN', desc: 'Manage received goods', icon: FiShoppingCart, color: 'bg-green-600 hover:bg-green-500', shadow: 'shadow-green-600/20' },
  { id: 'issuing', label: 'Issue Items', desc: 'Issue from stock', icon: FiSend, color: 'bg-purple-600 hover:bg-purple-500', shadow: 'shadow-purple-600/20' },
  { id: 'goods-return', label: 'Goods Return', desc: 'Return to supplier', icon: FiCornerDownLeft, color: 'bg-red-600 hover:bg-red-500', shadow: 'shadow-red-600/20' },
  { id: 'inventory', label: 'Monitor Stock', desc: 'View stock levels', icon: FiBarChart2, color: 'bg-orange-600 hover:bg-orange-500', shadow: 'shadow-orange-600/20' },
  { id: 'material-master', label: 'Materials', desc: 'Material catalog', icon: FiBox, color: 'bg-amber-600 hover:bg-amber-500', shadow: 'shadow-amber-600/20' },
  { id: 'receivables', label: 'Receivables', desc: 'Outstanding payments', icon: FiDollarSign, color: 'bg-teal-600 hover:bg-teal-500', shadow: 'shadow-teal-600/20' },
]

function DashboardHome({ setActiveModal }) {
  const { currentUser, canSeeApprovals, getApprovalCount } = useAuth()
  const approvalCount = getApprovalCount()

  const [stats, setStats] = useState(null)
  const [activities, setActivities] = useState([])
  const [topMaterials, setTopMaterials] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    fetchDashboardData()
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => fetchDashboardData(true), 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchDashboardData = async (silent = false) => {
    try {
      if (!silent) setLoading(true)
      else setRefreshing(true)

      const [statsRes, activityRes, materialsRes] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getRecentActivity(),
        dashboardService.getTopMaterials(),
      ])

      setStats(statsRes)
      setActivities(activityRes.data || [])
      setTopMaterials(materialsRes.topIssued || [])
    } catch (error) {
      if (!silent) toast.error('Failed to load dashboard')
      console.error(error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const handleRefresh = () => fetchDashboardData()

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[600px]">
        <div className="text-center">
          <FiLoader className="animate-spin text-4xl text-blue-400 mx-auto mb-2" />
          <p className="text-slate-400">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  // Build dynamic stats from real data
  const statsData = [
    {
      label: 'Total GRN',
      value: stats?.grn?.total || 0,
      subValue: formatCompact(stats?.grn?.totalValue || 0),
      icon: FiShoppingCart,
      color: 'bg-green-600',
      onClick: () => setActiveModal('grn'),
    },
    {
      label: 'Items Issued',
      value: stats?.issuing?.total || 0,
      subValue: formatCompact(stats?.issuing?.totalValue || 0),
      icon: FiSend,
      color: 'bg-purple-600',
      onClick: () => setActiveModal('issuing'),
    },
    {
      label: 'Low Stock',
      value: stats?.inventory?.lowStock || 0,
      subValue: `${stats?.inventory?.outOfStock || 0} out of stock`,
      icon: FiAlertTriangle,
      color: 'bg-yellow-600',
      onClick: () => setActiveModal('inventory'),
      isAlert: (stats?.inventory?.lowStock || 0) > 0,
    },
    {
      label: 'Total Materials',
      value: stats?.inventory?.totalMaterials || 0,
      subValue: `${stats?.inventory?.totalStock || 0} units`,
      icon: FiPackage,
      color: 'bg-blue-600',
      onClick: () => setActiveModal('material-master'),
    },
    {
      label: 'Returns',
      value: stats?.returns?.total || 0,
      subValue: formatCompact(stats?.returns?.totalValue || 0),
      icon: FiCornerDownLeft,
      color: 'bg-red-600',
      onClick: () => setActiveModal('goods-return'),
    },
    {
      label: 'Receivables',
      value: formatCompact(stats?.totalReceivables || 0),
      subValue: `${stats?.customers || 0} customers`,
      icon: FiDollarSign,
      color: 'bg-teal-600',
      onClick: () => setActiveModal('receivables'),
    },
  ]

  return (
    <div className="p-6 space-y-6">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white text-2xl font-bold">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {currentUser?.name?.split(' ')[0]}! 👋
          </h2>
          <p className="text-slate-400 mt-1">Here's what's happening in your inventory today.</p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 px-4 py-2 rounded-xl text-sm transition-all"
        >
          <FiRefreshCw className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Approval Banner */}
      {canSeeApprovals() && approvalCount > 0 && (
        <div
          onClick={() => setActiveModal('pending-approvals')}
          className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 flex items-center justify-between cursor-pointer hover:bg-yellow-500/20 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="bg-yellow-500/20 p-2 rounded-lg">
              <FiClock className="text-yellow-400 text-xl" />
            </div>
            <div>
              <p className="text-yellow-300 font-semibold text-sm">
                {approvalCount} Pending Approval{approvalCount !== 1 ? 's' : ''}
              </p>
              <p className="text-slate-400 text-xs mt-0.5">Transactions waiting for your approval</p>
            </div>
          </div>
          <span className="text-yellow-400 text-sm font-medium">View All →</span>
        </div>
      )}

      {/* Low Stock Alert */}
      {(stats?.inventory?.outOfStock || 0) > 0 && (
        <div
          onClick={() => setActiveModal('inventory')}
          className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-center justify-between cursor-pointer hover:bg-red-500/20 transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="bg-red-500/20 p-2 rounded-lg">
              <FiAlertTriangle className="text-red-400 text-xl" />
            </div>
            <div>
              <p className="text-red-300 font-semibold text-sm">
                {stats.inventory.outOfStock} Item{stats.inventory.outOfStock !== 1 ? 's' : ''} Out of Stock!
              </p>
              <p className="text-slate-400 text-xs mt-0.5">Immediate restocking required</p>
            </div>
          </div>
          <span className="text-red-400 text-sm font-medium">View Inventory →</span>
        </div>
      )}

      {/* Stats Grid - Real Data */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statsData.map(({ label, value, subValue, icon: Icon, color, onClick, isAlert }) => (
          <div
            key={label}
            onClick={onClick}
            className={`bg-slate-800 border ${isAlert ? 'border-yellow-500/30' : 'border-slate-700'} rounded-xl p-4 hover:border-slate-600 transition-all cursor-pointer hover:scale-[1.02]`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-slate-400 text-xs">{label}</p>
                <p className="text-white text-2xl font-bold mt-1 truncate">{value}</p>
                {subValue && (
                  <p className="text-slate-500 text-xs mt-1 truncate">{subValue}</p>
                )}
              </div>
              <div className={`${color} p-2 rounded-lg shrink-0 ml-2`}>
                <Icon className="text-white text-lg" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Detailed Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* GRN Stats */}
        <div className="bg-gradient-to-br from-green-600/10 to-emerald-600/10 border border-green-500/30 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="bg-green-600 p-2 rounded-lg">
                <FiShoppingCart className="text-white text-sm" />
              </div>
              <h3 className="text-white font-semibold text-sm">GRN Status</h3>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Total:</span>
              <span className="text-white font-bold">{stats?.grn?.total || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-green-400">Approved:</span>
              <span className="text-green-400 font-bold">{stats?.grn?.approved || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-yellow-400">Pending:</span>
              <span className="text-yellow-400 font-bold">{stats?.grn?.pending || 0}</span>
            </div>
            <div className="flex justify-between text-sm pt-2 border-t border-green-500/30">
              <span className="text-slate-300">Total Value:</span>
              <span className="text-green-400 font-bold">{formatCompact(stats?.grn?.totalValue || 0)}</span>
            </div>
          </div>
        </div>

        {/* Issuing Stats */}
        <div className="bg-gradient-to-br from-purple-600/10 to-pink-600/10 border border-purple-500/30 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="bg-purple-600 p-2 rounded-lg">
                <FiSend className="text-white text-sm" />
              </div>
              <h3 className="text-white font-semibold text-sm">Issuing Status</h3>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Total:</span>
              <span className="text-white font-bold">{stats?.issuing?.total || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-green-400">Approved:</span>
              <span className="text-green-400 font-bold">{stats?.issuing?.approved || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-yellow-400">Pending:</span>
              <span className="text-yellow-400 font-bold">{stats?.issuing?.pending || 0}</span>
            </div>
            <div className="flex justify-between text-sm pt-2 border-t border-purple-500/30">
              <span className="text-slate-300">Total Value:</span>
              <span className="text-purple-400 font-bold">{formatCompact(stats?.issuing?.totalValue || 0)}</span>
            </div>
          </div>
        </div>

        {/* Inventory Health */}
        <div className="bg-gradient-to-br from-blue-600/10 to-cyan-600/10 border border-blue-500/30 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="bg-blue-600 p-2 rounded-lg">
                <FiPackage className="text-white text-sm" />
              </div>
              <h3 className="text-white font-semibold text-sm">Inventory Health</h3>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-400">Total Items:</span>
              <span className="text-white font-bold">{stats?.inventory?.totalMaterials || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-green-400">In Stock:</span>
              <span className="text-green-400 font-bold">
                {(stats?.inventory?.totalMaterials || 0) - (stats?.inventory?.lowStock || 0) - (stats?.inventory?.outOfStock || 0)}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-yellow-400">Low Stock:</span>
              <span className="text-yellow-400 font-bold">{stats?.inventory?.lowStock || 0}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-red-400">Out of Stock:</span>
              <span className="text-red-400 font-bold">{stats?.inventory?.outOfStock || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="text-slate-300 font-semibold mb-3">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map(({ id, label, desc, icon: Icon, color, shadow }) => (
            <button
              key={id}
              onClick={() => setActiveModal(id)}
              className={`${color} shadow-lg ${shadow} text-white rounded-xl p-5 flex items-center gap-4 transition-all duration-200 hover:scale-[1.02] text-left`}
            >
              <div className="bg-white/20 p-3 rounded-xl shrink-0">
                <Icon className="text-2xl" />
              </div>
              <div>
                <p className="font-semibold">{label}</p>
                <p className="text-sm text-white/70">{desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Top Materials & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Materials */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-slate-300 font-semibold flex items-center gap-2">
              <FiTrendingUp /> Top Issued Materials
            </h3>
            <span className="text-slate-500 text-xs">All time</span>
          </div>
          {topMaterials.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <FiPackage className="text-3xl mx-auto mb-2" />
              <p className="text-sm">No issuing data yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {topMaterials.map((mat, idx) => {
                const colors = ['bg-yellow-500', 'bg-slate-400', 'bg-orange-600', 'bg-blue-500', 'bg-purple-500']
                return (
                  <div key={mat._id} className="flex items-center gap-3 p-3 bg-slate-900/50 rounded-lg">
                    <div className={`${colors[idx]} w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium truncate">{mat.materialName}</p>
                      <p className="text-orange-400 font-mono text-xs">{mat.materialCode}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-white font-bold">{mat.totalQty}</p>
                      <p className="text-slate-500 text-xs">{formatCompact(mat.totalValue)}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-slate-300 font-semibold">Recent Activity</h3>
            <span className="text-slate-500 text-xs">Last 10 actions</span>
          </div>
          {activities.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <FiClock className="text-3xl mx-auto mb-2" />
              <p className="text-sm">No recent activity</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {activities.map((act, i) => (
                <div key={i} className="flex items-start gap-3 py-2 border-b border-slate-700/50 last:border-0">
                  <span className="text-xl shrink-0 mt-0.5">{act.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{act.action}</p>
                    <p className="text-slate-400 text-xs truncate">{act.detail}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs px-1.5 py-0.5 rounded-full ${
                        act.status === 'Approved' ? 'bg-green-500/20 text-green-400' :
                        act.status === 'Pending' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-red-500/20 text-red-400'
                      }`}>
                        {act.status}
                      </span>
                      <span className="text-slate-500 text-xs">{act.timeAgo}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Summary Footer */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-center">
          <FiUsers className="text-blue-400 text-xl mx-auto mb-2" />
          <p className="text-white text-xl font-bold">{stats?.customers || 0}</p>
          <p className="text-slate-400 text-xs">Active Customers</p>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-center">
          <FiTruck className="text-teal-400 text-xl mx-auto mb-2" />
          <p className="text-white text-xl font-bold">{stats?.suppliers || 0}</p>
          <p className="text-slate-400 text-xs">Active Suppliers</p>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-center">
          <FiClock className="text-yellow-400 text-xl mx-auto mb-2" />
          <p className="text-white text-xl font-bold">{stats?.pendingApprovals || 0}</p>
          <p className="text-slate-400 text-xs">Pending Approvals</p>
        </div>
        <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-center">
          <FiCheckCircle className="text-green-400 text-xl mx-auto mb-2" />
          <p className="text-white text-xl font-bold">
            {Math.round(((stats?.inventory?.totalMaterials || 0) - (stats?.inventory?.lowStock || 0) - (stats?.inventory?.outOfStock || 0)) / Math.max(1, stats?.inventory?.totalMaterials || 1) * 100)}%
          </p>
          <p className="text-slate-400 text-xs">Stock Health</p>
        </div>
      </div>
    </div>
  )
}

function Dashboard() {
  const [activeModal, setActiveModal] = useState('dashboard')
  const [selectedId, setSelectedId] = useState(null)

  const handleNavigate = (page, id = null) => {
    setActiveModal(page)
    if (id) setSelectedId(id)
  }

  const renderContent = () => {
    switch (activeModal) {
      case 'grn': return <GRNModal onNavigate={handleNavigate} />
      case 'grn-create': return <GRNFormModal onNavigate={handleNavigate} />
      case 'grn-view': return <GRNDetailView grnId={selectedId} onBack={() => handleNavigate('grn')} />
      case 'goods-return': return <GoodsReturnModal onNavigate={handleNavigate} />
      case 'goods-return-create': return <GoodsReturnFormModal onNavigate={handleNavigate} />
      case 'goods-return-view': return <GoodsReturnDetailView returnId={selectedId} onBack={() => handleNavigate('goods-return')} />
      case 'issuing': return <IssuingModal onNavigate={handleNavigate} />
      case 'issuing-create': return <IssuingFormModal onNavigate={handleNavigate} />
      case 'issuing-view': return <IssuingDetailView issuingId={selectedId} onBack={() => handleNavigate('issuing')} />
      case 'receivables': return <ReceivablesModal onNavigate={handleNavigate} />
      case 'inventory': return <InventoryMonitoringModal />
      case 'user-creation': return <UserCreationModal />
      case 'user-permission': return <UserPermissionModal />
      case 'supplier-creation': return <SupplierCreationModal />
      case 'customer-creation': return <CustomerCreationModal />
      case 'material-master': return <MaterialMasterModal />
      case 'approval-config': return <ApprovalConfigModal />
      case 'pending-approvals': return <PendingApprovalsModal />
      case 'reports':return <ReportsModal />
      default: return <DashboardHome setActiveModal={setActiveModal} />
    }
  }

  return (
    <div className="flex min-h-screen bg-slate-900">
      <Sidebar activeModal={activeModal} setActiveModal={setActiveModal} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar activeModal={activeModal} onNavigate={handleNavigate} />
        <main className="flex-1 overflow-y-auto">{renderContent()}</main>
      </div>
    </div>
  )
}

export default Dashboard