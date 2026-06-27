const mongoose = require('mongoose')

const issuingItemSchema = new mongoose.Schema(
  {
    material: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true },
    materialCode: { type: String, required: true },
    materialName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unit: { type: String, required: true },
    unitPrice: { type: Number, default: 0, min: 0 },
    total: { type: Number, default: 0, min: 0 },
  },
  { _id: true }
)

// ─── Initial Payment Sub-Schema (at issuing creation) ────────────────────
const initialPaymentSchema = new mongoose.Schema(
  {
    paymentMethod: {
      type: String,
      enum: ['Cash', 'Card', 'Bank Transfer', 'Cheque', 'Credit'],
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },

    // For Cheque
    chequeNumber: { type: String, trim: true },
    chequeDate: { type: Date },
    bankName: { type: String, trim: true },

    // For Card/Bank Transfer
    referenceNumber: { type: String, trim: true },

    // Status
    status: {
      type: String,
      enum: ['Cleared', 'Pending', 'Bounced'],
      default: 'Cleared',
    },

    notes: { type: String, trim: true },
  },
  { _id: true, timestamps: true }
)

// ─── Receivable Payment Sub-Schema (added later) ─────────────────────────
const receivablePaymentSchema = new mongoose.Schema(
  {
    paymentDate: { type: Date, required: true, default: Date.now },
    amount: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ['Cash', 'Card', 'Bank Transfer', 'Cheque', 'Online'],
      required: true,
    },

    chequeNumber: { type: String, trim: true },
    chequeDate: { type: Date },
    bankName: { type: String, trim: true },
    referenceNumber: { type: String, trim: true },

    proofUrl: { type: String, trim: true },
    proofFileName: { type: String, trim: true },
    notes: { type: String, trim: true },

    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    receivedByName: { type: String, required: true },
  },
  { _id: true, timestamps: true }
)

const issuingSchema = new mongoose.Schema(
  {
    issueNumber: { type: String, required: true, unique: true, uppercase: true },
    issueDate: { type: Date, required: true, default: Date.now },

    issueType: {
      type: String,
      enum: ['Internal', 'Customer'],
      required: true,
      default: 'Internal',
    },

    // Internal fields
    department: {
      type: String,
      enum: ['Production', 'Sales', 'Marketing', 'IT', 'HR', 'Finance', 'Operations', 'Warehouse', 'Quality Control', 'Other'],
      required: function() { return this.issueType === 'Internal' }
    },
    issuedTo: {
      type: String,
      trim: true,
      required: function() { return this.issueType === 'Internal' }
    },

    // Customer fields
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: function() { return this.issueType === 'Customer' }
    },
    customerName: {
      type: String,
      required: function() { return this.issueType === 'Customer' }
    },
    invoiceNumber: { type: String, trim: true },
    dueDate: { type: Date },

    // ─── MULTI PAYMENT SYSTEM ─────────────────────────────────────────
    initialPayments: [initialPaymentSchema],    // Paid at issuing time
    receivablePayments: [receivablePaymentSchema],  // Added later

    // Auto-calculated amounts
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Partial', 'Paid'],
      default: 'Pending',
    },
    amountPaid: { type: Number, default: 0, min: 0 },        // Cleared payments only
    amountPending: { type: Number, default: 0, min: 0 },     // Cheques pending
    amountReceivable: { type: Number, default: 0, min: 0 },  // Goes to receivables
    balanceAmount: { type: Number, default: 0, min: 0 },     // Remaining

    // Common Fields
    purpose: { type: String, trim: true },
    authorizedBy: { type: String, trim: true },
    items: {
      type: [issuingItemSchema],
      validate: {
        validator: function (items) { return items && items.length > 0 },
        message: 'At least one item is required',
      },
    },
    subtotal: { type: Number, default: 0, min: 0 },
    tax: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    total: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'LKR' },
    remarks: { type: String, trim: true },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Completed'],
      default: 'Pending',
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
  },
  { timestamps: true }
)

// ─── Auto-calculate payment amounts on save ──────────────────────────────
issuingSchema.pre('save', function(next) {
  if (this.issueType === 'Customer') {
    // Calculate from initial payments (immediate methods only)
    const immediatePaymentMethods = ['Cash', 'Card']
    const pendingMethods = ['Cheque']
    const receivableMethods = ['Bank Transfer', 'Credit']

    let cleared = 0
    let pending = 0
    let receivable = 0

    // Process initial payments
    if (this.initialPayments && this.initialPayments.length > 0) {
      this.initialPayments.forEach(p => {
        if (immediatePaymentMethods.includes(p.paymentMethod)) {
          cleared += p.amount
        } else if (pendingMethods.includes(p.paymentMethod)) {
          if (p.status === 'Cleared') cleared += p.amount
          else if (p.status === 'Pending') pending += p.amount
        } else if (receivableMethods.includes(p.paymentMethod)) {
          receivable += p.amount
        }
      })
    }

    // Process receivable payments (all are cleared)
    if (this.receivablePayments && this.receivablePayments.length > 0) {
      this.receivablePayments.forEach(p => {
        cleared += p.amount
      })

      // Reduce from receivable amount
      const receivablePaid = this.receivablePayments.reduce((s, p) => s + p.amount, 0)
      receivable = Math.max(0, receivable - receivablePaid)
    }

    this.amountPaid = Math.round(cleared * 100) / 100
    this.amountPending = Math.round(pending * 100) / 100
    this.amountReceivable = Math.round(receivable * 100) / 100
    this.balanceAmount = Math.max(0, this.total - this.amountPaid - this.amountPending - this.amountReceivable)

    // Update status
    if (this.amountPaid >= this.total) {
      this.paymentStatus = 'Paid'
    } else if (this.amountPaid > 0 || this.amountPending > 0 || this.amountReceivable > 0) {
      this.paymentStatus = 'Partial'
    } else {
      this.paymentStatus = 'Pending'
    }
  }
  next()
})

const Issuing = mongoose.model('Issuing', issuingSchema)

module.exports = Issuing