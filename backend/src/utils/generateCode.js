// Generate unique codes like GRN-001, ISS-001, RET-001
const generateCode = async (Model, prefix, field = 'code') => {
  const count = await Model.countDocuments()
  const number = String(count + 1).padStart(3, '0')
  return `${prefix}-${number}`
}

module.exports = generateCode