import { useState } from 'react'
import { MdInventory, MdDashboard } from 'react-icons/md'
import {
  FiBarChart2, FiLogOut, FiChevronLeft, FiChevronRight,
  FiSettings, FiUsers, FiShield, FiTruck, FiUserPlus,
  FiRepeat, FiShoppingCart, FiCornerDownLeft, FiSend,
  FiChevronDown, FiChevronUp, FiBox, FiCheckSquare, FiClock
} from 'react-icons/fi'
import { useAuth } from '../context/AuthContext'
import { FiDollarSign } from 'react-icons/fi'

function Sidebar({ activeModal, setActiveModal }) {
  const { currentUser, logout, isAdmin, canSeeApprovals, getApprovalCount } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [openMenus, setOpenMenus] = useState({})

  const approvalCount = getApprovalCount()

  // Build menu dynamically based on role
  const transactionSubItems = [
    { id: 'grn', label: 'GRN', icon: FiShoppingCart },
    { id: 'goods-return', label: 'Goods Returns', icon: FiCornerDownLeft },
    { id: 'issuing', label: 'Goods Issuing', icon: FiSend },
  ]

  // Only show Pending Approvals if user has permission
  if (canSeeApprovals()) {
    transactionSubItems.push({
      id: 'pending-approvals',
      label: 'Pending Approvals',
      icon: FiClock,
      badge: approvalCount > 0 ? approvalCount : null,
    })
  }

  const settingsSubItems = [
    { id: 'user-creation', label: 'User Creation', icon: FiUserPlus },
    { id: 'user-permission', label: 'User Permission', icon: FiShield },
    { id: 'supplier-creation', label: 'Supplier Creation', icon: FiTruck },
    { id: 'customer-creation', label: 'Customer Creation', icon: FiUsers },
    { id: 'material-master', label: 'Material Master', icon: FiBox },
    { id: 'approval-config', label: 'Approval Config', icon: FiCheckSquare },
    { id: 'receivables', label: 'Receivables', icon: FiDollarSign },
    { id: 'reports', label: 'Reports & Analytics', icon: FiBarChart2 },
  ]

  // Non-admin can only see limited settings
  const visibleSettings = isAdmin()
    ? settingsSubItems
    : settingsSubItems.filter((s) =>
        ['supplier-creation', 'customer-creation', 'material-master'].includes(s.id)
      )

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: MdDashboard },
    {
      id: 'transactions',
      label: 'Transactions',
      icon: FiRepeat,
      subItems: transactionSubItems,
    },
    { id: 'inventory', label: 'Inventory Monitoring', icon: FiBarChart2 },
  ]

  // Only show settings if there are visible items
  if (visibleSettings.length > 0) {
    menuItems.push({
      id: 'settings',
      label: 'Settings',
      icon: FiSettings,
      subItems: visibleSettings,
    })
  }

  const toggleSubmenu = (menuId) => {
    if (collapsed) {
      setCollapsed(false)
      setOpenMenus({ [menuId]: true })
      return
    }
    setOpenMenus((prev) => ({ ...prev, [menuId]: !prev[menuId] }))
  }

  const isSubActive = (item) => {
    if (item.subItems) {
      return item.subItems.some((sub) => activeModal.startsWith(sub.id))
    }
    return false
  }

  return (
    <aside
      className={`${
        collapsed ? 'w-16' : 'w-64'
      } bg-slate-900 border-r border-slate-700/50 flex flex-col transition-all duration-300 min-h-screen relative`}
    >
      <button
        onClick={() => {
          setCollapsed(!collapsed)
          if (!collapsed) setOpenMenus({})
        }}
        className="absolute -right-3 top-20 bg-slate-700 border border-slate-600 text-white rounded-full p-1 z-10 hover:bg-slate-600 transition-colors"
      >
        {collapsed ? <FiChevronRight size={14} /> : <FiChevronLeft size={14} />}
      </button>

      {/* Logo */}
      <div className="flex items-center gap-3 p-4 border-b border-slate-700/50 h-16">
        <div className="bg-blue-600 p-2 rounded-lg shrink-0">
          <MdInventory className="text-white text-xl" />
        </div>
        {!collapsed && (
          <span className="text-white font-bold text-lg tracking-tight">InvTrack</span>
        )}
      </div>

      {/* Role Badge */}
      {!collapsed && currentUser && (
        <div className="mx-3 mt-3 px-3 py-2 bg-slate-800/80 rounded-lg border border-slate-700/50">
          <div className="flex items-center gap-2">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 ${
                currentUser.role === 'Admin'
                  ? 'bg-gradient-to-br from-red-500 to-orange-600'
                  : currentUser.role === 'Director'
                  ? 'bg-gradient-to-br from-purple-500 to-pink-600'
                  : currentUser.role === 'Manager'
                  ? 'bg-gradient-to-br from-blue-500 to-cyan-600'
                  : currentUser.role === 'Supervisor'
                  ? 'bg-gradient-to-br from-green-500 to-teal-600'
                  : 'bg-gradient-to-br from-slate-500 to-slate-600'
              }`}
            >
              {currentUser.avatar}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-medium truncate">{currentUser.name}</p>
              <p
                className={`text-xs ${
                  currentUser.role === 'Admin'
                    ? 'text-red-400'
                    : currentUser.role === 'Director'
                    ? 'text-purple-400'
                    : currentUser.role === 'Manager'
                    ? 'text-blue-400'
                    : currentUser.role === 'Supervisor'
                    ? 'text-green-400'
                    : 'text-slate-400'
                }`}
              >
                {currentUser.role}
                {isAdmin() && ' • Full Access'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 mt-2 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon
          const hasSubItems = item.subItems && item.subItems.length > 0
          const isOpen = openMenus[item.id]
          const isActive = activeModal.startsWith(item.id) || isSubActive(item)

          return (
            <div key={item.id}>
              <button
                onClick={() =>
                  hasSubItems ? toggleSubmenu(item.id) : setActiveModal(item.id)
                }
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative ${
                  isActive && !hasSubItems
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                    : isActive && hasSubItems
                    ? 'bg-slate-800 text-blue-400 border border-slate-700'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="text-xl shrink-0" />
                {!collapsed && (
                  <>
                    <span className="whitespace-nowrap flex-1 text-left">{item.label}</span>
                    {hasSubItems &&
                      (isOpen ? <FiChevronUp size={14} /> : <FiChevronDown size={14} />)}
                  </>
                )}
                {collapsed && (
                  <div className="absolute left-16 bg-slate-700 text-white text-xs px-3 py-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-xl">
                    {item.label}
                  </div>
                )}
              </button>

              {hasSubItems && !collapsed && (
                <div
                  className={`overflow-hidden transition-all duration-300 ${
                    isOpen ? 'max-h-96 opacity-100 mt-1' : 'max-h-0 opacity-0'
                  }`}
                >
                  <div className="ml-4 pl-3 border-l-2 border-slate-700 space-y-1 py-1">
                    {item.subItems.map((sub) => {
                      const SubIcon = sub.icon
                      const isSubItemActive = activeModal.startsWith(sub.id)
                      return (
                        <button
                          key={sub.id}
                          onClick={() => setActiveModal(sub.id)}
                          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
                            isSubItemActive
                              ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                              : 'text-slate-500 hover:bg-slate-800 hover:text-slate-300'
                          }`}
                        >
                          <SubIcon className="text-base shrink-0" />
                          <span className="flex-1 text-left whitespace-nowrap">{sub.label}</span>
                          {sub.badge && (
                            <span className="bg-red-500 text-white text-xs px-1.5 py-0.5 rounded-full font-bold animate-pulse">
                              {sub.badge}
                            </span>
                          )}
                          {isSubItemActive && (
                            <div className="w-1.5 h-1.5 bg-blue-400 rounded-full"></div>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-slate-700/50">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-all"
        >
          <FiLogOut className="text-xl shrink-0" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  )
}

export default Sidebar