import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { FiArrowLeft, FiCornerDownLeft, FiSave, FiSearch, FiLoader, FiAlertCircle } from 'react-icons/fi'
import { formatCurrency } from '../../utils/currency'
import { returnService, inventoryService } from '../../api/services'

function GoodsReturnFormModal({ onNavigate }) {
  const [grnList, setGrnList] = useState([])
  const [selectedGRN, setSelectedGRN] = useState(null)
  const [returnItems, setReturnItems] = useState([])
  const [stockLevels, setStockLevels] = useState({})
  const [returnData, setReturnData] = useState({
    returnNumber: '',
    returnDate: new Date().toISOString().split('T')[0],
    returnReason: '',
    returnedBy: '',
    remarks: '',
  })
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(true)
  const [searchGRN, setSearchGRN] = useState('')

  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    try {
      setInitialLoading(true)
      const [grnRes, numRes, inventoryRes] = await Promise.all([
        returnService.getAvailableGRNs(),
        returnService.getNextNumber(),
        inventoryService.getAll(),
      ])

      setGrnList(grnRes.data || [])
      setReturnData(prev => ({ ...prev, returnNumber: numRes.returnNumber }))

      // Build stock map for quick lookup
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
      console.error(error)
    } finally {
      setInitialLoading(false)
    }
  }

  const filteredGRN = grnList.filter(g =>
    g.grnNumber?.toLowerCase().includes(searchGRN.toLowerCase()) ||
    g.supplierName?.toLowerCase().includes(searchGRN.toLowerCase())
  )

  const handleSelectGRN = (grn) => {
    setSelectedGRN(grn)
    setReturnItems(grn.items.map(item => {
      const stockInfo = stockLevels[item.material] || { available: 0, unit: item.unit }
      return {
        grnItemId: item._id,
        material: item.material,
        materialCode: item.materialCode,
        materialName: item.materialName,
        receivedQty: item.quantity,
        availableStock: stockInfo.available,
        unit: item.unit,
        unitPrice: item.unitPrice,
        returnQty: '',
        itemReason: '',
        selected: false,
      }
    }))
  }

  const handleItemToggle = (index) => {
    const updated = [...returnItems]
    updated[index].selected = !updated[index].selected
    if (!updated[index].selected) {
      updated[index].returnQty = ''
      updated[index].itemReason = ''
    }
    setReturnItems(updated)
  }

  const handleItemChange = (index, field, value) => {
    const updated = [...returnItems]
    updated[index][field] = value
    setReturnItems(updated)
  }

  const selectedCount = returnItems.filter(i => i.selected).length
  const totalReturnValue = returnItems.reduce((sum, item) => {
    if (item.selected && item.returnQty) {
      return sum + (parseFloat(item.returnQty) * item.unitPrice)
    }
    return sum
  }, 0)

  // Check if any selected item has stock issues
  const hasStockIssues = returnItems.some(item => {
    if (!item.selected) return false
    const qty = parseInt(item.returnQty) || 0
    return qty > item.receivedQty || qty > item.availableStock
  })

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!selectedGRN) {
      toast.error('Please select a GRN!')
      return
    }

    if (selectedCount === 0) {
      toast.error('Select items to return!')
      return
    }

    if (!returnData.returnReason) {
      toast.error('Provide return reason!')
      return
    }

    if (!returnData.returnedBy) {
      toast.error('Returned by is required!')
      return
    }

    // Validate each selected item
    const selectedItems = returnItems.filter(i => i.selected)
    for (const item of selectedItems) {
      const returnQty = parseInt(item.returnQty) || 0

      if (!returnQty || returnQty <= 0) {
        toast.error(`Enter return quantity for ${item.materialName}`)
        return
      }

      // ✅ Stock validation
      if (returnQty > item.receivedQty) {
        toast.error(`Cannot return ${returnQty} of ${item.materialName}. Maximum received: ${item.receivedQty}`)
        return
      }

      if (returnQty > item.availableStock) {
        toast.error(`Cannot return ${returnQty} of ${item.materialName}. Only ${item.availableStock} ${item.unit} in stock (some may have been issued)`)
        return
      }
    }

    setLoading(true)
    try {
      const dataToSend = {
        grn: selectedGRN._id,
        returnDate: returnData.returnDate,
        returnedBy: returnData.returnedBy,
        returnReason: returnData.returnReason,
        remarks: returnData.remarks,
        items: selectedItems.map(i => ({
          grnItemId: i.grnItemId,
          returnQty: parseInt(i.returnQty),
          itemReason: i.itemReason,
        })),
      }

      await returnService.create(dataToSend)
      toast.success('Return created successfully!')
      onNavigate('goods-return')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create return')
    } finally {
      setLoading(false)
    }
  }

  if (initialLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <FiLoader className="animate-spin text-4xl text-red-400 mx-auto mb-2" />
          <p className="text-slate-400">Loading data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => onNavigate('goods-return')}
          className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all"
        >
          <FiArrowLeft className="text-xl" />
        </button>
        <div className="flex items-center gap-3">
          <div className="bg-red-600 p-2 rounded-lg">
            <FiCornerDownLeft className="text-white text-xl" />
          </div>
          <div>
            <h2 className="text-white text-xl font-bold">Create Goods Return</h2>
            <p className="text-slate-400 text-sm">Return items to supplier against GRN</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Return Info */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">
            Return Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Return Number</label>
              <input
                type="text"
                value={returnData.returnNumber}
                readOnly
                className="w-full bg-slate-900 border border-slate-700 text-slate-400 rounded-lg px-3 py-2.5 text-sm cursor-not-allowed font-mono"
              />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Return Date *</label>
              <input
                type="date"
                value={returnData.returnDate}
                onChange={(e) => setReturnData({ ...returnData, returnDate: e.target.value })}
                className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Returned By *</label>
              <input
                type="text"
                value={returnData.returnedBy}
                onChange={(e) => setReturnData({ ...returnData, returnedBy: e.target.value })}
                placeholder="Enter name"
                className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="text-slate-400 text-xs mb-1.5 block">Return Reason *</label>
              <select
                value={returnData.returnReason}
                onChange={(e) => setReturnData({ ...returnData, returnReason: e.target.value })}
                className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="">Select Reason</option>
                <option>Damaged Goods</option>
                <option>Wrong Items</option>
                <option>Quality Issues</option>
                <option>Excess Stock</option>
                <option>Expired Items</option>
                <option>Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* Select GRN */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <h3 className="text-slate-300 font-semibold mb-4 text-sm uppercase tracking-wide">
            Select GRN Reference
          </h3>
          <div className="relative mb-4">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search GRN..."
              value={searchGRN}
              onChange={(e) => setSearchGRN(e.target.value)}
              className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          {filteredGRN.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <p>No GRNs available</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {filteredGRN.map(grn => (
                <button
                  key={grn._id}
                  type="button"
                  onClick={() => handleSelectGRN(grn)}
                  className={`text-left p-4 rounded-lg border transition-all ${
                    selectedGRN?._id === grn._id
                      ? 'bg-red-600/20 border-red-500/50 ring-1 ring-red-500/30'
                      : 'bg-slate-900/50 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  <p className="text-white font-semibold text-sm font-mono">{grn.grnNumber}</p>
                  <p className="text-slate-400 text-xs mt-1">{grn.supplierName}</p>
                  <p className="text-slate-500 text-xs">
                    {new Date(grn.receivedDate).toLocaleDateString()} • {grn.items?.length || 0} items
                  </p>
                  <p className="text-green-400 text-xs font-semibold mt-1">{formatCurrency(grn.total)}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Stock Issues Warning */}
        {selectedGRN && hasStockIssues && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
            <FiAlertCircle className="text-red-400 text-xl shrink-0 mt-0.5" />
            <div>
              <p className="text-red-300 font-semibold text-sm">Stock Issues Detected</p>
              <p className="text-slate-400 text-xs mt-1">
                Some items exceed available stock. Items may have been issued already. Please adjust quantities.
              </p>
            </div>
          </div>
        )}

        {/* Return Items */}
        {selectedGRN && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-slate-300 font-semibold text-sm uppercase tracking-wide">
                Items from {selectedGRN.grnNumber}
              </h3>
              <span className="text-blue-400 text-xs bg-blue-600/20 px-2 py-1 rounded-lg">
                {selectedCount} selected
              </span>
            </div>

            <div className="space-y-3">
              {returnItems.map((item, index) => {
                const returnQty = parseInt(item.returnQty) || 0
                const isOverReceived = returnQty > item.receivedQty
                const isOverStock = returnQty > item.availableStock
                const isOutOfStock = item.availableStock === 0

                return (
                  <div
                    key={index}
                    className={`p-4 rounded-lg border transition-all ${
                      item.selected
                        ? isOverReceived || isOverStock
                          ? 'bg-red-500/10 border-red-500/50'
                          : 'bg-red-500/10 border-red-500/30'
                        : 'bg-slate-900/50 border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        onChange={() => handleItemToggle(index)}
                        disabled={isOutOfStock}
                        className="w-4 h-4 mt-1 rounded border-slate-600 bg-slate-700 text-red-600 focus:ring-red-500 disabled:opacity-40 disabled:cursor-not-allowed"
                      />

                      <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3">
                        {/* Item Info */}
                        <div>
                          <p className="text-orange-400 font-mono text-xs">{item.materialCode}</p>
                          <p className="text-white text-sm font-medium">{item.materialName}</p>
                          <p className="text-slate-500 text-xs mt-1">
                            Received: <span className="text-slate-300 font-semibold">{item.receivedQty} {item.unit}</span>
                          </p>
                          <p className={`text-xs flex items-center gap-1 mt-0.5 ${
                            item.availableStock === 0 ? 'text-red-400' :
                            item.availableStock <= 10 ? 'text-yellow-400' :
                            'text-green-400'
                          }`}>
                            📦 In Stock: <span className="font-semibold">{item.availableStock} {item.unit}</span>
                            {isOutOfStock && <span className="text-red-400 ml-1">(Out of stock)</span>}
                          </p>
                          <p className="text-slate-500 text-xs">
                            @ {formatCurrency(item.unitPrice)}/unit
                          </p>
                        </div>

                        {/* Return Quantity */}
                        <div>
                          <label className="text-slate-400 text-xs mb-1 block">Return Qty</label>
                          <input
                            type="number"
                            value={item.returnQty}
                            onChange={(e) => handleItemChange(index, 'returnQty', e.target.value)}
                            disabled={!item.selected || isOutOfStock}
                            min="1"
                            max={Math.min(item.receivedQty, item.availableStock)}
                            placeholder="0"
                            className={`w-full bg-slate-900 border text-white placeholder-slate-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 disabled:opacity-40 disabled:cursor-not-allowed ${
                              isOverReceived || isOverStock
                                ? 'border-red-500 focus:ring-red-500'
                                : 'border-slate-600 focus:ring-red-500'
                            }`}
                          />
                          {/* Error Messages */}
                          {item.selected && isOverReceived && (
                            <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
                              <FiAlertCircle size={10} />
                              Exceeds received qty!
                            </p>
                          )}
                          {item.selected && !isOverReceived && isOverStock && (
                            <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
                              <FiAlertCircle size={10} />
                              Only {item.availableStock} in stock
                            </p>
                          )}
                          {isOutOfStock && (
                            <p className="text-red-400 text-xs mt-1">⚠️ Cannot return - out of stock</p>
                          )}
                          {item.selected && !isOverReceived && !isOverStock && returnQty > 0 && (
                            <p className="text-green-400 text-xs mt-1">✓ Valid quantity</p>
                          )}
                        </div>

                        {/* Item Reason */}
                        <div>
                          <label className="text-slate-400 text-xs mb-1 block">Item Reason</label>
                          <input
                            type="text"
                            value={item.itemReason}
                            onChange={(e) => handleItemChange(index, 'itemReason', e.target.value)}
                            disabled={!item.selected}
                            placeholder="Reason"
                            className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-red-500 disabled:opacity-40"
                          />
                        </div>

                        {/* Value */}
                        <div className="flex items-end">
                          <div className="text-right w-full">
                            <p className="text-slate-400 text-xs">Return Value</p>
                            <p className="text-red-400 font-semibold">
                              {item.selected && item.returnQty
                                ? formatCurrency(parseFloat(item.returnQty) * item.unitPrice)
                                : formatCurrency(0)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Total */}
            <div className="flex justify-end mt-4 pt-4 border-t border-slate-700">
              <div className="bg-slate-900 rounded-lg px-5 py-3 text-right">
                <p className="text-slate-400 text-xs">Total Return Value</p>
                <p className="text-red-400 font-bold text-xl">{formatCurrency(totalReturnValue)}</p>
              </div>
            </div>
          </div>
        )}

        {/* Remarks */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <label className="text-slate-400 text-xs mb-1.5 block">Remarks</label>
          <textarea
            value={returnData.remarks}
            onChange={(e) => setReturnData({ ...returnData, remarks: e.target.value })}
            placeholder="Additional notes..."
            rows={3}
            className="w-full bg-slate-900 border border-slate-600 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading || hasStockIssues || !selectedGRN || selectedCount === 0}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-500 disabled:bg-red-800 disabled:cursor-not-allowed text-white font-semibold px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-red-600/20"
          >
            {loading ? <FiLoader className="animate-spin" /> : <FiSave />}
            {loading ? 'Processing...' : 'Submit Return'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('goods-return')}
            className="px-6 py-2.5 rounded-xl border border-slate-600 text-slate-300 hover:bg-slate-700 transition-all"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}

export default GoodsReturnFormModal