const mongoose = require('mongoose')

const materialSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Material code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Material name is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: [
  'All',
   'Blouse',
  'Cargo Pant',
  'Cargo Short',
  'Dangaree',
  'Frock',
  'Skirt',
  'Hot Short',
  'Cinen Pant',
  'Denim Pant',
  'Denim Short',
  'Children Item',
  'Swimming Item',
  'Shirt',
  'Jacket',
  'Shocks',
  'other'
],
      required: [true, 'Category is required'],
    },
    unit: {
      type: String,
      enum: ['pcs', 'kg', 'ltr', 'box', 'set', 'mtr', 'roll', 'pair'],
      required: [true, 'Unit is required'],
    },
    reorderLevel: {
      type: Number,
      default: 0,
      min: 0,
    },
    description: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive'],
      default: 'Active',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
)

const Material = mongoose.model('Material', materialSchema)

module.exports = Material