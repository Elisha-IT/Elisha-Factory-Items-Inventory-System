const mongoose = require('mongoose')

const modulePermissionSchema = new mongoose.Schema({
  module: { type: String, required: true },
  view: { type: Boolean, default: false },
  create: { type: Boolean, default: false },
  edit: { type: Boolean, default: false },
  delete: { type: Boolean, default: false },
  approve: { type: Boolean, default: false },
  export: { type: Boolean, default: false },
}, { _id: false })

const rolePermissionSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['Admin', 'Director', 'Manager', 'Supervisor', 'Staff'],
    required: true,
    unique: true,
  },
  description: { type: String, trim: true },
  permissions: [modulePermissionSchema],
}, { timestamps: true })

const RolePermission = mongoose.model('RolePermission', rolePermissionSchema)

module.exports = RolePermission