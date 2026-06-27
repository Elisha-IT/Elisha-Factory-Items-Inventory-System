import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  FiCheckSquare, FiSave, FiPlus, FiTrash2,
  FiToggleLeft, FiToggleRight, FiUser, FiDollarSign,
  FiAlertCircle, FiChevronDown, FiChevronUp, FiInfo, FiLoader
} from 'react-icons/fi'
import { MdDragIndicator } from 'react-icons/md'
import { approvalService } from '../../api/services'

const roleColors = {
  Admin: 'bg-red-500/20 text-red-400',
  Director: 'bg-purple-500/20 text-purple-400',
  Manager: 'bg-blue-500/20 text-blue-400',
  Supervisor: 'bg-green-500/20 text-green-400',
}

const colorMap = {
  green: { border: 'border-green-500/30', bg: 'bg-green-500/10', badge: 'bg-green-500/20 text-green-400', dot: 'bg-green-500', ring: 'ring-green-500/30' },
  red: { border: 'border-red-500/30', bg: 'bg-red-500/10', badge: 'bg-red-500/20 text-red-400', dot: 'bg-red-500', ring: 'ring-red-500/30' },
  purple: { border: 'border-purple-500/30', bg: 'bg-purple-500/10', badge: 'bg-purple-500/20 text-purple-400', dot: 'bg-purple-500', ring: 'ring-purple-500/30' },
}

// Level Card Component
function LevelCard({ level, levelIndex, colors, availableUsers, onUpdateLevel, onRemoveLevel, onAddApprover, onRemoveApprover }) {
  const [showUserPicker, setShowUserPicker] = useState(false)
  const [expanded, setExpanded] = useState(true)

  const alreadyAdded = level.approvers.map(a => (a.user || a._id || a.id)?.toString())
  const availableToAdd = availableUsers.filter(u => !alreadyAdded.includes(u._id?.toString()))

  return (
    <div className={`border ${colors.border} rounded-xl overflow-hidden`}>
      <div className={`${colors.bg} px-4 py-3 flex items-center justify-between`}>
        <div className="flex items-center gap-3">
          <MdDragIndicator className="text-slate-500 cursor-grab" />
          <div className={`w-7 h-7 rounded-full ${colors.dot} flex items-center justify-center text-white text-xs font-bold`}>
            {levelIndex + 1}
          </div>
          <input
            type="text"
            value={level.name}
            onChange={(e) => onUpdateLevel(levelIndex, 'name', e.target.value)}
            className="bg-transparent text-white text-sm font-semibold focus:outline-none focus:bg-slate-800 focus:px-2 rounded transition-all w-48"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs px-2 py-0.5 rounded-full ${colors.badge}`}>
            {level.approvers.length} approver{level.approvers.length !== 1 ? 's' : ''}
          </span>
          <button onClick={() => setExpanded(!expanded)} className="text-slate-400 hover:text-white transition-colors">
            {expanded ? <FiChevronUp size={16} /> : <FiChevronDown size={16} />}
          </button>
          <button onClick={() => onRemoveLevel(levelIndex)} className="text-slate-500 hover:text-red-400 transition-colors">
            <FiTrash2 size={14} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="p-4 bg-slate-900/30 space-y-4">
          {/* Amount Range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block flex items-center gap-1">
                <FiDollarSign size={11} /> Min Amount (LKR)
              </label>
              <input
                type="number"
                value={level.minAmount}
                onChange={(e) => onUpdateLevel(levelIndex, 'minAmount', e.target.value)}
                placeholder="0"
                min="0"
                className="w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block flex items-center gap-1">
                <FiDollarSign size={11} /> Max Amount (LKR)
              </label>
              <input
                type="number"
                value={level.maxAmount || ''}
                onChange={(e) => onUpdateLevel(levelIndex, 'maxAmount', e.target.value || null)}
                placeholder="No limit"
                min="0"
                className="w-full bg-slate-900 border border-slate-700 text-white placeholder-slate-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Approvers */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-slate-400 text-xs flex items-center gap-1">
                <FiUser size={11} /> Approvers
              </label>
              <div className="relative">
                <button
                  onClick={() => setShowUserPicker(!showUserPicker)}
                  disabled={availableToAdd.length === 0}
                  className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 disabled:text-slate-600 transition-colors"
                >
                  <FiPlus size={12} /> Add Approver
                </button>

                {showUserPicker && (
                  <div className="absolute right-0 top-6 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl z-50 w-56 overflow-hidden">
                    <div className="p-2 border-b border-slate-700">
                      <p className="text-slate-400 text-xs font-semibold px-2">Select Approver</p>
                    </div>
                    <div className="max-h-48 overflow-y-auto">
                      {availableToAdd.length === 0 ? (
                        <p className="text-slate-500 text-xs text-center py-4">All users added</p>
                      ) : availableToAdd.map(user => (
                        <button
                          key={user._id}
                          onClick={() => {
                            onAddApprover(levelIndex, user)
                            setShowUserPicker(false)
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-slate-700 transition-colors"
                        >
                          <div className="w-7 h-7 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0">
                            {user.avatar || user.name?.charAt(0)}
                          </div>
                          <div className="text-left">
                            <p className="text-white text-xs font-medium">{user.name}</p>
                            <span className={`text-xs px-1.5 py-0.5 rounded-full ${roleColors[user.role] || roleColors.Supervisor}`}>{user.role}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {level.approvers.length === 0 ? (
              <div className="border-2 border-dashed border-slate-700 rounded-lg p-4 text-center">
                <FiUser className="text-slate-600 text-xl mx-auto mb-1" />
                <p className="text-slate-500 text-xs">No approvers assigned</p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {level.approvers.map((approver, idx) => (
                  <div key={idx} className="flex items-center gap-2 bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5">
                    <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                      {approver.name?.charAt(0)}
                    </div>
                    <div>
                      <p className="text-white text-xs font-medium">{approver.name}</p>
                      <p className={`text-xs px-1.5 rounded-full ${roleColors[approver.role] || roleColors.Supervisor}`}>{approver.role}</p>
                    </div>
                    <button
                      onClick={() => onRemoveApprover(levelIndex, approver.user || approver._id || approver.id)}
                      className="text-slate-500 hover:text-red-400 transition-colors ml-1"
                    >
                      <FiTrash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// Module Card Component
function ModuleCard({ moduleKey, config, colors, availableUsers, onToggle, onUpdateConfig, onAddLevel, onRemoveLevel, onUpdateLevel, onAddApprover, onRemoveApprover }) {
  const [expanded, setExpanded] = useState(true)

  return (
    <div className={`bg-slate-800 border ${config.enabled ? colors.border : 'border-slate-700'} rounded-2xl overflow-hidden transition-all duration-300`}>
      <div className="px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{config.icon}</span>
          <div>
            <h3 className="text-white font-semibold">{config.label}</h3>
            <p className="text-slate-400 text-xs mt-0.5">
              {config.enabled
                ? `${config.levels.length} approval level${config.levels.length !== 1 ? 's' : ''} configured`
                : 'Approval disabled - auto approved'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
            config.enabled ? `${colors.badge}` : 'bg-slate-700 text-slate-400'
          }`}>
            {config.enabled ? 'Approval ON' : 'Approval OFF'}
          </span>
          <button
            onClick={() => onToggle(moduleKey)}
            className={`transition-colors ${config.enabled ? 'text-blue-400 hover:text-blue-300' : 'text-slate-500 hover:text-slate-300'}`}
          >
            {config.enabled ? <FiToggleRight className="text-3xl" /> : <FiToggleLeft className="text-3xl" />}
          </button>
          {config.enabled && (
            <button onClick={() => setExpanded(!expanded)} className="text-slate-400 hover:text-white transition-colors">
              {expanded ? <FiChevronUp /> : <FiChevronDown />}
            </button>
          )}
        </div>
      </div>

      {config.enabled && expanded && (
        <div className="px-5 pb-5 space-y-4 border-t border-slate-700/50 pt-4">
          {/* Auto Approve */}
          <div className="flex items-center gap-4 bg-slate-900/50 rounded-xl p-4">
            <div className="bg-yellow-500/20 p-2.5 rounded-lg">
              <FiAlertCircle className="text-yellow-400 text-lg" />
            </div>
            <div className="flex-1">
              <p className="text-white text-sm font-medium">Auto-Approve Below</p>
              <p className="text-slate-400 text-xs">Transactions below this amount skip approval</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400 text-sm">Rs.</span>
              <input
                type="number"
                value={config.autoApproveBelow}
                onChange={(e) => onUpdateConfig(moduleKey, 'autoApproveBelow', parseFloat(e.target.value) || 0)}
                min="0"
                className="w-28 bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm text-right focus:outline-none focus:ring-2 focus:ring-yellow-500"
              />
            </div>
          </div>

          {/* Levels */}
          <div className="space-y-3">
            {config.levels.map((level, levelIdx) => (
              <LevelCard
                key={levelIdx}
                level={level}
                levelIndex={levelIdx}
                colors={colors}
                availableUsers={availableUsers}
                onUpdateLevel={(lIdx, field, val) => onUpdateLevel(moduleKey, lIdx, field, val)}
                onRemoveLevel={(lIdx) => onRemoveLevel(moduleKey, lIdx)}
                onAddApprover={(lIdx, user) => onAddApprover(moduleKey, lIdx, user)}
                onRemoveApprover={(lIdx, userId) => onRemoveApprover(moduleKey, lIdx, userId)}
              />
            ))}
          </div>

          <button
            onClick={() => onAddLevel(moduleKey)}
            className="w-full flex items-center justify-center gap-2 border-2 border-dashed border-slate-700 hover:border-blue-500/50 text-slate-500 hover:text-blue-400 rounded-xl py-3 text-sm font-medium transition-all duration-200"
          >
            <FiPlus /> Add Approval Level
          </button>
        </div>
      )}
    </div>
  )
}

function ApprovalConfigModal() {
  const [modules, setModules] = useState({})
  const [availableUsers, setAvailableUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [fetchLoading, setFetchLoading] = useState(true)
  const [savedAt, setSavedAt] = useState(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setFetchLoading(true)
      const [configRes, usersRes] = await Promise.all([
        approvalService.getConfig(),
        approvalService.getAvailableApprovers(),
      ])
      setModules(configRes || {})
      setAvailableUsers(usersRes.data || [])
    } catch (error) {
      toast.error('Failed to load approval config')
      console.error(error)
    } finally {
      setFetchLoading(false)
    }
  }

  const handleToggle = (moduleKey) => {
    setModules(prev => ({
      ...prev,
      [moduleKey]: { ...prev[moduleKey], enabled: !prev[moduleKey].enabled }
    }))
  }

  const handleUpdateConfig = (moduleKey, field, value) => {
    setModules(prev => ({
      ...prev,
      [moduleKey]: { ...prev[moduleKey], [field]: value }
    }))
  }

  const handleAddLevel = (moduleKey) => {
    const mod = modules[moduleKey]
    const newLevel = {
      level: mod.levels.length + 1,
      name: `Level ${mod.levels.length + 1} - Approver`,
      approvers: [],
      minAmount: 0,
      maxAmount: null,
    }
    setModules(prev => ({
      ...prev,
      [moduleKey]: { ...prev[moduleKey], levels: [...prev[moduleKey].levels, newLevel] }
    }))
    toast.success('New approval level added!')
  }

  const handleRemoveLevel = (moduleKey, levelIdx) => {
    const mod = modules[moduleKey]
    if (mod.levels.length === 1) {
      toast.error('At least one approval level required!')
      return
    }
    if (confirm('Remove this approval level?')) {
      setModules(prev => ({
        ...prev,
        [moduleKey]: {
          ...prev[moduleKey],
          levels: prev[moduleKey].levels.filter((_, i) => i !== levelIdx)
        }
      }))
      toast.success('Level removed!')
    }
  }

  const handleUpdateLevel = (moduleKey, levelIdx, field, value) => {
    setModules(prev => {
      const levels = [...prev[moduleKey].levels]
      levels[levelIdx] = { ...levels[levelIdx], [field]: value }
      return { ...prev, [moduleKey]: { ...prev[moduleKey], levels } }
    })
  }

  const handleAddApprover = (moduleKey, levelIdx, user) => {
    setModules(prev => {
      const levels = [...prev[moduleKey].levels]
      levels[levelIdx] = {
        ...levels[levelIdx],
        approvers: [...levels[levelIdx].approvers, {
          user: user._id,
          name: user.name,
          role: user.role,
        }]
      }
      return { ...prev, [moduleKey]: { ...prev[moduleKey], levels } }
    })
    toast.success(`${user.name} added as approver!`)
  }

  const handleRemoveApprover = (moduleKey, levelIdx, userId) => {
    setModules(prev => {
      const levels = [...prev[moduleKey].levels]
      levels[levelIdx] = {
        ...levels[levelIdx],
        approvers: levels[levelIdx].approvers.filter(a => (a.user || a._id || a.id)?.toString() !== userId?.toString())
      }
      return { ...prev, [moduleKey]: { ...prev[moduleKey], levels } }
    })
    toast.success('Approver removed!')
  }

  const handleSave = async () => {
    // Validate
    const errors = []
    Object.entries(modules).forEach(([key, mod]) => {
      if (mod.enabled) {
        mod.levels.forEach((level, idx) => {
          if (level.approvers.length === 0) {
            errors.push(`${mod.label} - Level ${idx + 1} has no approvers!`)
          }
        })
      }
    })

    if (errors.length > 0) {
      errors.forEach(err => toast.error(err))
      return
    }

    setLoading(true)
    try {
      await approvalService.updateConfig(modules)
      setSavedAt(new Date().toLocaleTimeString())
      toast.success('Approval configuration saved!')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save')
    } finally {
      setLoading(false)
    }
  }

  if (fetchLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <FiLoader className="animate-spin text-4xl text-blue-400 mx-auto mb-2" />
          <p className="text-slate-400">Loading configuration...</p>
        </div>
      </div>
    )
  }

  const totalLevels = Object.values(modules).reduce((sum, m) => sum + (m.enabled ? m.levels.length : 0), 0)
  const totalApprovers = Object.values(modules).reduce((sum, m) => {
    if (!m.enabled) return sum
    return sum + m.levels.reduce((s, l) => s + l.approvers.length, 0)
  }, 0)
  const enabledModules = Object.values(modules).filter(m => m.enabled).length

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <FiCheckSquare className="text-white text-xl" />
          </div>
          <div>
            <h2 className="text-white text-xl font-bold">Approval Configuration</h2>
            <p className="text-slate-400 text-sm">Configure approval workflows per module</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {savedAt && (
            <span className="text-slate-400 text-xs flex items-center gap-1">
              <FiInfo size={12} /> Saved at {savedAt}
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white font-semibold px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-600/20"
          >
            {loading ? <FiLoader className="animate-spin" /> : <FiSave />}
            {loading ? 'Saving...' : 'Save Config'}
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-white">{Object.keys(modules).length}</p>
          <p className="text-slate-400 text-xs">Total Modules</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-green-400">{enabledModules}</p>
          <p className="text-slate-400 text-xs">Approval Enabled</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-blue-400">{totalLevels}</p>
          <p className="text-slate-400 text-xs">Total Levels</p>
        </div>
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
          <p className="text-2xl font-bold text-purple-400">{totalApprovers}</p>
          <p className="text-slate-400 text-xs">Total Approvers</p>
        </div>
      </div>

      {/* Info Banner */}
      <div className="bg-blue-600/10 border border-blue-500/30 rounded-xl p-4 flex items-start gap-3">
        <FiInfo className="text-blue-400 mt-0.5 shrink-0" />
        <div>
          <p className="text-blue-300 text-sm font-medium">How Approval Works</p>
          <p className="text-slate-400 text-xs mt-1">
            Toggle approval on/off per module. Add multiple levels with different approvers.
            Set amount ranges to control which level handles which transaction value.
          </p>
        </div>
      </div>

      {/* Module Cards */}
      <div className="space-y-6">
        {Object.entries(modules).map(([key, config]) => (
          <ModuleCard
            key={key}
            moduleKey={key}
            config={config}
            colors={colorMap[config.color] || colorMap.green}
            availableUsers={availableUsers}
            onToggle={handleToggle}
            onUpdateConfig={handleUpdateConfig}
            onAddLevel={handleAddLevel}
            onRemoveLevel={handleRemoveLevel}
            onUpdateLevel={handleUpdateLevel}
            onAddApprover={handleAddApprover}
            onRemoveApprover={handleRemoveApprover}
          />
        ))}
      </div>
    </div>
  )
}

export default ApprovalConfigModal