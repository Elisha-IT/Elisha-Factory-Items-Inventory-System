const mongoose = require('mongoose')

const approverSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  role: { type: String, required: true },
}, { _id: false })

const levelSchema = new mongoose.Schema({
  level: { type: Number, required: true },
  name: { type: String, required: true },
  approvers: [approverSchema],
  minAmount: { type: Number, default: 0 },
  maxAmount: { type: Number, default: null },
}, { _id: false })

const moduleConfigSchema = new mongoose.Schema({
  moduleKey: {
    type: String,
    enum: ['grn', 'goods-return', 'issuing'],
    required: true,
    unique: true,
  },
  label: { type: String, required: true },
  icon: { type: String },
  color: { type: String, default: 'blue' },
  enabled: { type: Boolean, default: true },
  autoApproveBelow: { type: Number, default: 0 },
  levels: [levelSchema],
}, { timestamps: true })

const ApprovalConfig = mongoose.model('ApprovalConfig', moduleConfigSchema)

module.exports = ApprovalConfig