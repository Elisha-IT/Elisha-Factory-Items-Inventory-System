import { useState } from 'react'
import toast from 'react-hot-toast'
import {
  FiX, FiDollarSign, FiUpload, FiFile, FiLoader,
  FiCalendar, FiHash, FiMessageSquare, FiAlertCircle
} from 'react-icons/fi'
import { formatCurrency, getCurrencySymbol } from '../../utils/currency'
import { issuingService } from '../../api/services'

const paymentMethodConfig = {
  Cash: { icon: '💵', requiresRef: false, requiresCheque: false },
  Card: { icon: '💳', requiresRef: true, requiresCheque: false },
  'Bank Transfer': { icon: '🏦', requiresRef: true, requiresCheque: false },
  Cheque: { icon: '📝', requiresRef: false, requiresCheque: true },
  Online: { icon: '📱', requiresRef: true, requiresCheque: false },
}

function AddPaymentModal({ issuing, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    amount: '',
    paymentMethod: 'Cash',
    paymentDate: new Date().toISOString().split('T')[0],
    referenceNumber: '',
    chequeNumber: '',
    chequeDate: '',
    bankName: '',
    notes: '',
  })
  const [proofFile, setProofFile] = useState(null)
  const [proofPreview, setProofPreview] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(false)

  const totalOutstanding = (issuing.amountReceivable || 0) + (issuing.amountPending || 0) + (issuing.balanceAmount || 0)
  const methodInfo = paymentMethodConfig[formData.paymentMethod]

  const handleChange = (e) => {
    const { name, value } = e.target
    const updated = { ...formData, [name]: value }

    // Reset method-specific fields when method changes
    if (name === 'paymentMethod') {
      updated.referenceNumber = ''
      updated.chequeNumber = ''
      updated.chequeDate = ''
      updated.bankName = ''
    }

    setFormData(updated)
  }

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size must be less than 5MB')
      return
    }

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf']
    if (!validTypes.includes(file.type)) {
      toast.error('Only JPG, PNG, and PDF files are allowed')
      return
    }

    setProofFile(file)

    if (file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onloadend = () => setProofPreview(reader.result)
      reader.readAsDataURL(file)
    } else {
      setProofPreview(null)
    }
  }

  const validate = () => {
    const amount = parseFloat(formData.amount)

    if (!amount || amount <= 0) {
      toast.error('Please enter a valid amount')
      return false
    }

    if (amount > totalOutstanding) {
      toast.error(`Amount exceeds outstanding (${formatCurrency(totalOutstanding)})`)
      return false
    }

    // Cheque validation
    if (methodInfo.requiresCheque) {
      if (!formData.chequeNumber) {
        toast.error('Cheque number is required')
        return false
      }
      if (!formData.chequeDate) {
        toast.error('Cheque date is required')
        return false
      }
      if (!formData.bankName) {
        toast.error('Bank name is required for cheque')
        return false
      }
    }

    // Reference validation
    if (methodInfo.requiresRef && !formData.referenceNumber) {
      toast.error(`Reference number is required for ${formData.paymentMethod}`)
      return false
    }

    return true
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    try {
      let proofData = {}

      if (proofFile) {
        setUploading(true)
        try {
          const uploadResult = await issuingService.uploadProof(proofFile)
          proofData = {
            proofUrl: uploadResult.proofUrl,
            proofFileName: uploadResult.proofFileName,
          }
        } catch (error) {
          toast.error('Failed to upload proof')
          setUploading(false)
          setLoading(false)
          return
        }
        setUploading(false)
      }

      await issuingService.addPayment(issuing._id, {
        amount: parseFloat(formData.amount),
        paymentMethod: formData.paymentMethod,
        paymentDate: formData.paymentDate,
        referenceNumber: formData.referenceNumber || undefined,
        chequeNumber: formData.chequeNumber || undefined,
        chequeDate: formData.chequeDate || undefined,
        bankName: formData.bankName || undefined,
        notes: formData.notes || undefined,
        ...proofData,
      })

      onSuccess()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add payment')
    } finally {
      setLoading(false)
    }
  }

  const setQuickAmount = (percent) => {
    const amount = (totalOutstanding * percent / 100).toFixed(2)
    setFormData({ ...formData, amount })
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="bg-green-600 p-2 rounded-lg">
              <FiDollarSign className="text-white text-xl" />
            </div>
            <div>
              <h3 className="text-white font-bold text-lg">Add Payment</h3>
              <p className="text-slate-400 text-sm">{issuing.issueNumber} - {issuing.customerName}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-xl">
            <FiX />
          </button>
        </div>

        {/* Balance Summary */}
        <div className="px-5 py-4 bg-slate-900/50 border-b border-slate-700">
          <div className="grid grid-cols-4 gap-3 text-center">
            <div>
              <p className="text-slate-400 text-xs">Total</p>
              <p className="text-white font-bold">{formatCurrency(issuing.total)}</p>
            </div>
            <div>
              <p className="text-slate-400 text-xs">Paid</p>
              <p className="text-green-400 font-bold">{formatCurrency(issuing.amountPaid)}</p>
            </div>
            {issuing.amountPending > 0 && (
              <div>
                <p className="text-orange-500 text-xs">Cheque Pending</p>
                <p className="text-orange-400 font-bold">{formatCurrency(issuing.amountPending)}</p>
              </div>
            )}
            <div>
              <p className="text-red-500 text-xs">Outstanding</p>
              <p className="text-red-400 font-bold">{formatCurrency(totalOutstanding)}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Quick Amount Buttons */}
          <div>
            <label className="text-slate-400 text-xs mb-2 block">Quick Amount</label>
            <div className="flex gap-2">
              {[25, 50, 75, 100].map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setQuickAmount(p)}
                  className="flex-1 bg-slate-900 border border-slate-700 hover:border-green-500 text-slate-300 hover:text-green-400 py-2 rounded-lg text-xs font-medium transition-all"
                >
                  {p}%
                </button>
              ))}
            </div>
          </div>

          {/* Amount */}
          <div>
            <label className="text-slate-400 text-xs mb-1.5 block">Amount (LKR) *</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">{getCurrencySymbol()}</span>
              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                placeholder="0.00"
                min="0.01"
                max={totalOutstanding}
                step="0.01"
                required
                className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg pl-10 pr-3 py-3 text-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
            <p className="text-slate-500 text-xs mt-1">Max: {formatCurrency(totalOutstanding)}</p>
          </div>

          {/* Payment Method & Date */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Payment Method *</label>
              <select
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleChange}
                required
                className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {Object.keys(paymentMethodConfig).map(method => (
                  <option key={method} value={method}>
                    {paymentMethodConfig[method].icon} {method}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Payment Date *</label>
              <input
                type="date"
                name="paymentDate"
                value={formData.paymentDate}
                onChange={handleChange}
                required
                className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>

          {/* Method-Specific Fields */}
          {methodInfo.requiresCheque && (
            <div className="bg-orange-500/10 border border-orange-500/30 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-orange-400 text-sm font-semibold">
                <FiAlertCircle size={14} />
                Cheque Details Required
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-400 text-xs mb-1 block">Cheque Number *</label>
                  <input
                    type="text"
                    name="chequeNumber"
                    value={formData.chequeNumber}
                    onChange={handleChange}
                    placeholder="CHQ-001"
                    className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="text-slate-400 text-xs mb-1 block">Cheque Date *</label>
                  <input
                    type="date"
                    name="chequeDate"
                    value={formData.chequeDate}
                    onChange={handleChange}
                    className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500"
                  />
                </div>
                <div>
                  <label className="text-slate-400 text-xs mb-1 block">Bank Name *</label>
                  <input
                    type="text"
                    name="bankName"
                    value={formData.bankName}
                    onChange={handleChange}
                    placeholder="Sampath Bank"
                    className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500"
                  />
                </div>
              </div>
            </div>
          )}

          {methodInfo.requiresRef && (
            <div>
              <label className="text-slate-400 text-xs mb-1.5 flex items-center gap-1">
                <FiHash size={11} /> Reference Number *
              </label>
              <input
                type="text"
                name="referenceNumber"
                value={formData.referenceNumber}
                onChange={handleChange}
                placeholder={`${formData.paymentMethod} reference / transaction ID`}
                required
                className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}

          {/* File Upload */}
          <div>
            <label className="text-slate-400 text-xs mb-1.5 flex items-center gap-1">
              <FiUpload size={11} /> Payment Proof (Optional)
            </label>
            <div className="relative">
              <input
                type="file"
                onChange={handleFileChange}
                accept="image/jpeg,image/jpg,image/png,application/pdf"
                className="hidden"
                id="proof-upload"
              />
              <label
                htmlFor="proof-upload"
                className="flex items-center justify-center gap-2 w-full bg-slate-900 border-2 border-dashed border-slate-600 hover:border-green-500 text-slate-400 hover:text-green-400 rounded-lg px-3 py-4 text-sm cursor-pointer transition-all"
              >
                {proofFile ? (
                  <>
                    <FiFile className="text-green-400" />
                    <span className="text-white">{proofFile.name}</span>
                    <span className="text-slate-500 text-xs">
                      ({(proofFile.size / 1024).toFixed(0)} KB)
                    </span>
                  </>
                ) : (
                  <>
                    <FiUpload />
                    <span>Click to upload (JPG, PNG, PDF - Max 5MB)</span>
                  </>
                )}
              </label>
            </div>

            {proofPreview && (
              <div className="mt-2 border border-slate-700 rounded-lg p-2 bg-slate-900">
                <img src={proofPreview} alt="Preview" className="max-h-32 mx-auto rounded" />
              </div>
            )}

            {proofFile && (
              <button
                type="button"
                onClick={() => { setProofFile(null); setProofPreview(null) }}
                className="text-red-400 hover:text-red-300 text-xs mt-1"
              >
                Remove file
              </button>
            )}
          </div>

          {/* Notes */}
          <div>
            <label className="text-slate-400 text-xs mb-1.5 flex items-center gap-1">
              <FiMessageSquare size={11} /> Notes
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              placeholder="Additional notes..."
              rows={2}
              className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={loading || uploading}
              className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 disabled:bg-green-800 text-white font-semibold py-3 rounded-xl transition-all"
            >
              {uploading ? (
                <><FiLoader className="animate-spin" /> Uploading...</>
              ) : loading ? (
                <><FiLoader className="animate-spin" /> Processing...</>
              ) : (
                <><FiDollarSign /> Add Payment</>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-5 py-3 rounded-xl border border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AddPaymentModal