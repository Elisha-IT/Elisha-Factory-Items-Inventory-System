import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  FiSearch, FiFilter, FiRefreshCw, FiAlertTriangle,
  FiTrendingUp, FiTrendingDown, FiPackage, FiLoader,
  FiEye, FiBox, FiArrowUp, FiArrowDown, FiCornerDownLeft
} from 'react-icons/fi'
import { inventoryService } from '../../api/services'

const categories = ['All', 'T-Shirts', 'Shirts', 'Trousers', 'Shorts', 'Jackets', 'Kids Wear', 'Ladies Wear', 'Mens Wear', 'Uniforms', 'Other']

const statusConfig = {
  good: { label: 'In Stock', color: 'bg-green-500/20 text-green-400 border-green-500/30', dot: 'bg-green-400' },
  low: { label: 'Low Stock', color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', dot: 'bg-yellow-400' },
  out: { label: 'Out of Stock', color: 'bg-red-500/20 text-red-400 border-red-500/30', dot: 'bg-red-400' },
}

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

function InventoryMonitoringModal() {
  const [inventory, setInventory] = useState([])
  const [summary, setSummary] = useState({})
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('All')
  const [filterStatus, setFilterStatus] = useState('all')
  const [fetchLoading, setFetchLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedMaterial, setSelectedMaterial] = useState(null)
  const [movementsData, setMovementsData] = useState(null)
  const [movementsLoading, setMovementsLoading] = useState(false)

  useEffect(() => {
    fetchInventory()
  }, [])

  const fetchInventory = async () => {
    try {
      setFetchLoading(true)
      const result = await inventoryService.getAll()
      setInventory(result.data || [])
      setSummary(result.summary || {})
    } catch (error) {
      toast.error('Failed to load inventory')
      console.error(error)
    } finally {
      setFetchLoading(false)
    }
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchInventory()
    toast.success('Inventory refreshed!')
    setRefreshing(false)
  }

  const handleViewMovements = async (material) => {
    setSelectedMaterial(material)
    setMovementsLoading(true)
    try {
      const data = await inventoryService.getMovements(material._id)
      setMovementsData(data)
    } catch (error) {
      toast.error('Failed to load movements')
    } finally {
      setMovementsLoading(false)
    }
  }

  const filtered = inventory.filter((item) => {
    const matchSearch =
      item.name?.toLowerCase().includes(search.toLowerCase()) ||
      item.code?.toLowerCase().includes(search.toLowerCase())
    const matchCategory = filterCategory === 'All' || item.category === filterCategory
    const matchStatus = filterStatus === 'all' || item.status === filterStatus
    return matchSearch && matchCategory && matchStatus
  })

  return (
    <>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-orange-600 p-2 rounded-lg">
              <FiPackage className="text-white text-xl" />
            </div>
            <div>
              <h2 className="text-white text-xl font-bold">Inventory Monitoring</h2>
              <p className="text-slate-400 text-sm">Real-time stock overview</p>
            </div>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-300 px-4 py-2 rounded-xl text-sm transition-all"
          >
            <FiRefreshCw className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <div className="flex items-start justify-between mb-2">
              <div className="bg-blue-600/20 p-2 rounded-lg">
                <FiPackage className="text-blue-400 text-lg" />
              </div>
            </div>
            <p className="text-2xl font-bold text-white">{summary.totalMaterials || 0}</p>
            <p className="text-slate-400 text-xs">Total Items</p>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <div className="flex items-start justify-between mb-2">
              <div className="bg-green-600/20 p-2 rounded-lg">
                <FiTrendingUp className="text-green-400 text-lg" />
              </div>
            </div>
            <p className="text-2xl font-bold text-green-400">{summary.goodCount || 0}</p>
            <p className="text-slate-400 text-xs">In Stock</p>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <div className="flex items-start justify-between mb-2">
              <div className="bg-yellow-600/20 p-2 rounded-lg">
                <FiAlertTriangle className="text-yellow-400 text-lg" />
              </div>
            </div>
            <p className="text-2xl font-bold text-yellow-400">{summary.lowCount || 0}</p>
            <p className="text-slate-400 text-xs">Low Stock</p>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-xl p-4">
            <div className="flex items-start justify-between mb-2">
              <div className="bg-red-600/20 p-2 rounded-lg">
                <FiTrendingDown className="text-red-400 text-lg" />
              </div>
            </div>
            <p className="text-2xl font-bold text-red-400">{summary.outCount || 0}</p>
            <p className="text-slate-400 text-xs">Out of Stock</p>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search items or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <FiFilter className="text-slate-400" />
            {['all', 'good', 'low', 'out'].map(f => (
              <button
                key={f}
                onClick={() => setFilterStatus(f)}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  filterStatus === f
                    ? 'bg-orange-600 text-white'
                    : 'bg-slate-800 border border-slate-700 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {f === 'all' ? 'All' : f === 'good' ? 'In Stock' : f === 'low' ? 'Low' : 'Out'}
              </button>
            ))}
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          {categories.map(c => (
            <button
              key={c}
              onClick={() => setFilterCategory(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                filterCategory === c
                  ? 'bg-orange-600 text-white'
                  : 'bg-slate-800 border border-slate-700 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
          {fetchLoading ? (
            <div className="py-16 text-center text-slate-400">
              <FiLoader className="animate-spin text-3xl mx-auto mb-2" />
              <p>Loading inventory...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wide">
                    <th className="text-left px-4 py-3">Code</th>
                    <th className="text-left px-4 py-3">Item Name</th>
                    <th className="text-left px-4 py-3">Category</th>
                    <th className="text-center px-4 py-3 text-green-400">Stock In</th>
                    <th className="text-center px-4 py-3 text-red-400">Stock Out</th>
                    <th className="text-center px-4 py-3 text-orange-400">Returns</th>
                    <th className="text-center px-4 py-3 text-white">Current</th>
                    <th className="text-center px-4 py-3">Reorder</th>
                    <th className="text-center px-4 py-3">Status</th>
                    <th className="text-center px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={10} className="text-center py-12 text-slate-500">No items found</td></tr>
                  ) : filtered.map((item) => {
                    const st = statusConfig[item.status]
                    const stockPercent = item.reorderLevel > 0
                      ? Math.min((item.currentStock / (item.reorderLevel * 3)) * 100, 100)
                      : 100

                    return (
                      <tr key={item._id} className="border-t border-slate-700/50 hover:bg-slate-700/20 transition-colors">
                        <td className="px-4 py-3">
                          <span className="text-orange-400 font-mono text-xs font-medium">{item.code}</span>
                        </td>
                        <td className="px-4 py-3 text-white font-medium">{item.name}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${categoryColors[item.category] || categoryColors.Other}`}>
                            {item.category}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center text-green-400 font-semibold">{item.stockIn}</td>
                        <td className="px-4 py-3 text-center text-red-400 font-semibold">{item.stockOut}</td>
                        <td className="px-4 py-3 text-center text-orange-400 font-semibold">{item.returns}</td>
                        <td className="px-4 py-3 text-center">
                          <span className="text-white font-bold text-lg">{item.currentStock}</span>
                          <span className="text-slate-500 text-xs ml-1">{item.unit}</span>
                          <div className="w-20 h-1.5 bg-slate-700 rounded-full mt-1.5 mx-auto">
                            <div
                              className={`h-full rounded-full ${
                                item.status === 'good' ? 'bg-green-500' :
                                item.status === 'low' ? 'bg-yellow-500' : 'bg-red-500'
                              }`}
                              style={{ width: `${stockPercent}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center text-slate-300">{item.reorderLevel}</td>
                        <td className="px-4 py-3">
                          <span className={`flex items-center justify-center gap-1.5 border w-fit mx-auto px-2.5 py-1 rounded-full text-xs font-medium ${st.color}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${st.dot} animate-pulse`}></span>
                            {st.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleViewMovements(item)}
                            className="p-1.5 text-slate-400 hover:text-blue-400 hover:bg-blue-400/10 rounded-lg transition-all"
                            title="View Movements"
                          >
                            <FiEye size={14} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer */}
          <div className="px-4 py-3 border-t border-slate-700 flex items-center justify-between">
            <p className="text-slate-500 text-xs">
              Showing {filtered.length} of {inventory.length} items
            </p>
            {(summary.lowCount > 0 || summary.outCount > 0) && (
              <div className="flex items-center gap-1.5 text-yellow-400 text-xs">
                <FiAlertTriangle />
                <span>{summary.lowCount + summary.outCount} items need attention</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Movements Modal */}
      {selectedMaterial && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between p-5 border-b border-slate-700">
              <div className="flex items-center gap-3">
                <div className="bg-orange-600 p-2 rounded-lg">
                  <FiBox className="text-white text-xl" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-lg">{selectedMaterial.name}</h3>
                  <p className="text-orange-400 font-mono text-sm">{selectedMaterial.code}</p>
                </div>
              </div>
              <button onClick={() => { setSelectedMaterial(null); setMovementsData(null) }} className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-xl">
                ✕
              </button>
            </div>

            <div className="p-5">
              {movementsLoading ? (
                <div className="py-12 text-center text-slate-400">
                  <FiLoader className="animate-spin text-3xl mx-auto mb-2" />
                  <p>Loading movements...</p>
                </div>
              ) : movementsData?.movements?.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  <FiBox className="text-4xl mx-auto mb-2" />
                  <p>No movements recorded yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-slate-400 text-sm">All stock movements for this item:</p>
                  {movementsData?.movements?.map((mov, idx) => (
                    <div key={idx} className="bg-slate-900 border border-slate-700 rounded-lg p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className={`p-2 rounded-lg ${
                            mov.type === 'IN' ? 'bg-green-500/20' :
                            mov.type === 'OUT' ? 'bg-red-500/20' : 'bg-orange-500/20'
                          }`}>
                            {mov.type === 'IN' ? <FiArrowDown className="text-green-400" /> :
                             mov.type === 'OUT' ? <FiArrowUp className="text-red-400" /> :
                             <FiCornerDownLeft className="text-orange-400" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-white font-semibold">{mov.reference}</span>
                              <span className={`text-xs px-2 py-0.5 rounded-full ${
                                mov.type === 'IN' ? 'bg-green-500/20 text-green-400' :
                                mov.type === 'OUT' ? 'bg-red-500/20 text-red-400' :
                                'bg-orange-500/20 text-orange-400'
                              }`}>
                                {mov.source}
                              </span>
                              <span className={`text-xs px-2 py-0.5 rounded-full ${
                                mov.status === 'Approved' || mov.status === 'Completed' ? 'bg-green-500/20 text-green-400' :
                                mov.status === 'Pending' ? 'bg-yellow-500/20 text-yellow-400' :
                                'bg-red-500/20 text-red-400'
                              }`}>
                                {mov.status}
                              </span>
                            </div>
                            <p className="text-slate-400 text-sm mt-1">{mov.partyName}</p>
                            {mov.reason && <p className="text-orange-400 text-xs mt-1">Reason: {mov.reason}</p>}
                            <p className="text-slate-500 text-xs mt-1">
                              {new Date(mov.date).toLocaleDateString()} • by {mov.createdBy}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`text-2xl font-bold ${
                            mov.type === 'IN' ? 'text-green-400' : 'text-red-400'
                          }`}>
                            {mov.type === 'IN' ? '+' : '-'}{mov.quantity}
                          </p>
                          <p className="text-slate-500 text-xs">{movementsData?.material?.unit}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default InventoryMonitoringModal