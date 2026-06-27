import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  FiArrowLeft, FiMessageSquare, FiUser, FiCalendar,
  FiTruck, FiCornerDownLeft, FiAlertTriangle,
  FiPrinter, FiDownload, FiLoader, FiPackage, FiFileText
} from 'react-icons/fi'
import { useAuth } from '../../context/AuthContext'
import { formatCurrency } from '../../utils/currency'
import { returnService } from '../../api/services'

function GoodsReturnDetailView({ returnId, onBack }) {
  const { currentUser } = useAuth()
  const [returnDoc, setReturnDoc] = useState(null)
  const [fetchLoading, setFetchLoading] = useState(true)

  useEffect(() => {
    if (returnId) {
      fetchReturn()
    }
  }, [returnId])

  const fetchReturn = async () => {
    try {
      setFetchLoading(true)
      const data = await returnService.getById(returnId)
      setReturnDoc(data)
    } catch (error) {
      toast.error('Failed to load return details')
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
          <FiLoader className="animate-spin text-4xl text-red-400 mx-auto mb-2" />
          <p className="text-slate-400">Loading return details...</p>
        </div>
      </div>
    )
  }

  if (!returnDoc) {
    return (
      <div className="p-6 text-center">
        <p className="text-slate-400">Return not found</p>
        <button onClick={onBack} className="mt-4 text-blue-400 hover:text-blue-300">
          ← Back to Returns List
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
            <div className="bg-red-600 p-2 rounded-lg">
              <FiCornerDownLeft className="text-white text-xl" />
            </div>
            <div>
              <h2 className="text-white text-xl font-bold flex items-center gap-2">
                {returnDoc.returnNumber}
                <span className={`text-xs font-medium px-2 py-1 rounded-full border ${statusColors[returnDoc.status] || statusColors.Pending}`}>
                  {returnDoc.status}
                </span>
              </h2>
              <p className="text-slate-400 text-sm">Goods Return Detail</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-300 px-4 py-2 rounded-xl text-sm transition-all">
            <FiPrinter size={14} /> Print
          </button>
          <button className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-slate-300 px-4 py-2 rounded-xl text-sm transition-all">
            <FiDownload size={14} /> Export PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Return Information */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide flex items-center gap-2">
              <FiFileText /> Return Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-slate-400 text-xs">Return Number</p>
                <p className="text-white font-semibold mt-1 font-mono">{returnDoc.returnNumber}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Return Date</p>
                <p className="text-white font-semibold mt-1 flex items-center gap-1.5">
                  <FiCalendar className="text-slate-500" size={14} />
                  {new Date(returnDoc.returnDate).toLocaleDateString()}
                </p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">GRN Reference</p>
                <p className="text-blue-400 font-semibold mt-1 font-mono">{returnDoc.grnNumber}</p>
              </div>
              <div>
                <p className="text-slate-400 text-xs">Returned By</p>
                <p className="text-white font-semibold mt-1 flex items-center gap-1.5">
                  <FiUser className="text-slate-500" size={14} />
                  {returnDoc.returnedBy}
                </p>
              </div>
              <div className="md:col-span-2">
                <p className="text-slate-400 text-xs">Return Reason</p>
                <p className="text-red-400 font-semibold mt-1 flex items-center gap-1.5">
                  <FiAlertTriangle size={14} />
                  {returnDoc.returnReason}
                </p>
              </div>
              {returnDoc.createdBy && (
                <div>
                  <p className="text-slate-400 text-xs">Created By</p>
                  <p className="text-white font-semibold mt-1">
                    {returnDoc.createdBy?.name || 'Unknown'}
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
                <p className="text-white font-semibold mt-1">{returnDoc.supplierName}</p>
              </div>
              {returnDoc.supplier?.contact && (
                <div>
                  <p className="text-slate-400 text-xs">Contact Person</p>
                  <p className="text-white font-semibold mt-1">{returnDoc.supplier.contact}</p>
                </div>
              )}
              {returnDoc.supplier?.phone && (
                <div>
                  <p className="text-slate-400 text-xs">Phone</p>
                  <p className="text-white font-semibold mt-1">{returnDoc.supplier.phone}</p>
                </div>
              )}
              {returnDoc.supplier?.email && (
                <div>
                  <p className="text-slate-400 text-xs">Email</p>
                  <p className="text-white font-semibold mt-1">{returnDoc.supplier.email}</p>
                </div>
              )}
              {returnDoc.supplier?.address && (
                <div className="md:col-span-2">
                  <p className="text-slate-400 text-xs">Address</p>
                  <p className="text-white font-semibold mt-1">{returnDoc.supplier.address}</p>
                </div>
              )}
            </div>
          </div>

          {/* Items Being Returned */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-slate-300 font-semibold text-sm uppercase tracking-wide flex items-center gap-2">
                <FiPackage /> Items Being Returned
              </h3>
              <span className="bg-slate-700 text-slate-300 text-xs px-2.5 py-1 rounded-full">
                {returnDoc.items?.length || 0} items
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wide">
                    <th className="text-left px-4 py-3">#</th>
                    <th className="text-left px-4 py-3">Code</th>
                    <th className="text-left px-4 py-3">Item</th>
                    <th className="text-center px-4 py-3">Received</th>
                    <th className="text-center px-4 py-3">Return Qty</th>
                    <th className="text-right px-4 py-3">Unit Price (LKR)</th>
                    <th className="text-right px-4 py-3">Total (LKR)</th>
                    <th className="text-left px-4 py-3">Reason</th>
                  </tr>
                </thead>
                <tbody>
                  {returnDoc.items?.map((item, idx) => (
                    <tr key={item._id || idx} className="border-t border-slate-700/50 hover:bg-slate-700/20">
                      <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <span className="text-orange-400 font-mono text-xs">{item.materialCode}</span>
                      </td>
                      <td className="px-4 py-3 text-white font-medium">{item.materialName}</td>
                      <td className="px-4 py-3 text-center text-slate-300">
                        {item.receivedQty} {item.unit}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full text-xs font-semibold">
                          {item.returnQty} {item.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-300">{formatCurrency(item.unitPrice)}</td>
                      <td className="px-4 py-3 text-right text-red-400 font-semibold">{formatCurrency(item.total)}</td>
                      <td className="px-4 py-3 text-xs text-slate-400 italic max-w-32 truncate">
                        {item.itemReason || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-red-600/10 border-t border-red-500/30">
                    <td colSpan={6} className="px-4 py-3 text-right text-red-400 font-semibold uppercase text-xs">
                      Total Return Value
                    </td>
                    <td className="px-4 py-3 text-right text-red-400 font-bold text-lg">
                      {formatCurrency(returnDoc.total)}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Remarks */}
          {returnDoc.remarks && (
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <h3 className="text-slate-300 font-semibold mb-3 text-sm uppercase tracking-wide flex items-center gap-2">
                <FiMessageSquare /> Remarks
              </h3>
              <p className="text-slate-300 text-sm bg-slate-900/50 rounded-lg p-4 italic">
                "{returnDoc.remarks}"
              </p>
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Total Value Card */}
          <div className="bg-gradient-to-br from-red-600/10 to-orange-600/10 border border-red-500/30 rounded-xl p-5">
            <p className="text-slate-400 text-xs uppercase tracking-wide font-semibold">Return Value</p>
            <p className="text-red-400 text-3xl font-bold mt-2 break-all">{formatCurrency(returnDoc.total)}</p>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div className="bg-slate-800/50 rounded-lg p-3">
                <p className="text-slate-400 text-xs">Items</p>
                <p className="text-white font-bold text-lg">{returnDoc.items?.length || 0}</p>
              </div>
              <div className="bg-slate-800/50 rounded-lg p-3">
                <p className="text-slate-400 text-xs">Total Qty</p>
                <p className="text-white font-bold text-lg">
                  {returnDoc.items?.reduce((s, i) => s + (i.returnQty || 0), 0) || 0}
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
                <span className={`inline-flex items-center gap-1.5 border px-3 py-1.5 rounded-full text-sm font-medium ${statusColors[returnDoc.status] || statusColors.Pending}`}>
                  <span className="w-2 h-2 rounded-full bg-current"></span>
                  {returnDoc.status}
                </span>
              </div>
              <div className="pt-3 border-t border-slate-700">
                <p className="text-slate-400 text-xs">Created</p>
                <p className="text-white text-sm mt-1">
                  {new Date(returnDoc.createdAt).toLocaleString()}
                </p>
              </div>
              {returnDoc.updatedAt && returnDoc.updatedAt !== returnDoc.createdAt && (
                <div>
                  <p className="text-slate-400 text-xs">Last Updated</p>
                  <p className="text-white text-sm mt-1">
                    {new Date(returnDoc.updatedAt).toLocaleString()}
                  </p>
                </div>
              )}
              {returnDoc.approvedAt && (
                <div>
                  <p className="text-slate-400 text-xs">Approved At</p>
                  <p className="text-green-400 text-sm mt-1">
                    {new Date(returnDoc.approvedAt).toLocaleString()}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* GRN Reference Card */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">GRN Reference</h3>
            <div className="space-y-2">
              <div>
                <p className="text-slate-400 text-xs">GRN Number</p>
                <p className="text-blue-400 font-bold font-mono mt-1">{returnDoc.grnNumber}</p>
              </div>
              {returnDoc.grn && (
                <>
                  <div className="pt-2 border-t border-slate-700">
                    <p className="text-slate-400 text-xs">GRN Date</p>
                    <p className="text-white text-sm mt-1">
                      {new Date(returnDoc.grn.receivedDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-xs">GRN Total</p>
                    <p className="text-green-400 font-semibold text-sm mt-1">
                      {formatCurrency(returnDoc.grn.total)}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Quick Info */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">Quick Info</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Currency:</span>
                <span className="text-white font-semibold">{returnDoc.currency || 'LKR'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Items Count:</span>
                <span className="text-white font-semibold">{returnDoc.items?.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Subtotal:</span>
                <span className="text-white font-semibold">{formatCurrency(returnDoc.subtotal)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-700">
                <span className="text-slate-300 font-semibold">Total:</span>
                <span className="text-red-400 font-bold">{formatCurrency(returnDoc.total)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default GoodsReturnDetailView