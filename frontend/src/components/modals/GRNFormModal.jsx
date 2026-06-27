import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { FiArrowLeft, FiPlus, FiTrash2, FiSave, FiPackage, FiLoader } from 'react-icons/fi'
import { formatCurrency, getCurrencySymbol } from '../../utils/currency'
import { grnService, supplierService, materialService } from '../../api/services'
import SearchableDropdown from '../SearchableDropdown'

const initialItem = { material: '', materialCode: '', materialName: '', quantity: '', unit: '', unitPrice: '' }

function GRNFormModal({ onNavigate }) {
  const [formData, setFormData] = useState({
    grnNumber: '',
    receivedDate: new Date().toISOString().split('T')[0],
    receivedBy: '',
    supplier: '',
    invoiceNumber: '',
    poReference: '',
    tax: 0,
    remarks: '',
  })
  const [items, setItems] = useState([{ ...initialItem }])
  const [loading, setLoading] = useState(false)
  const [suppliers, setSuppliers] = useState([])
  const [materials, setMaterials] = useState([])
  const [initialLoading, setInitialLoading] = useState(true)

  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    try {
      setInitialLoading(true)
      const [suppliersRes, materialsRes, grnNumRes] = await Promise.all([
        supplierService.getAll({ status: 'Active' }),
        materialService.getAll({ status: 'Active' }),
        grnService.getNextNumber(),
      ])

      setSuppliers(suppliersRes.data || [])
      setMaterials(materialsRes.data || [])
      setFormData(prev => ({ ...prev, grnNumber: grnNumRes.grnNumber }))
    } catch (error) {
      toast.error('Failed to load data')
      console.error(error)
    } finally {
      setInitialLoading(false)
    }
  }

  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
  }

  const handleSupplierChange = (value) => {
    setFormData({ ...formData, supplier: value })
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

  const calculateItemTotal = (item) => {
    return (parseFloat(item.quantity) || 0) * (parseFloat(item.unitPrice) || 0)
  }

  const subtotal = items.reduce((sum, item) => sum + calculateItemTotal(item), 0)
  const taxAmount = parseFloat(formData.tax) || 0
  const grandTotal = subtotal + taxAmount

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.supplier || !formData.receivedBy) {
      toast.error('Please fill required fields!')
      return
    }

    const invalidItem = items.find(i => !i.material || !i.quantity || !i.unitPrice)
    if (invalidItem) {
      toast.error('Please complete all item fields!')
      return
    }

    setLoading(true)
    try {
      const dataToSend = {
        supplier: formData.supplier,
        receivedDate: formData.receivedDate,
        receivedBy: formData.receivedBy,
        invoiceNumber: formData.invoiceNumber,
        poReference: formData.poReference,
        tax: taxAmount,
        remarks: formData.remarks,
        items: items.map(item => ({
          material: item.material,
          quantity: parseInt(item.quantity),
          unitPrice: parseFloat(item.unitPrice),
        })),
      }

      await grnService.create(dataToSend)
      toast.success('GRN created successfully!')
      onNavigate('grn')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create GRN')
    } finally {
      setLoading(false)
    }
  }

  // ─── Build dropdown options ──────────────────────────────────────────
  const supplierOptions = suppliers.map(s => ({
    value: s._id,
    label: s.name,
    subtitle: s.contact ? `${s.contact} - ${s.phone || ''}` : s.phone || '',
    searchText: `${s.name} ${s.contact || ''} ${s.phone || ''} ${s.email || ''} ${s.category || ''}`,
    badge: s.category,
    badgeColor: 'bg-teal-500/20 text-teal-400',
  }))

  const materialOptions = materials.map(m => ({
    value: m._id,
    label: m.name,
    subtitle: m.code,
    searchText: `${m.code} ${m.name} ${m.category || ''}`,
    badge: m.category,
    badgeColor: 'bg-orange-500/20 text-orange-400',
  }))

  if (initialLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <FiLoader className="animate-spin text-4xl text-green-400 mx-auto mb-2" />
          <p className="text-slate-400">Loading data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => onNavigate('grn')} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all">
          <FiArrowLeft className="text-xl" />
        </button>
        <div className="flex items-center gap-3">
          <div className="bg-green-600 p-2 rounded-lg">
            <FiPackage className="text-white text-xl" />
          </div>
          <div>
            <h2 className="text-white text-xl font-bold">Create New GRN</h2>
            <p className="text-slate-400 text-sm">All amounts in Sri Lankan Rupees (LKR)</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* GRN Info */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">GRN Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">GRN Number</label>
              <input
                type="text"
                value={formData.grnNumber}
                readOnly
                className="w-full bg-slate-900 border border-slate-700 text-slate-400 rounded-lg px-3 py-2.5 text-sm cursor-not-allowed font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Received Date *</label>
              <input
                type="date"
                name="receivedDate"
                value={formData.receivedDate}
                onChange={handleFormChange}
                className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            {/* ✅ SEARCHABLE SUPPLIER DROPDOWN */}
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Supplier *</label>
              <SearchableDropdown
                options={supplierOptions}
                value={formData.supplier}
                onChange={handleSupplierChange}
                placeholder="Select Supplier"
                searchPlaceholder="Search suppliers..."
                size="lg"
                emptyMessage="No suppliers found"
              />
            </div>

            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Received By *</label>
              <input
                type="text"
                name="receivedBy"
                value={formData.receivedBy}
                onChange={handleFormChange}
                placeholder="Enter name"
                className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Invoice Number</label>
              <input
                type="text"
                name="invoiceNumber"
                value={formData.invoiceNumber}
                onChange={handleFormChange}
                placeholder="INV-2024-001"
                className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">PO Reference</label>
              <input
                type="text"
                name="poReference"
                value={formData.poReference}
                onChange={handleFormChange}
                placeholder="PO-2024-001"
                className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>
        </div>

        {/* ✅ Items - Card Layout (REPLACED TABLE) */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-slate-300 font-semibold text-sm uppercase tracking-wide">Items ({items.length})</h3>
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
            <div className="col-span-2">Unit Price *</div>
            <div className="col-span-2">Total</div>
            <div className="col-span-1"></div>
          </div>

          {/* Item Rows */}
          <div className="space-y-3">
            {items.map((item, index) => (
              <div key={index} className="bg-slate-900/50 border border-slate-700 rounded-lg p-3">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
                  {/* Number */}
                  <div className="lg:col-span-1 flex items-center">
                    <span className="text-slate-500 text-sm font-semibold">#{index + 1}</span>
                  </div>

                  {/* Material */}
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
                      className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-2.5 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                    />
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
                    <label className="text-slate-400 text-xs mb-1 block lg:hidden">Unit Price *</label>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 text-xs">{getCurrencySymbol()}</span>
                      <input
                        type="number"
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(index, 'unitPrice', e.target.value)}
                        placeholder="0.00"
                        min="0"
                        step="0.01"
                        className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg pl-9 pr-2 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-green-500"
                      />
                    </div>
                  </div>

                  {/* Total */}
                  <div className="lg:col-span-2">
                    <label className="text-slate-400 text-xs mb-1 block lg:hidden">Total</label>
                    <div className="bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-green-400 font-semibold text-sm text-right">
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
            ))}
          </div>

          {/* Totals */}
          <div className="flex justify-end mt-4 pt-4 border-t border-slate-700">
            <div className="w-80 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Subtotal:</span>
                <span className="text-white font-semibold">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-slate-400">Tax (LKR):</span>
                <div className="relative w-32">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 text-xs">{getCurrencySymbol()}</span>
                  <input
                    type="number"
                    name="tax"
                    value={formData.tax}
                    onChange={handleFormChange}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    className="w-full bg-slate-900 border border-slate-600 text-white text-right rounded-lg pl-9 pr-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-green-500"
                  />
                </div>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-700">
                <span className="text-slate-300 font-semibold">Grand Total:</span>
                <span className="text-green-400 font-bold text-lg">{formatCurrency(grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Remarks */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <label className="text-slate-400 text-xs mb-1.5 block">Remarks</label>
          <textarea
            name="remarks"
            value={formData.remarks}
            onChange={handleFormChange}
            placeholder="Additional notes..."
            rows={3}
            className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 bg-green-600 hover:bg-green-500 disabled:bg-green-800 text-white font-semibold px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-green-600/20"
          >
            {loading ? <FiLoader className="animate-spin" /> : <FiSave />}
            {loading ? 'Saving...' : 'Save GRN'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('grn')}
            className="px-6 py-2.5 rounded-xl border border-slate-600 text-slate-300 hover:bg-slate-700 transition-all"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

export default GRNFormModal