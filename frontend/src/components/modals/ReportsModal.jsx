import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  FiBarChart2, FiDownload, FiTrendingUp, FiUsers,
  FiTruck, FiPackage, FiCalendar, FiLoader, FiFileText,
  FiShoppingCart, FiSend, FiDollarSign
} from 'react-icons/fi'
import { formatCurrency, formatCompact } from '../../utils/currency'
import { reportService } from '../../api/services'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LineChart, Line,
  PieChart, Pie, Cell, Legend
} from 'recharts'

const COLORS = ['#7c3aed', '#22c55e', '#f59e0b', '#ef4444', '#3b82f6']

function ReportsModal() {
  const [activeTab, setActiveTab] = useState('sales')
  const [salesData, setSalesData] = useState(null)
  const [purchaseData, setPurchaseData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [downloadLoading, setDownloadLoading] = useState(null)
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: '',
  })

  useEffect(() => {
    loadReports()
  }, [])

  const loadReports = async () => {
    try {
      setLoading(true)
      const params = {}
      if (dateRange.startDate) params.startDate = dateRange.startDate
      if (dateRange.endDate) params.endDate = dateRange.endDate

      const [salesRes, purchaseRes] = await Promise.all([
        reportService.getSalesReport(params),
        reportService.getPurchaseReport(params),
      ])

      setSalesData(salesRes)
      setPurchaseData(purchaseRes)
    } catch (error) {
      toast.error('Failed to load reports')
    } finally {
      setLoading(false)
    }
  }

  const handleDownloadInventory = async () => {
    setDownloadLoading('inventory')
    try {
      await reportService.downloadInventoryPDF()
      toast.success('Inventory report downloaded!')
    } catch (error) {
      toast.error('Failed to download report')
    } finally {
      setDownloadLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <FiLoader className="animate-spin text-4xl text-purple-400 mx-auto mb-2" />
          <p className="text-slate-400">Loading reports...</p>
        </div>
      </div>
    )
  }

  // Process daily sales for chart
  const dailySalesChart = salesData?.dailySales?.map(d => ({
    date: new Date(d._id).toLocaleDateString('en-LK', { month: 'short', day: 'numeric' }),
    sales: d.totalSales,
    count: d.count,
  })) || []

  // Process top customers
  const topCustomersChart = salesData?.topCustomers?.slice(0, 5).map(c => ({
    name: c.customerName?.length > 15 ? c.customerName.substring(0, 15) + '...' : c.customerName,
    value: c.totalSales,
  })) || []

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-purple-600 p-2 rounded-lg">
            <FiBarChart2 className="text-white text-xl" />
          </div>
          <div>
            <h2 className="text-white text-xl font-bold">Reports & Analytics</h2>
            <p className="text-slate-400 text-sm">Generate insights and download reports</p>
          </div>
        </div>
      </div>

      {/* Date Filter */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex items-center gap-4">
        <FiCalendar className="text-slate-400" />
        <input
          type="date"
          value={dateRange.startDate}
          onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
          className="bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm"
        />
        <span className="text-slate-400">to</span>
        <input
          type="date"
          value={dateRange.endDate}
          onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
          className="bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm"
        />
        <button
          onClick={loadReports}
          className="bg-purple-600 hover:bg-purple-500 text-white text-sm px-4 py-2 rounded-lg"
        >
          Apply Filter
        </button>
        <button
          onClick={() => { setDateRange({ startDate: '', endDate: '' }); setTimeout(loadReports, 100) }}
          className="text-slate-400 hover:text-white text-sm px-4 py-2"
        >
          Clear
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-700">
        <button
          onClick={() => setActiveTab('sales')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${
            activeTab === 'sales' ? 'border-purple-500 text-purple-400' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          📊 Sales Report
        </button>
        <button
          onClick={() => setActiveTab('purchases')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${
            activeTab === 'purchases' ? 'border-green-500 text-green-400' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          🛒 Purchase Report
        </button>
        <button
          onClick={() => setActiveTab('downloads')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px ${
            activeTab === 'downloads' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          📥 Quick Downloads
        </button>
      </div>

      {/* Sales Tab */}
      {activeTab === 'sales' && (
        <div className="space-y-6">
          {/* Sales Summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-purple-600/10 to-pink-600/10 border border-purple-500/30 rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <p className="text-slate-400 text-xs uppercase font-semibold">Total Sales</p>
                <FiDollarSign className="text-purple-400" />
              </div>
              <p className="text-purple-400 text-2xl font-bold">{formatCompact(salesData?.summary?.totalSales || 0)}</p>
              <p className="text-slate-500 text-xs mt-1">{salesData?.summary?.count || 0} invoices</p>
            </div>

            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <p className="text-slate-400 text-xs uppercase font-semibold mb-2">Total Received</p>
              <p className="text-green-400 text-2xl font-bold">{formatCompact(salesData?.summary?.totalPaid || 0)}</p>
              <p className="text-slate-500 text-xs mt-1">Amount collected</p>
            </div>

            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <p className="text-slate-400 text-xs uppercase font-semibold mb-2">Outstanding</p>
              <p className="text-red-400 text-2xl font-bold">{formatCompact(salesData?.summary?.totalPending || 0)}</p>
              <p className="text-slate-500 text-xs mt-1">Pending payment</p>
            </div>

            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <p className="text-slate-400 text-xs uppercase font-semibold mb-2">Collection Rate</p>
              <p className="text-blue-400 text-2xl font-bold">
                {salesData?.summary?.totalSales > 0
                  ? Math.round((salesData.summary.totalPaid / salesData.summary.totalSales) * 100)
                  : 0}%
              </p>
              <p className="text-slate-500 text-xs mt-1">Of total sales</p>
            </div>
          </div>

          {/* Daily Sales Chart */}
          {dailySalesChart.length > 0 && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <h3 className="text-white font-semibold mb-4">Daily Sales (Last 30 Days)</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={dailySalesChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="date" stroke="#94a3b8" style={{ fontSize: '12px' }} />
                  <YAxis stroke="#94a3b8" style={{ fontSize: '12px' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                    formatter={(value) => formatCurrency(value)}
                  />
                  <Line type="monotone" dataKey="sales" stroke="#7c3aed" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Top Customers */}
          {topCustomersChart.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                <h3 className="text-white font-semibold mb-4">Top Customers (Bar Chart)</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={topCustomersChart} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis type="number" stroke="#94a3b8" style={{ fontSize: '12px' }} />
                    <YAxis dataKey="name" type="category" stroke="#94a3b8" style={{ fontSize: '11px' }} width={100} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                      formatter={(value) => formatCurrency(value)}
                    />
                    <Bar dataKey="value" fill="#7c3aed" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                <h3 className="text-white font-semibold mb-4">Customer Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={topCustomersChart}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={100}
                      dataKey="value"
                    >
                      {topCustomersChart.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => formatCurrency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Top Customers Table */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-700">
              <h3 className="text-white font-semibold">Top 10 Customers</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase">
                    <th className="text-left px-4 py-3">#</th>
                    <th className="text-left px-4 py-3">Customer</th>
                    <th className="text-center px-4 py-3">Orders</th>
                    <th className="text-right px-4 py-3">Total Sales</th>
                  </tr>
                </thead>
                <tbody>
                  {salesData?.topCustomers?.map((c, idx) => (
                    <tr key={c._id} className="border-t border-slate-700/50 hover:bg-slate-700/20">
                      <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-3 text-white font-medium">{c.customerName}</td>
                      <td className="px-4 py-3 text-center text-slate-300">{c.count}</td>
                      <td className="px-4 py-3 text-right text-purple-400 font-semibold">{formatCurrency(c.totalSales)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Purchases Tab */}
      {activeTab === 'purchases' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {purchaseData?.purchaseData?.map((p, idx) => (
              <div key={p._id} className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                <p className="text-slate-400 text-xs uppercase font-semibold mb-2">{p._id || 'Total'}</p>
                <p className="text-green-400 text-2xl font-bold">{formatCompact(p.total)}</p>
                <p className="text-slate-500 text-xs mt-1">{p.count} GRNs</p>
              </div>
            ))}
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-700">
              <h3 className="text-white font-semibold">Top 10 Suppliers</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase">
                    <th className="text-left px-4 py-3">#</th>
                    <th className="text-left px-4 py-3">Supplier</th>
                    <th className="text-center px-4 py-3">GRNs</th>
                    <th className="text-right px-4 py-3">Total Purchases</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseData?.topSuppliers?.map((s, idx) => (
                    <tr key={s._id} className="border-t border-slate-700/50 hover:bg-slate-700/20">
                      <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-3 text-white font-medium">{s.supplierName}</td>
                      <td className="px-4 py-3 text-center text-slate-300">{s.count}</td>
                      <td className="px-4 py-3 text-right text-green-400 font-semibold">{formatCurrency(s.totalPurchases)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Downloads Tab */}
      {activeTab === 'downloads' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            onClick={handleDownloadInventory}
            className="bg-slate-800 border border-slate-700 hover:border-orange-500/50 rounded-xl p-6 cursor-pointer transition-all"
          >
            <div className="bg-orange-600 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <FiPackage className="text-white text-xl" />
            </div>
            <h3 className="text-white font-semibold mb-1">Inventory Report</h3>
            <p className="text-slate-400 text-sm mb-4">Complete stock status with all materials</p>
            <button
              disabled={downloadLoading === 'inventory'}
              className="w-full flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-500 disabled:bg-orange-800 text-white py-2 rounded-lg text-sm font-medium"
            >
              {downloadLoading === 'inventory' ? (
                <><FiLoader className="animate-spin" /> Generating...</>
              ) : (
                <><FiDownload /> Download PDF</>
              )}
            </button>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="bg-green-600 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <FiShoppingCart className="text-white text-xl" />
            </div>
            <h3 className="text-white font-semibold mb-1">GRN Report</h3>
            <p className="text-slate-400 text-sm mb-4">Individual GRN PDFs available from GRN list</p>
            <p className="text-slate-500 text-xs">Go to Transactions → GRN → Click any GRN</p>
          </div>

          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6">
            <div className="bg-purple-600 w-12 h-12 rounded-lg flex items-center justify-center mb-4">
              <FiSend className="text-white text-xl" />
            </div>
            <h3 className="text-white font-semibold mb-1">Invoice PDFs</h3>
            <p className="text-slate-400 text-sm mb-4">Customer invoices for issuings</p>
            <p className="text-slate-500 text-xs">Go to Transactions → Issuing → Click invoice</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default ReportsModal