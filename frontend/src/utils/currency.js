// ╔══════════════════════════════════════════════════════════════════════╗
// ║  💰 FRONTEND CURRENCY UTILITY - DISPLAY ONLY                       ║
// ╚══════════════════════════════════════════════════════════════════════╝

export const CURRENCY = {
  code: 'LKR',
  symbol: 'Rs.',
  name: 'Sri Lankan Rupee',
  locale: 'en-LK',
  decimals: 2,
  symbolPosition: 'before',
}

// Format for display: 1500.50 → "Rs. 1,500.50"
export const formatCurrency = (amount, options = {}) => {
  const { showSymbol = true, decimals = CURRENCY.decimals, compact = false } = options
  if (amount === null || amount === undefined || isNaN(amount)) {
    return showSymbol ? `${CURRENCY.symbol} 0.00` : '0.00'
  }
  const num = parseFloat(amount)
  if (compact && Math.abs(num) >= 1000) {
    let formatted
    if (Math.abs(num) >= 10000000) formatted = (num / 10000000).toFixed(1) + ' Cr'
    else if (Math.abs(num) >= 100000) formatted = (num / 100000).toFixed(1) + ' L'
    else formatted = (num / 1000).toFixed(1) + ' K'
    return showSymbol ? `${CURRENCY.symbol} ${formatted}` : formatted
  }
  const formatted = num.toLocaleString(CURRENCY.locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
  return showSymbol ? `${CURRENCY.symbol} ${formatted}` : formatted
}

export const formatCompact = (amount) => formatCurrency(amount, { compact: true })
export const formatNumber = (amount, decimals = 2) => formatCurrency(amount, { showSymbol: false, decimals })
export const parseCurrency = (str) => {
  if (typeof str === 'number') return str
  if (!str) return 0
  return parseFloat(str.toString().replace(/[^\d.-]/g, '')) || 0
}
export const getCurrencySymbol = () => CURRENCY.symbol
export const getCurrencyCode = () => CURRENCY.code