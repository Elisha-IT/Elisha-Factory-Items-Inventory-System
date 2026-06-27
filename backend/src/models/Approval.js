const mongoose = require('mongoose')

const historyEntrySchema = new mongoose.Schema({
  level: { type: Number, required: true },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Pending',
  },
  approver: { type: String },
  approverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  time: { type: Date },
  remarks: { type: String, trim: true },
}, { _id: true })

const approvalSchema = new mongoose.Schema({
  // Reference to the actual document
  documentType: {
    type: String,
    enum: ['GRN', 'Return', 'Issuing'],
    required: true,
  },
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'documentType',
  },
  documentNumber: { type: String, required: true },

  module: {
    type: String,
    enum: ['grn', 'goods-return', 'issuing'],
    required: true,
  },

  // Submission info
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  submittedByName: { type: String, required: true },

  // Display info
  partyName: { type: String },
  amount: { type: Number, default: 0 },
  itemsCount: { type: Number, default: 0 },

  // Approval workflow
  currentLevel: { type: Number, default: 1 },
  totalLevels: { type: Number, required: true },
  levelName: { type: String },
  currentApproverIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  currentApproverRoles: [{ type: String }],

  // Status
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Pending',
  },
  urgency: {
    type: String,
    enum: ['Low', 'Medium', 'High'],
    default: 'Medium',
  },

  // History
  history: [historyEntrySchema],

  // Final action
  completedAt: { type: Date },
  completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  completedByName: { type: String },
  finalRemarks: { type: String, trim: true },
}, { timestamps: true })

const Approval = mongoose.model('Approval', approvalSchema)

module.exports = Approval