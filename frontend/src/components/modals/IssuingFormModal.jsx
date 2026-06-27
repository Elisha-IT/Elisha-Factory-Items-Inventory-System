import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import {
  FiArrowLeft, FiSend, FiPlus, FiTrash2, FiLoader, FiSave,
  FiUsers, FiBriefcase, FiCreditCard, FiAlertCircle, FiPackage
} from 'react-icons/fi'
import { formatCurrency, getCurrencySymbol } from '../../utils/currency'
import { issuingService, materialService, customerService, inventoryService } from '../../api/services'
import SearchableDropdown from '../SearchableDropdown'

const departments = ['Production', 'Sales', 'Marketing', 'IT', 'HR', 'Finance', 'Operations', 'Warehouse', 'Quality Control', 'Other']

const paymentMethods = [
  { value: 'Cash', label: 'Cash', icon: '💵', color: 'green', requiresRef: false, requiresCheque: false },
  { value: 'Card', label: 'Card', icon: '💳', color: 'blue', requiresRef: true, requiresCheque: false },
  { value: 'Bank Transfer', label: 'Bank Transfer', icon: '🏦', color: 'purple', requiresRef: true, requiresCheque: false },
  { value: 'Cheque', label: 'Cheque', icon: '📝', color: 'orange', requiresRef: false, requiresCheque: true },
  { value: 'Credit', label: 'Credit', icon: '⏳', color: 'red', requiresRef: false, requiresCheque: false },
]

const initialItem = { material: '', materialCode: '', materialName: '', quantity: '', unit: '', unitPrice: '' }
const initialPayment = {
  paymentMethod: 'Cash',
  amount: '',
  chequeNumber: '',
  chequeDate: '',
  bankName: '',
  referenceNumber: '',
  notes: '',
}

function IssuingFormModal({ onNavigate }) {
  const [issueType, setIssueType] = useState('Internal')
  const [formData, setFormData] = useState({
    issueNumber: '',
    issueDate: new Date().toISOString().split('T')[0],
    issuedTo: '',
    department: '',
    customer: '',
    invoiceNumber: '',
    dueDate: '',
    purpose: '',
    authorizedBy: '',
    remarks: '',
    tax: 0,
    discount: 0,
  })
  const [items, setItems] = useState([{ ...initialItem }])
  const [payments, setPayments] = useState([{ ...initialPayment }])
  const [materials, setMaterials] = useState([])
  const [customers, setCustomers] = useState([])
  const [stockLevels, setStockLevels] = useState({})
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)

  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    try {
      setInitialLoading(true)
      const [materialsRes, customersRes, numRes, inventoryRes] = await Promise.all([
        materialService.getAll({ status: 'Active' }),
        customerService.getAll({ status: 'Active' }),
        issuingService.getNextNumber(),
        inventoryService.getAll(),
      ])

      setMaterials(materialsRes.data || [])
      setCustomers(customersRes.data || [])
      setFormData(prev => ({ ...prev, issueNumber: numRes.issueNumber }))

      const stockMap = {}
      inventoryRes.data?.forEach(item => {
        stockMap[item._id] = {
          available: item.currentStock,
          unit: item.unit,
          status: item.status,
        }
      })
      setStockLevels(stockMap)
    } catch (error) {
      toast.error('Failed to load data')
    } finally {
      setInitialLoading(false)
    }
  }

  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleItemChange = (index, field, value) => {
    const updated = [...items]
    if (field === 'material') {
      const selectedMaterial = materials.find(m => m._id === value)
      if (selectedMaterial) {
        updated[index] = {
          ...updated[index],
          material: selectedMaterial._id,
          materialCode: selectedMaterial.code,
          materialName: selectedMaterial.name,
          unit: selectedMaterial.unit,
        }
      } else {
        updated[index].material = value
      }
    } else {
      updated[index][field] = value
    }
    setItems(updated)
  }

  const addItem = () => setItems([...items, { ...initialItem }])
  const removeItem = (index) => {
    if (items.length === 1) {
      toast.error('At least one item required!')
      return
    }
    setItems(items.filter((_, i) => i !== index))
  }

  const handlePaymentChange = (index, field, value) => {
    const updated = [...payments]
    updated[index][field] = value
    if (field === 'paymentMethod') {
      updated[index].chequeNumber = ''
      updated[index].chequeDate = ''
      updated[index].bankName = ''
      updated[index].referenceNumber = ''
    }
    setPayments(updated)
  }

  const addPayment = () => setPayments([...payments, { ...initialPayment }])
  const removePayment = (index) => {
    if (payments.length === 1) {
      toast.error('At least one payment method required!')
      return
    }
    setPayments(payments.filter((_, i) => i !== index))
  }

  const setFullAmount = (index) => {
    const otherPayments = payments.filter((_, i) => i !== index).reduce((s, p) => s + (parseFloat(p.amount) || 0), 0)
    const amount = Math.max(0, total - otherPayments)
    const updated = [...payments]
    updated[index].amount = amount.toFixed(2)
    setPayments(updated)
  }

  const calculateItemTotal = (item) => {
    return (parseFloat(item.quantity) || 0) * (parseFloat(item.unitPrice) || 0)
  }

  const subtotal = items.reduce((sum, item) => sum + calculateItemTotal(item), 0)
  const taxAmount = parseFloat(formData.tax) || 0
  const discountAmount = parseFloat(formData.discount) || 0
  const total = subtotal + taxAmount - discountAmount

  const totalPaid = payments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0)

  const paymentSummary = payments.reduce((acc, p) => {
    const amount = parseFloat(p.amount) || 0
    if (p.paymentMethod === 'Cash' || p.paymentMethod === 'Card') acc.immediate += amount
    else if (p.paymentMethod === 'Cheque') acc.pending += amount
    else acc.receivable += amount
    return acc
  }, { immediate: 0, pending: 0, receivable: 0 })

  const hasStockIssues = items.some(item => {
    if (!item.material) return false
    const stockInfo = stockLevels[item.material] || { available: 0 }
    const requestedQty = parseInt(item.quantity) || 0
    return requestedQty > stockInfo.available
  })

  const validatePayments = () => {
    for (let i = 0; i < payments.length; i++) {
      const p = payments[i]
      const methodInfo = paymentMethods.find(m => m.value === p.paymentMethod)

      if (!p.amount || parseFloat(p.amount) <= 0) {
        toast.error(`Payment ${i + 1}: Amount is required`)
        return false
      }

      if (methodInfo.requiresCheque) {
        if (!p.chequeNumber) { toast.error(`Payment ${i + 1}: Cheque number required`); return false }
        if (!p.chequeDate) { toast.error(`Payment ${i + 1}: Cheque date required`); return false }
        if (!p.bankName) { toast.error(`Payment ${i + 1}: Bank name required`); return false }
      }

      if (methodInfo.requiresRef && !p.referenceNumber) {
        toast.error(`Payment ${i + 1}: Reference number required for ${p.paymentMethod}`)
        return false
      }
    }

    if (Math.abs(totalPaid - total) > 0.01) {
      toast.error(`Total payments must equal invoice total. Difference: ${formatCurrency(total - totalPaid)}`)
      return false
    }

    return true
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (issueType === 'Internal') {
      if (!formData.issuedTo || !formData.department) {
        toast.error('Please fill department and issued to!')
        return
      }
    } else {
      if (!formData.customer) {
        toast.error('Please select a customer!')
        return
      }
    }

    const invalidItem = items.find(i => !i.material || !i.quantity)
    if (invalidItem) {
      toast.error('Please complete all item fields!')
      return
    }

    for (const item of items) {
      if (!item.material) continue
      const stockInfo = stockLevels[item.material] || { available: 0, unit: '' }
      const requestedQty = parseInt(item.quantity) || 0
      const material = materials.find(m => m._id === item.material)

      if (requestedQty > stockInfo.available) {
        toast.error(`Insufficient stock for ${material?.name}! Available: ${stockInfo.available} ${stockInfo.unit}, Requested: ${requestedQty}`)
        return
      }
    }

    if (issueType === 'Customer') {
      if (!validatePayments()) return
    }

    setLoading(true)
    try {
      const dataToSend = {
        issueType,
        issueDate: formData.issueDate,
        purpose: formData.purpose,
        authorizedBy: formData.authorizedBy,
        remarks: formData.remarks,
        items: items.map(item => ({
          material: item.material,
          quantity: parseInt(item.quantity),
          unitPrice: parseFloat(item.unitPrice) || 0,
        })),
      }

      if (issueType === 'Internal') {
        dataToSend.issuedTo = formData.issuedTo
        dataToSend.department = formData.department
      } else {
        dataToSend.customer = formData.customer
        dataToSend.invoiceNumber = formData.invoiceNumber
        dataToSend.tax = taxAmount
        dataToSend.discount = discountAmount
        if (formData.dueDate) dataToSend.dueDate = formData.dueDate

        dataToSend.initialPayments = payments.map(p => ({
          paymentMethod: p.paymentMethod,
          amount: parseFloat(p.amount),
          chequeNumber: p.chequeNumber || undefined,
          chequeDate: p.chequeDate || undefined,
          bankName: p.bankName || undefined,
          referenceNumber: p.referenceNumber || undefined,
          notes: p.notes || undefined,
        }))
      }

      await issuingService.create(dataToSend)
      toast.success('Issuing created successfully!')
      onNavigate('issuing')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create issuing')
    } finally {
      setLoading(false)
    }
  }

  // ─── Build Dropdown Options ──────────────────────────────────────────
  const departmentOptions = departments.map(d => ({ value: d, label: d }))

  const customerOptions = customers.map(c => ({
    value: c._id,
    label: c.name,
    subtitle: c.contact ? `${c.contact} - ${c.phone || ''}` : c.phone || '',
    searchText: `${c.name} ${c.contact || ''} ${c.phone || ''} ${c.email || ''} ${c.type || ''}`,
    badge: c.type,
    badgeColor: c.type === 'Corporate' ? 'bg-blue-500/20 text-blue-400' : 'bg-purple-500/20 text-purple-400',
  }))

  const materialOptions = materials.map(m => {
    const stock = stockLevels[m._id]?.available || 0
    return {
      value: m._id,
      label: m.name,
      subtitle: m.code,
      searchText: `${m.code} ${m.name} ${m.category || ''}`,
      disabled: stock === 0,
      badge: stock === 0 ? 'OUT' : `${stock} avail`,
      badgeColor: stock === 0
        ? 'bg-red-500/20 text-red-400'
        : stock <= 10
        ? 'bg-yellow-500/20 text-yellow-400'
        : 'bg-green-500/20 text-green-400',
    }
  })

  const paymentMethodOptions = paymentMethods.map(m => ({
    value: m.value,
    label: `${m.icon} ${m.label}`,
  }))

  if (initialLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <FiLoader className="animate-spin text-4xl text-purple-400 mx-auto mb-2" />
          <p className="text-slate-400">Loading data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => onNavigate('issuing')} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all">
          <FiArrowLeft className="text-xl" />
        </button>
        <div className="flex items-center gap-3">
          <div className="bg-purple-600 p-2 rounded-lg"><FiSend className="text-white text-xl" /></div>
          <div>
            <h2 className="text-white text-xl font-bold">Create New Issuing</h2>
            <p className="text-slate-400 text-sm">Issue items from inventory</p>
          </div>
        </div>
      </div>

      {/* Issue Type Toggle */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">Issue Type</h3>
        <div className="grid grid-cols-2 gap-4">
          <button type="button" onClick={() => setIssueType('Internal')}
            className={`p-4 rounded-xl border-2 transition-all ${
              issueType === 'Internal' ? 'bg-blue-600/20 border-blue-500' : 'bg-slate-900/50 border-slate-700 hover:border-slate-500'
            }`}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${issueType === 'Internal' ? 'bg-blue-600' : 'bg-slate-700'}`}>
                <FiBriefcase className="text-white text-xl" />
              </div>
              <div className="text-left">
                <p className="text-white font-semibold">Internal Issuing</p>
                <p className="text-slate-400 text-xs mt-0.5">For departments / staff</p>
              </div>
            </div>
          </button>
          <button type="button" onClick={() => setIssueType('Customer')}
            className={`p-4 rounded-xl border-2 transition-all ${
              issueType === 'Customer' ? 'bg-purple-600/20 border-purple-500' : 'bg-slate-900/50 border-slate-700 hover:border-slate-500'
            }`}>
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-lg ${issueType === 'Customer' ? 'bg-purple-600' : 'bg-slate-700'}`}>
                <FiUsers className="text-white text-xl" />
              </div>
              <div className="text-left">
                <p className="text-white font-semibold">Customer Issuing</p>
                <p className="text-slate-400 text-xs mt-0.5">For customer sales</p>
              </div>
            </div>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Issue Info */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">Issue Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Issue Number</label>
              <input type="text" value={formData.issueNumber} readOnly className="w-full bg-slate-900 border border-slate-700 text-slate-400 rounded-lg px-3 py-2.5 text-sm cursor-not-allowed font-mono" />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Issue Date *</label>
              <input type="date" name="issueDate" value={formData.issueDate} onChange={handleFormChange} className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
            </div>

            {issueType === 'Internal' ? (
              <>
                {/* ✅ SEARCHABLE DEPARTMENT */}
                <div>
                  <label className="text-slate-400 text-xs mb-1.5 block">Department *</label>
                  <SearchableDropdown
                    options={departmentOptions}
                    value={formData.department}
                    onChange={(value) => setFormData({ ...formData, department: value })}
                    placeholder="Select Department"
                    searchPlaceholder="Search departments..."
                    size="lg"
                  />
                </div>
                <div>
                  <label className="text-slate-400 text-xs mb-1.5 block">Issued To *</label>
                  <input type="text" name="issuedTo" value={formData.issuedTo} onChange={handleFormChange} placeholder="Recipient name" className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
              </>
            ) : (
              <>
                {/* ✅ SEARCHABLE CUSTOMER */}
                <div>
                  <label className="text-slate-400 text-xs mb-1.5 block">Customer *</label>
                  <SearchableDropdown
                    options={customerOptions}
                    value={formData.customer}
                    onChange={(value) => setFormData({ ...formData, customer: value })}
                    placeholder="Select Customer"
                    searchPlaceholder="Search customers..."
                    size="lg"
                  />
                </div>
                <div>
                  <label className="text-slate-400 text-xs mb-1.5 block">Invoice Number</label>
                  <input type="text" name="invoiceNumber" value={formData.invoiceNumber} onChange={handleFormChange} placeholder="INV-001" className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
                <div className="md:col-span-2">
                  <label className="text-slate-400 text-xs mb-1.5 block">Due Date</label>
                  <input type="date" name="dueDate" value={formData.dueDate} onChange={handleFormChange} className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
                </div>
              </>
            )}

            <div className="md:col-span-2">
              <label className="text-slate-400 text-xs mb-1.5 block">Purpose</label>
              <input type="text" name="purpose" value={formData.purpose} onChange={handleFormChange} placeholder="Purpose" className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
            </div>
            <div className="md:col-span-2">
              <label className="text-slate-400 text-xs mb-1.5 block">Authorized By</label>
              <input type="text" name="authorizedBy" value={formData.authorizedBy} onChange={handleFormChange} placeholder="Authorizer" className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
            </div>
          </div>
        </div>

        {/* Stock Warning Banner */}
        {hasStockIssues && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
            <FiAlertCircle className="text-red-400 text-xl shrink-0 mt-0.5" />
            <div>
              <p className="text-red-300 font-semibold text-sm">Stock Issues Detected</p>
              <p className="text-slate-400 text-xs mt-1">Some items exceed available stock. Please adjust quantities.</p>
            </div>
          </div>
        )}

        {/* ✅ Items - Card Layout with Searchable Material Dropdown */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-slate-300 font-semibold text-sm uppercase tracking-wide flex items-center gap-2">
              <FiPackage /> Items ({items.length})
            </h3>
            <button type="button" onClick={addItem} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-sm px-3 py-1.5 rounded-lg">
              <FiPlus /> Add Item
            </button>
          </div>

          {/* Headers (only on desktop) */}
          <div className="hidden lg:grid lg:grid-cols-12 gap-3 mb-2 px-2 text-slate-400 text-xs uppercase">
            <div className="col-span-1">#</div>
            <div className="col-span-4">Material *</div>
            <div className="col-span-1">Qty *</div>
            <div className="col-span-1">Unit</div>
            <div className="col-span-2">Unit Price</div>
            <div className="col-span-2">Total</div>
            <div className="col-span-1"></div>
          </div>

          {/* Item Rows */}
          <div className="space-y-3">
            {items.map((item, index) => {
              const stockInfo = stockLevels[item.material] || { available: 0, unit: '' }
              const requestedQty = parseInt(item.quantity) || 0
              const isOverstock = requestedQty > stockInfo.available

              return (
                <div key={index} className="bg-slate-900/50 border border-slate-700 rounded-lg p-3">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                    {/* Number */}
                    <div className="lg:col-span-1 flex items-center">
                      <span className="text-slate-500 text-sm font-semibold">#{index + 1}</span>
                    </div>

                    {/* Material - Searchable */}
                    <div className="lg:col-span-4">
                      <label className="text-slate-400 text-xs mb-1 block lg:hidden">Material *</label>
                      <SearchableDropdown
                        options={materialOptions}
                        value={item.material}
                        onChange={(value) => handleItemChange(index, 'material', value)}
                        placeholder="Select Material"
                        searchPlaceholder="Search by code or name..."
                        size="md"
                      />
                      {item.material && (
                        <div className={`text-xs mt-1 flex items-center gap-1 ${
                          stockInfo.available === 0 ? 'text-red-400' :
                          stockInfo.available <= 10 ? 'text-yellow-400' : 'text-green-400'
                        }`}>
                          📦 Available: <span className="font-semibold">{stockInfo.available} {stockInfo.unit}</span>
                        </div>
                      )}
                    </div>

                    {/* Quantity */}
                    <div className="lg:col-span-1">
                      <label className="text-slate-400 text-xs mb-1 block lg:hidden">Qty *</label>
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                        placeholder="0"
                        min="1"
                        max={stockInfo.available || undefined}
                        className={`w-full bg-slate-900 border text-white placeholder-slate-500 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-1 ${
                          isOverstock ? 'border-red-500 focus:ring-red-500' : 'border-slate-600 focus:ring-purple-500'
                        }`}
                      />
                      {isOverstock && (
                        <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
                          <FiAlertCircle size={10} />
                          Max: {stockInfo.available}
                        </p>
                      )}
                    </div>

                    {/* Unit */}
                    <div className="lg:col-span-1">
                      <label className="text-slate-400 text-xs mb-1 block lg:hidden">Unit</label>
                      <input
                        type="text"
                        value={item.unit}
                        readOnly
                        placeholder="-"
                        className="w-full bg-slate-900/50 border border-slate-700 text-slate-400 rounded-lg px-2.5 py-2 text-sm cursor-not-allowed text-center"
                      />
                    </div>

                    {/* Unit Price */}
                    <div className="lg:col-span-2">
                      <label className="text-slate-400 text-xs mb-1 block lg:hidden">Unit Price</label>
                      <div className="relative">
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 text-xs">{getCurrencySymbol()}</span>
                        <input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => handleItemChange(index, 'unitPrice', e.target.value)}
                          placeholder="0.00"
                          min="0"
                          step="0.01"
                          className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg pl-9 pr-2 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500"
                        />
                      </div>
                    </div>

                    {/* Total */}
                    <div className="lg:col-span-2">
                      <label className="text-slate-400 text-xs mb-1 block lg:hidden">Total</label>
                      <div className="bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-purple-400 font-semibold text-sm text-right">
                        {formatCurrency(calculateItemTotal(item))}
                      </div>
                    </div>

                    {/* Delete */}
                    <div className="lg:col-span-1 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                        title="Remove item"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Totals */}
          <div className="flex justify-end mt-4 pt-4 border-t border-slate-700">
            <div className="w-80 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Subtotal:</span>
                <span className="text-white font-semibold">{formatCurrency(subtotal)}</span>
              </div>
              {issueType === 'Customer' && (
                <>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">Tax:</span>
                    <div className="relative w-32">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 text-xs">{getCurrencySymbol()}</span>
                      <input type="number" name="tax" value={formData.tax} onChange={handleFormChange} placeholder="0" min="0" step="0.01" className="w-full bg-slate-900 border border-slate-600 text-white text-right rounded-lg pl-9 pr-2 py-1.5 text-xs" />
                    </div>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-400">Discount:</span>
                    <div className="relative w-32">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 text-xs">{getCurrencySymbol()}</span>
                      <input type="number" name="discount" value={formData.discount} onChange={handleFormChange} placeholder="0" min="0" step="0.01" className="w-full bg-slate-900 border border-slate-600 text-white text-right rounded-lg pl-9 pr-2 py-1.5 text-xs" />
                    </div>
                  </div>
                </>
              )}
              <div className="flex justify-between pt-2 border-t border-slate-700">
                <span className="text-slate-300 font-semibold">Total:</span>
                <span className="text-purple-400 font-bold text-lg">{formatCurrency(total)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Multi Payment Section (Customer Only) */}
        {issueType === 'Customer' && (
          <div className="bg-gradient-to-br from-purple-600/5 to-pink-600/5 border-2 border-purple-500/30 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="bg-purple-600 p-2 rounded-lg">
                  <FiCreditCard className="text-white text-xl" />
                </div>
                <div>
                  <h3 className="text-white font-bold">Payment Methods</h3>
                  <p className="text-slate-400 text-xs">Split payment across multiple methods</p>
                </div>
              </div>
              <button type="button" onClick={addPayment} className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white text-sm px-3 py-1.5 rounded-lg">
                <FiPlus /> Add Payment
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="bg-green-600/10 border border-green-500/30 rounded-lg p-3 text-center">
                <p className="text-green-400 text-xs font-semibold uppercase">Immediate</p>
                <p className="text-green-400 text-lg font-bold mt-1">{formatCurrency(paymentSummary.immediate)}</p>
                <p className="text-slate-500 text-xs">Cash + Card</p>
              </div>
              <div className="bg-orange-600/10 border border-orange-500/30 rounded-lg p-3 text-center">
                <p className="text-orange-400 text-xs font-semibold uppercase">Pending</p>
                <p className="text-orange-400 text-lg font-bold mt-1">{formatCurrency(paymentSummary.pending)}</p>
                <p className="text-slate-500 text-xs">Cheque</p>
              </div>
              <div className="bg-red-600/10 border border-red-500/30 rounded-lg p-3 text-center">
                <p className="text-red-400 text-xs font-semibold uppercase">Receivable</p>
                <p className="text-red-400 text-lg font-bold mt-1">{formatCurrency(paymentSummary.receivable)}</p>
                <p className="text-slate-500 text-xs">Transfer + Credit</p>
              </div>
            </div>

            <div className="space-y-3">
              {payments.map((payment, index) => {
                const methodInfo = paymentMethods.find(m => m.value === payment.paymentMethod) || paymentMethods[0]
                return (
                  <div key={index} className="bg-slate-800 border border-slate-700 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-slate-400 text-xs font-semibold">Payment #{index + 1}</span>
                      <button type="button" onClick={() => removePayment(index)} className="text-slate-500 hover:text-red-400 transition-colors">
                        <FiTrash2 size={14} />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* ✅ SEARCHABLE PAYMENT METHOD */}
                      <div>
                        <label className="text-slate-400 text-xs mb-1 block">Payment Method *</label>
                        <SearchableDropdown
                          options={paymentMethodOptions}
                          value={payment.paymentMethod}
                          onChange={(value) => handlePaymentChange(index, 'paymentMethod', value)}
                          placeholder="Select Method"
                          searchPlaceholder="Search methods..."
                          size="md"
                        />
                      </div>

                      <div>
                        <label className="text-slate-400 text-xs mb-1 block">Amount (LKR) *</label>
                        <div className="relative">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 text-xs">{getCurrencySymbol()}</span>
                          <input type="number" value={payment.amount} onChange={(e) => handlePaymentChange(index, 'amount', e.target.value)} placeholder="0.00" min="0" step="0.01" className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg pl-8 pr-2 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500" />
                        </div>
                      </div>

                      <div className="flex items-end">
                        <button type="button" onClick={() => setFullAmount(index)} className="w-full bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white text-xs py-2 rounded-lg">
                          Set Remaining
                        </button>
                      </div>

                      {methodInfo.requiresCheque && (
                        <>
                          <div>
                            <label className="text-slate-400 text-xs mb-1 block">Cheque Number *</label>
                            <input type="text" value={payment.chequeNumber} onChange={(e) => handlePaymentChange(index, 'chequeNumber', e.target.value)} placeholder="CHQ-001" className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500" />
                          </div>
                          <div>
                            <label className="text-slate-400 text-xs mb-1 block">Cheque Date *</label>
                            <input type="date" value={payment.chequeDate} onChange={(e) => handlePaymentChange(index, 'chequeDate', e.target.value)} className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500" />
                          </div>
                          <div>
                            <label className="text-slate-400 text-xs mb-1 block">Bank Name *</label>
                            <input type="text" value={payment.bankName} onChange={(e) => handlePaymentChange(index, 'bankName', e.target.value)} placeholder="Sampath Bank" className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-orange-500" />
                          </div>
                        </>
                      )}

                      {methodInfo.requiresRef && (
                        <div className="md:col-span-3">
                          <label className="text-slate-400 text-xs mb-1 block">Reference Number *</label>
                          <input type="text" value={payment.referenceNumber} onChange={(e) => handlePaymentChange(index, 'referenceNumber', e.target.value)} placeholder={payment.paymentMethod === 'Card' ? 'Card transaction ID' : 'Transfer reference'} className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </div>
                      )}
                    </div>

                    <div className="mt-3 text-xs">
                      {payment.paymentMethod === 'Cash' && <span className="text-green-400">✓ Will be marked as paid immediately</span>}
                      {payment.paymentMethod === 'Card' && <span className="text-green-400">✓ Will be marked as paid immediately</span>}
                      {payment.paymentMethod === 'Cheque' && <span className="text-orange-400">⏳ Status will be Pending until cleared</span>}
                      {payment.paymentMethod === 'Bank Transfer' && <span className="text-red-400">📋 Will appear in Receivables</span>}
                      {payment.paymentMethod === 'Credit' && <span className="text-red-400">📋 Will appear in Receivables (no payment received)</span>}
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-purple-500/30">
              <div className="flex justify-between items-center text-sm mb-1">
                <span className="text-slate-400">Invoice Total:</span>
                <span className="text-white font-bold">{formatCurrency(total)}</span>
              </div>
              <div className="flex justify-between items-center text-sm mb-1">
                <span className="text-slate-400">Total Payments:</span>
                <span className={`font-bold ${Math.abs(totalPaid - total) < 0.01 ? 'text-green-400' : 'text-yellow-400'}`}>
                  {formatCurrency(totalPaid)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 border-t border-purple-500/30">
                <span className="text-slate-300 font-semibold">Difference:</span>
                <span className={`font-bold text-lg ${Math.abs(total - totalPaid) < 0.01 ? 'text-green-400' : totalPaid > total ? 'text-red-400' : 'text-yellow-400'}`}>
                  {totalPaid > total ? '+' : ''}{formatCurrency(total - totalPaid)}
                </span>
              </div>
              {Math.abs(total - totalPaid) > 0.01 && (
                <p className="text-yellow-400 text-xs mt-2 text-center">
                  {totalPaid < total ? `⚠️ Payment short by ${formatCurrency(total - totalPaid)}` : `❌ Payment exceeds invoice by ${formatCurrency(totalPaid - total)}`}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Remarks */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <label className="text-slate-400 text-xs mb-1.5 block">Remarks</label>
          <textarea name="remarks" value={formData.remarks} onChange={handleFormChange} placeholder="Additional notes..." rows={3} className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none" />
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading || hasStockIssues || (issueType === 'Customer' && Math.abs(total - totalPaid) > 0.01)}
            className="flex items-center gap-2 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800 disabled:cursor-not-allowed text-white font-semibold px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-purple-600/20"
          >
            {loading ? <FiLoader className="animate-spin" /> : <FiSave />}
            {loading ? 'Saving...' : 'Save Issuing'}
          </button>
          <button type="button" onClick={() => onNavigate('issuing')} className="px-6 py-2.5 rounded-xl border border-slate-600 text-slate-300 hover:bg-slate-700 transition-all">
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

export default IssuingFormModal