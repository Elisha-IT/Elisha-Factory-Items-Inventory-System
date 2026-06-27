const CURRENCY = {
  code: 'LKR',
  symbol: 'Rs.',
  locale: 'en-LK',
  decimals: 2,
}

const round = (amount) => Math.round((parseFloat(amount) || 0) * 100) / 100

const formatCurrency = (amount) => {
  const num = parseFloat(amount) || 0
  return `${CURRENCY.symbol} ${num.toLocaleString(CURRENCY.locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

const calculateItemTotal = (quantity, unitPrice) => {
  return round((parseFloat(quantity) || 0) * (parseFloat(unitPrice) || 0))
}

const calculateGrandTotal = (items = []) => {
  return round(items.reduce((sum, i) => sum + calculateItemTotal(i.quantity, i.unitPrice), 0))
}

const isValidAmount = (amount) => {
  const num = parseFloat(amount)
  return !isNaN(num) && num >= 0 && isFinite(num)
}

module.exports = {
  CURRENCY,
  round,
  formatCurrency,
  calculateItemTotal,
  calculateGrandTotal,
  isValidAmount,
}