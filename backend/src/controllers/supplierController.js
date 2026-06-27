const Supplier = require('../models/Supplier')

// @desc    Get all suppliers
// @route   GET /api/v1/suppliers
exports.getSuppliers = async (req, res, next) => {
  try {
    const { search, category, status } = req.query

    const query = {}
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { contact: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ]
    }
    if (category) query.category = category
    if (status) query.status = status

    const suppliers = await Supplier.find(query).sort({ createdAt: -1 })

    res.json({
      success: true,
      count: suppliers.length,
      data: suppliers,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get single supplier
// @route   GET /api/v1/suppliers/:id
exports.getSupplierById = async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id)

    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found' })
    }

    res.json({ success: true, data: supplier })
  } catch (error) {
    next(error)
  }
}

// @desc    Create supplier
// @route   POST /api/v1/suppliers
exports.createSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.create({
      ...req.body,
      createdBy: req.user._id,
    })

    res.status(201).json({
      success: true,
      message: 'Supplier created successfully',
      data: supplier,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Update supplier
// @route   PUT /api/v1/suppliers/:id
exports.updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )

    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found' })
    }

    res.json({
      success: true,
      message: 'Supplier updated successfully',
      data: supplier,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Delete supplier
// @route   DELETE /api/v1/suppliers/:id
exports.deleteSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findById(req.params.id)

    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier not found' })
    }

    await supplier.deleteOne()

    res.json({
      success: true,
      message: 'Supplier deleted successfully',
    })
  } catch (error) {
    next(error)
  }
}