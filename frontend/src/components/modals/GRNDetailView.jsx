import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  FiArrowLeft, FiCheckCircle, FiXCircle, FiMessageSquare,
  FiUser, FiCalendar, FiTruck, FiPackage, FiClock,
  FiCheck, FiX, FiFileText, FiPrinter, FiDownload, FiLoader
} from 'react-icons/fi'
import { useAuth } from '../../context/AuthContext'
import { formatCurrency } from '../../utils/currency'
import { grnService } from '../../api/services'
import { reportService } from '../../api/services'

function GRNDetailView({ grnId, onBack }) {
  const { currentUser } = useAuth()
  const [grn, setGrn] = useState(null)
  const [fetchLoading, setFetchLoading] = useState(true)

  useEffect(() => {
    if (grnId) {
      fetchGRN()
    }
  }, [grnId])

  const fetchGRN = async () => {
    try {
      setFetchLoading(true)
      const data = await grnService.getById(grnId)
      setGrn(data)
    } catch (error) {
      toast.error('Failed to load GRN details')
      console.error(error)
    } finally {
      setFetchLoading(false)
    }
  }

  // ─── Loading State ───────────────────────────────────────────────────
  if (fetchLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <FiLoader className="animate-spin text-4xl text-green-400 mx-auto mb-2" />
          <p className="text-slate-400">Loading GRN details...</p>
        </div>
      </div>
    )
  }

  if (!grn) {
    return (
      <div className="p-6 text-center">
        <p className="text-slate-400">GRN not found</p>
        <button onClick={onBack} className="mt-4 text-blue-400 hover:text-blue-300">
          ← Back to GRN List
        </button>
      </div>
    )
  }

  const statusColors = {
    Approved: 'bg-green-500/20 text-green-400 border-green-500/30',
    Pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    Rejected: 'bg-red-500/20 text-red-400 border-red-500/30',
    Completed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all"
          >
            <FiArrowLeft className="text-xl" />
          </button>
          <div className="flex items-center gap-3">
            <div className="bg-green-600 p-2 rounded-lg">
              <FiPackage className="text-white text-xl" />
            </div>
            <div>
              <h2 className="text-white text-xl font-bold flex items-center gap-2">
                {grn.grnNumber}
                <span className={`text-xs font-medium px-2 py-1 rounded-full border ${statusColors[grn.status] || statusColors.Pending}`}>
                  {grn.status}
                </span>
              </h2>
              <p className="text-slate-400 text-sm">Goods Received Note Detail</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
  onClick={async () => {
    try {
      await reportService.downloadGRNPDF(grn._id)
      toast.success('PDF downloaded!')
    } catch (error) {
      toast.error('Download failed')
    }
  }}
  className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-300 px-4 py-2 rounded-xl text-sm"
>
  <FiPrinter size={14} /> Download PDF
</button>
          <button className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-300 px-4 py-2 rounded-xl text-sm transition-all">
            <FiDownload size={14} /> Export PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Main Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* GRN Information */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide flex items-center gap-2">
              <FiFileText /> GRN Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-slate-400 text-xs">GRN Number</p>
                <p className="text-white font-semibold mt-1 font-mono">{grn.grnNumber}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Received Date</p>
                <p className="text-white font-semibold mt-1 flex items-center gap-1.5">
                  <FiCalendar className="text-slate-500" size={14} />
                  {new Date(grn.receivedDate).toLocaleDateString()}
                </p>
              </div>
              {grn.invoiceNumber && (
                <div>
                  <p className="text-slate-400 text-xs">Invoice Number</p>
                  <p className="text-blue-400 font-semibold mt-1">{grn.invoiceNumber}</p>
                </div>
              )}
              {grn.poReference && (
                <div>
                  <p className="text-slate-400 text-xs">PO Reference</p>
                  <p className="text-blue-400 font-semibold mt-1">{grn.poReference}</p>
                </div>
              )}
              <div>
                <p className="text-slate-400 text-xs">Received By</p>
                <p className="text-white font-semibold mt-1 flex items-center gap-1.5">
                  <FiUser className="text-slate-500" size={14} />
                  {grn.receivedBy}
                </p>
              </div>
              {grn.createdBy && (
                <div>
                  <p className="text-slate-400 text-xs">Created By</p>
                  <p className="text-white font-semibold mt-1">
                    {grn.createdBy?.name || 'Unknown'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Supplier Information */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide flex items-center gap-2">
              <FiTruck /> Supplier Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-slate-400 text-xs">Supplier Name</p>
                <p className="text-white font-semibold mt-1">{grn.supplierName}</p>
              </div>
              {grn.supplier?.contact && (
                <div>
                  <p className="text-slate-400 text-xs">Contact Person</p>
                  <p className="text-white font-semibold mt-1">{grn.supplier.contact}</p>
                </div>
              )}
              {grn.supplier?.phone && (
                <div>
                  <p className="text-slate-400 text-xs">Phone</p>
                  <p className="text-white font-semibold mt-1">{grn.supplier.phone}</p>
                </div>
              )}
              {grn.supplier?.email && (
                <div>
                  <p className="text-slate-400 text-xs">Email</p>
                  <p className="text-white font-semibold mt-1">{grn.supplier.email}</p>
                </div>
              )}
              {grn.supplier?.address && (
                <div className="md:col-span-2">
                  <p className="text-slate-400 text-xs">Address</p>
                  <p className="text-white font-semibold mt-1">{grn.supplier.address}</p>
                </div>
              )}
            </div>
          </div>

          {/* Items Table */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-slate-300 font-semibold text-sm uppercase tracking-wide flex items-center gap-2">
                <FiPackage /> Items Received
              </h3>
              <span className="bg-slate-700 text-slate-300 text-xs px-2.5 py-1 rounded-full">
                {grn.items?.length || 0} items
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wide">
                    <th className="text-left px-4 py-3">#</th>
                    <th className="text-left px-4 py-3">Code</th>
                    <th className="text-left px-4 py-3">Item Name</th>
                    <th className="text-center px-4 py-3">Quantity</th>
                    <th className="text-center px-4 py-3">Unit</th>
                    <th className="text-right px-4 py-3">Unit Price (LKR)</th>
                    <th className="text-right px-4 py-3">Total (LKR)</th>
                  </tr>
                </thead>
                <tbody>
                  {grn.items?.map((item, idx) => (
                    <tr key={item._id || idx} className="border-t border-slate-700/50 hover:bg-slate-700/20">
                      <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <span className="text-orange-400 font-mono text-xs">{item.materialCode}</span>
                      </td>
                      <td className="px-4 py-3 text-white font-medium">{item.materialName}</td>
                      <td className="px-4 py-3 text-center text-white">{item.quantity}</td>
                      <td className="px-4 py-3 text-center text-slate-300">{item.unit}</td>
                      <td className="px-4 py-3 text-right text-slate-300">{formatCurrency(item.unitPrice)}</td>
                      <td className="px-4 py-3 text-right text-green-400 font-semibold">{formatCurrency(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-900/50 border-t-2 border-slate-700">
                    <td colSpan={6} className="px-4 py-3 text-right text-slate-400 text-xs">Subtotal</td>
                    <td className="px-4 py-3 text-right text-white font-semibold">{formatCurrency(grn.subtotal)}</td>
                  </tr>
                  {grn.tax > 0 && (
                    <tr className="bg-slate-900/50">
                      <td colSpan={6} className="px-4 py-3 text-right text-slate-400 text-xs">Tax</td>
                      <td className="px-4 py-3 text-right text-white">{formatCurrency(grn.tax)}</td>
                    </tr>
                  )}
                  <tr className="bg-green-600/10 border-t border-green-500/30">
                    <td colSpan={6} className="px-4 py-3 text-right text-green-400 font-semibold uppercase text-xs">Grand Total</td>
                    <td className="px-4 py-3 text-right text-green-400 font-bold text-lg">{formatCurrency(grn.total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Remarks */}
          {grn.remarks && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <h3 className="text-slate-300 font-semibold mb-3 text-sm uppercase tracking-wide flex items-center gap-2">
                <FiMessageSquare /> Remarks
              </h3>
              <p className="text-slate-300 text-sm bg-slate-900/50 rounded-lg p-4 italic">"{grn.remarks}"</p>
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Total Amount Card */}
          <div className="bg-gradient-to-br from-green-600/10 to-emerald-600/10 border border-green-500/30 rounded-xl p-5">
            <p className="text-slate-400 text-xs uppercase tracking-wide font-semibold">Total Amount</p>
            <p className="text-green-400 text-3xl font-bold mt-2 break-all">{formatCurrency(grn.total)}</p>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="bg-slate-800/50 rounded-lg p-3">
                <p className="text-slate-400 text-xs">Items</p>
                <p className="text-white font-bold text-lg">{grn.items?.length || 0}</p>
              </div>
              <div className="bg-slate-800/50 rounded-lg p-3">
                <p className="text-slate-400 text-xs">Total Qty</p>
                <p className="text-white font-bold text-lg">
                  {grn.items?.reduce((s, i) => s + (i.quantity || 0), 0) || 0}
                </p>
              </div>
            </div>
          </div>

          {/* Status Card */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">Status</h3>
            <div className="space-y-3">
              <div>
                <p className="text-slate-400 text-xs mb-1">Current Status</p>
                <span className={`inline-flex items-center gap-1.5 border px-3 py-1.5 rounded-full text-sm font-medium ${statusColors[grn.status] || statusColors.Pending}`}>
                  <span className="w-2 h-2 rounded-full bg-current"></span>
                  {grn.status}
                </span>
              </div>
              <div className="pt-3 border-t border-slate-700">
                <p className="text-slate-400 text-xs">Created</p>
                <p className="text-white text-sm mt-1">
                  {new Date(grn.createdAt).toLocaleString()}
                </p>
              </div>
              {grn.updatedAt && grn.updatedAt !== grn.createdAt && (
                <div>
                  <p className="text-slate-400 text-xs">Last Updated</p>
                  <p className="text-white text-sm mt-1">
                    {new Date(grn.updatedAt).toLocaleString()}
                  </p>
                </div>
              )}
              {grn.approvedAt && (
                <div>
                  <p className="text-slate-400 text-xs">Approved At</p>
                  <p className="text-green-400 text-sm mt-1">
                    {new Date(grn.approvedAt).toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Quick Info */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">Quick Info</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Currency:</span>
                <span className="text-white font-semibold">{grn.currency || 'LKR'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Items Count:</span>
                <span className="text-white font-semibold">{grn.items?.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Subtotal:</span>
                <span className="text-white font-semibold">{formatCurrency(grn.subtotal)}</span>
              </div>
              {grn.tax > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Tax:</span>
                  <span className="text-white font-semibold">{formatCurrency(grn.tax)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-700">
                <span className="text-slate-300 font-semibold">Total:</span>
                <span className="text-green-400 font-bold">{formatCurrency(grn.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default GRNDetailView