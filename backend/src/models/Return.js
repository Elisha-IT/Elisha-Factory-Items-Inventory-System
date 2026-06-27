const mongoose = require('mongoose')

const returnItemSchema = new mongoose.Schema(
  {
    material: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Material',
      required: true,
    },
    materialCode: { type: String, required: true },
    materialName: { type: String, required: true },
    receivedQty: { type: Number, required: true, min: 0 },
    returnQty: { type: Number, required: true, min: 1 },
    unit: { type: String, required: true },
    unitPrice: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    itemReason: { type: String, trim: true },
  },
  { _id: true }
)

const returnSchema = new mongoose.Schema(
  {
    returnNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
    },
    returnDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    grn: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GRN',
      required: [true, 'GRN reference is required'],
    },
    grnNumber: { type: String, required: true },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
      required: true,
    },
    supplierName: { type: String, required: true },
    returnedBy: {
      type: String,
      required: [true, 'Returned by is required'],
      trim: true,
    },
    returnReason: {
      type: String,
      enum: ['Damaged Goods', 'Wrong Items', 'Quality Issues', 'Excess Stock', 'Expired Items', 'Other'],
      required: [true, 'Return reason is required'],
    },
    items: {
      type: [returnItemSchema],
      validate: {
        validator: function (items) { return items && items.length > 0 },
        message: 'At least one item is required',
      },
    },
    subtotal: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'LKR' },
    remarks: { type: String, trim: true },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Completed'],
      default: 'Pending',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: { type: Date },
  },
  { timestamps: true }
)

const Return = mongoose.model('Return', returnSchema)

module.exports = Return