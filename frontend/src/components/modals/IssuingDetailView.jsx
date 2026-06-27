import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  FiArrowLeft, FiMessageSquare, FiUser, FiCalendar, FiSend,
  FiPrinter, FiDownload, FiLoader, FiPackage, FiFileText,
  FiUsers, FiBriefcase, FiDollarSign, FiPlus, FiFile, FiCheck,
  FiCreditCard, FiClock
} from 'react-icons/fi'
import { useAuth } from '../../context/AuthContext'
import { formatCurrency } from '../../utils/currency'
import { issuingService, reportService } from '../../api/services'
import AddPaymentModal from './AddPaymentModal'

function IssuingDetailView({ issuingId, onBack }) {
  const { currentUser } = useAuth()
  const [issuing, setIssuing] = useState(null)
  const [fetchLoading, setFetchLoading] = useState(true)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [downloadLoading, setDownloadLoading] = useState(false)

  useEffect(() => {
    if (issuingId) fetchIssuing()
  }, [issuingId])

  const fetchIssuing = async () => {
    try {
      setFetchLoading(true)
      const data = await issuingService.getById(issuingId)
      setIssuing(data)
    } catch (error) {
      toast.error('Failed to load issuing details')
      console.error(error)
    } finally {
      setFetchLoading(false)
    }
  }

  const handlePaymentAdded = () => {
    setShowPaymentModal(false)
    fetchIssuing()
    toast.success('Payment added successfully!')
  }

  // ✅ Download PDF Handler
  const handleDownloadPDF = async () => {
    setDownloadLoading(true)
    try {
      await reportService.downloadIssuingPDF(issuing._id)
      toast.success('Invoice downloaded successfully!')
    } catch (error) {
      console.error('Download error:', error)
      toast.error(error.message || 'Failed to download invoice')
    } finally {
      setDownloadLoading(false)
    }
  }

  if (fetchLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <FiLoader className="animate-spin text-4xl text-purple-400 mx-auto mb-2" />
          <p className="text-slate-400">Loading issuing details...</p>
        </div>
      </div>
    )
  }

  if (!issuing) {
    return (
      <div className="p-6 text-center">
        <p className="text-slate-400">Issuing not found</p>
        <button onClick={onBack} className="mt-4 text-blue-400 hover:text-blue-300">← Back to List</button>
      </div>
    )
  }

  const statusColors = {
    Approved: 'bg-green-500/20 text-green-400 border-green-500/30',
    Pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    Rejected: 'bg-red-500/20 text-red-400 border-red-500/30',
    Completed: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  }

  const paymentStatusColors = {
    Paid: 'bg-green-500/20 text-green-400 border-green-500/30',
    Partial: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    Pending: 'bg-red-500/20 text-red-400 border-red-500/30',
  }

  const isCustomerIssuing = issuing.issueType === 'Customer'
  const totalOutstanding = (issuing.amountReceivable || 0) + (issuing.amountPending || 0) + (issuing.balanceAmount || 0)

  return (
    <>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all">
              <FiArrowLeft className="text-xl" />
            </button>
            <div className="flex items-center gap-3">
              <div className="bg-purple-600 p-2 rounded-lg">
                <FiSend className="text-white text-xl" />
              </div>
              <div>
                <h2 className="text-white text-xl font-bold flex items-center gap-2 flex-wrap">
                  {issuing.issueNumber}
                  <span className={`text-xs font-medium px-2 py-1 rounded-full border ${statusColors[issuing.status] || statusColors.Pending}`}>
                    {issuing.status}
                  </span>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                    isCustomerIssuing ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'
                  }`}>
                    {issuing.issueType}
                  </span>
                </h2>
                <p className="text-slate-400 text-sm">
                  {isCustomerIssuing ? 'Customer Sale' : 'Internal Issuing'}
                </p>
              </div>
            </div>
          </div>

          {/* ✅ Action Buttons - Cleaned up */}
          <div className="flex items-center gap-2">
            {/* Add Payment Button - Customer only */}
            {isCustomerIssuing && issuing.paymentStatus !== 'Paid' && totalOutstanding > 0 && (
              <button
                onClick={() => setShowPaymentModal(true)}
                className="flex items-center gap-2 bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-xl text-sm font-medium shadow-lg shadow-green-600/20"
              >
                <FiPlus /> Add Payment
              </button>
            )}

            {/* ✅ Download PDF Button - SINGLE button now */}
            <button
              onClick={handleDownloadPDF}
              disabled={downloadLoading}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white px-4 py-2 rounded-xl text-sm font-medium shadow-lg shadow-blue-600/20"
            >
              {downloadLoading ? (
                <><FiLoader className="animate-spin" size={14} /> Generating...</>
              ) : (
                <><FiDownload size={14} /> Download {isCustomerIssuing ? 'Invoice' : 'PDF'}</>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Issue Information */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide flex items-center gap-2">
                <FiFileText /> Issue Information
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-slate-400 text-xs">Issue Number</p>
                  <p className="text-white font-semibold mt-1 font-mono">{issuing.issueNumber}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-xs">Issue Date</p>
                  <p className="text-white font-semibold mt-1 flex items-center gap-1.5">
                    <FiCalendar className="text-slate-500" size={14} />
                    {new Date(issuing.issueDate).toLocaleDateString()}
                  </p>
                </div>

                {isCustomerIssuing ? (
                  <>
                    <div>
                      <p className="text-slate-400 text-xs">Customer</p>
                      <p className="text-white font-semibold mt-1">{issuing.customerName}</p>
                    </div>
                    {issuing.invoiceNumber && (
                      <div>
                        <p className="text-slate-400 text-xs">Invoice Number</p>
                        <p className="text-blue-400 font-semibold mt-1 font-mono">{issuing.invoiceNumber}</p>
                      </div>
                    )}
                    {issuing.dueDate && (
                      <div>
                        <p className="text-slate-400 text-xs">Due Date</p>
                        <p className="text-orange-400 font-semibold mt-1 flex items-center gap-1.5">
                          <FiCalendar size={14} />
                          {new Date(issuing.dueDate).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div>
                      <p className="text-slate-400 text-xs">Issued To</p>
                      <p className="text-white font-semibold mt-1 flex items-center gap-1.5">
                        <FiUser className="text-slate-500" size={14} />{issuing.issuedTo}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 text-xs">Department</p>
                      <p className="text-white font-semibold mt-1">
                        <span className="bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full text-xs">{issuing.department}</span>
                      </p>
                    </div>
                  </>
                )}

                {issuing.purpose && (
                  <div className="md:col-span-2">
                    <p className="text-slate-400 text-xs">Purpose</p>
                    <p className="text-white font-semibold mt-1">{issuing.purpose}</p>
                  </div>
                )}
                {issuing.authorizedBy && (
                  <div>
                    <p className="text-slate-400 text-xs">Authorized By</p>
                    <p className="text-white font-semibold mt-1">{issuing.authorizedBy}</p>
                  </div>
                )}
                {issuing.createdBy && (
                  <div>
                    <p className="text-slate-400 text-xs">Created By</p>
                    <p className="text-white font-semibold mt-1">
                      {issuing.createdBy?.name || 'Unknown'}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Items */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between">
                <h3 className="text-slate-300 font-semibold text-sm uppercase tracking-wide flex items-center gap-2">
                  <FiPackage /> Items Issued
                </h3>
                <span className="bg-slate-700 text-slate-300 text-xs px-2.5 py-1 rounded-full">
                  {issuing.items?.length || 0} items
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
                      <th className="text-right px-4 py-3">Unit Price</th>
                      <th className="text-right px-4 py-3">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issuing.items?.map((item, idx) => (
                      <tr key={item._id || idx} className="border-t border-slate-700/50">
                        <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                        <td className="px-4 py-3"><span className="text-orange-400 font-mono text-xs">{item.materialCode}</span></td>
                        <td className="px-4 py-3 text-white font-medium">{item.materialName}</td>
                        <td className="px-4 py-3 text-center text-white">{item.quantity}</td>
                        <td className="px-4 py-3 text-center text-slate-300">{item.unit}</td>
                        <td className="px-4 py-3 text-right text-slate-300">{formatCurrency(item.unitPrice)}</td>
                        <td className="px-4 py-3 text-right text-purple-400 font-semibold">{formatCurrency(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-900/50">
                      <td colSpan={6} className="px-4 py-3 text-right text-slate-400 text-xs">Subtotal</td>
                      <td className="px-4 py-3 text-right text-white font-semibold">{formatCurrency(issuing.subtotal)}</td>
                    </tr>
                    {issuing.tax > 0 && (
                      <tr className="bg-slate-900/50">
                        <td colSpan={6} className="px-4 py-3 text-right text-slate-400 text-xs">Tax</td>
                        <td className="px-4 py-3 text-right text-white">{formatCurrency(issuing.tax)}</td>
                      </tr>
                    )}
                    {issuing.discount > 0 && (
                      <tr className="bg-slate-900/50">
                        <td colSpan={6} className="px-4 py-3 text-right text-slate-400 text-xs">Discount</td>
                        <td className="px-4 py-3 text-right text-red-400">-{formatCurrency(issuing.discount)}</td>
                      </tr>
                    )}
                    <tr className="bg-purple-600/10 border-t border-purple-500/30">
                      <td colSpan={6} className="px-4 py-3 text-right text-purple-400 font-semibold uppercase text-xs">Grand Total</td>
                      <td className="px-4 py-3 text-right text-purple-400 font-bold text-lg">{formatCurrency(issuing.total)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* Initial Payments (for Customer Issuing) */}
            {isCustomerIssuing && issuing.initialPayments?.length > 0 && (
              <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between">
                  <h3 className="text-slate-300 font-semibold text-sm uppercase tracking-wide flex items-center gap-2">
                    <FiCreditCard /> Initial Payments
                  </h3>
                  <span className="bg-slate-700 text-slate-300 text-xs px-2.5 py-1 rounded-full">
                    {issuing.initialPayments.length} payments
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wide">
                        <th className="text-left px-4 py-3">Method</th>
                        <th className="text-right px-4 py-3">Amount</th>
                        <th className="text-left px-4 py-3">Details</th>
                        <th className="text-center px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {issuing.initialPayments.map((pay, idx) => (
                        <tr key={pay._id || idx} className="border-t border-slate-700/50">
                          <td className="px-4 py-3">
                            <span className="text-white font-medium">{pay.paymentMethod}</span>
                          </td>
                          <td className="px-4 py-3 text-right text-green-400 font-semibold">
                            {formatCurrency(pay.amount)}
                          </td>
                          <td className="px-4 py-3 text-slate-300 text-xs">
                            {pay.chequeNumber && <div>Cheque: {pay.chequeNumber}</div>}
                            {pay.bankName && <div>Bank: {pay.bankName}</div>}
                            {pay.chequeDate && <div>Date: {new Date(pay.chequeDate).toLocaleDateString()}</div>}
                            {pay.referenceNumber && <div>Ref: {pay.referenceNumber}</div>}
                            {!pay.chequeNumber && !pay.referenceNumber && '-'}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${
                              pay.status === 'Cleared' ? 'bg-green-500/20 text-green-400' :
                              pay.status === 'Pending' ? 'bg-yellow-500/20 text-yellow-400' :
                              'bg-red-500/20 text-red-400'
                            }`}>
                              {pay.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Receivable Payments */}
            {isCustomerIssuing && issuing.receivablePayments?.length > 0 && (
              <div className="bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-700 flex items-center justify-between">
                  <h3 className="text-slate-300 font-semibold text-sm uppercase tracking-wide flex items-center gap-2">
                    <FiDollarSign /> Payment History
                  </h3>
                  <span className="bg-slate-700 text-slate-300 text-xs px-2.5 py-1 rounded-full">
                    {issuing.receivablePayments.length} payments
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wide">
                        <th className="text-left px-4 py-3">Date</th>
                        <th className="text-right px-4 py-3">Amount</th>
                        <th className="text-left px-4 py-3">Method</th>
                        <th className="text-left px-4 py-3">Reference</th>
                        <th className="text-left px-4 py-3">Received By</th>
                        <th className="text-center px-4 py-3">Proof</th>
                      </tr>
                    </thead>
                    <tbody>
                      {issuing.receivablePayments.map((pay, idx) => (
                        <tr key={pay._id || idx} className="border-t border-slate-700/50">
                          <td className="px-4 py-3 text-slate-300">
                            {new Date(pay.paymentDate).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 text-right text-green-400 font-semibold">
                            {formatCurrency(pay.amount)}
                          </td>
                          <td className="px-4 py-3">
                            <span className="bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full text-xs">{pay.paymentMethod}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-300 font-mono text-xs">
                            {pay.referenceNumber || pay.chequeNumber || '-'}
                          </td>
                          <td className="px-4 py-3 text-slate-300">
                            {pay.receivedByName || pay.receivedBy?.name || 'Unknown'}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {pay.proofUrl ? (
                              <a
                                href={`http://localhost:5000${pay.proofUrl}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 text-xs"
                              >
                                <FiFile size={12} /> View
                              </a>
                            ) : (
                              <span className="text-slate-500 text-xs">-</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Remarks */}
            {issuing.remarks && (
              <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                <h3 className="text-slate-300 font-semibold mb-3 text-sm uppercase tracking-wide flex items-center gap-2">
                  <FiMessageSquare /> Remarks
                </h3>
                <p className="text-slate-300 text-sm bg-slate-900/50 rounded-lg p-4 italic">"{issuing.remarks}"</p>
              </div>
            )}
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Total Card */}
            <div className="bg-gradient-to-br from-purple-600/10 to-pink-600/10 border border-purple-500/30 rounded-xl p-5">
              <p className="text-slate-400 text-xs uppercase tracking-wide font-semibold">Total Value</p>
              <p className="text-purple-400 text-3xl font-bold mt-2 break-all">{formatCurrency(issuing.total)}</p>
              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <p className="text-slate-400 text-xs">Items</p>
                  <p className="text-white font-bold text-lg">{issuing.items?.length || 0}</p>
                </div>
                <div className="bg-slate-800/50 rounded-lg p-3">
                  <p className="text-slate-400 text-xs">Total Qty</p>
                  <p className="text-white font-bold text-lg">
                    {issuing.items?.reduce((s, i) => s + (i.quantity || 0), 0) || 0}
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Breakdown (Customer Only) */}
            {isCustomerIssuing && (
              <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
                <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">Payment Breakdown</h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-slate-400 text-xs mb-1">Status</p>
                    <div className="text-center">
                      <span className={`inline-flex items-center gap-1.5 border px-4 py-2 rounded-full text-sm font-medium ${paymentStatusColors[issuing.paymentStatus] || paymentStatusColors.Pending}`}>
                        {issuing.paymentStatus === 'Paid' && <FiCheck />}
                        {issuing.paymentStatus}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-400">Progress</span>
                      <span className="text-slate-300">
                        {issuing.total > 0 ? Math.round((issuing.amountPaid / issuing.total) * 100) : 0}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          issuing.paymentStatus === 'Paid' ? 'bg-green-500' :
                          issuing.paymentStatus === 'Partial' ? 'bg-yellow-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${issuing.total > 0 ? (issuing.amountPaid / issuing.total) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-700">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-400">Total:</span>
                      <span className="text-white font-bold">{formatCurrency(issuing.total)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-green-400">Paid:</span>
                      <span className="text-green-400 font-bold">{formatCurrency(issuing.amountPaid)}</span>
                    </div>
                    {issuing.amountPending > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-orange-400">Cheque Pending:</span>
                        <span className="text-orange-400 font-bold">{formatCurrency(issuing.amountPending)}</span>
                      </div>
                    )}
                    {issuing.amountReceivable > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-red-400">Receivable:</span>
                        <span className="text-red-400 font-bold">{formatCurrency(issuing.amountReceivable)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm pt-2 border-t border-slate-700">
                      <span className="text-red-400 font-semibold">Outstanding:</span>
                      <span className="text-red-400 font-bold text-lg">{formatCurrency(totalOutstanding)}</span>
                    </div>
                  </div>

                  {totalOutstanding > 0 && (
                    <button
                      onClick={() => setShowPaymentModal(true)}
                      className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white py-2.5 rounded-xl text-sm font-medium mt-3"
                    >
                      <FiPlus /> Add Payment
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Status Info */}
            <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
              <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">Status Info</h3>
              <div className="space-y-3">
                <div>
                  <p className="text-slate-400 text-xs mb-1">Current Status</p>
                  <span className={`inline-flex items-center gap-1.5 border px-3 py-1.5 rounded-full text-sm font-medium ${statusColors[issuing.status] || statusColors.Pending}`}>
                    {issuing.status}
                  </span>
                </div>
                <div className="pt-3 border-t border-slate-700">
                  <p className="text-slate-400 text-xs">Created</p>
                  <p className="text-white text-sm mt-1">{new Date(issuing.createdAt).toLocaleString()}</p>
                </div>
                {issuing.approvedAt && (
                  <div>
                    <p className="text-slate-400 text-xs">Approved At</p>
                    <p className="text-green-400 text-sm mt-1">{new Date(issuing.approvedAt).toLocaleString()}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Payment Modal */}
      {showPaymentModal && (
        <AddPaymentModal
          issuing={issuing}
          onClose={() => setShowPaymentModal(false)}
          onSuccess={handlePaymentAdded}
        />
      )}
    </>
  )
}

export default IssuingDetailView