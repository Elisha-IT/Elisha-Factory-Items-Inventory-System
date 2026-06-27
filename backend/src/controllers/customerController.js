const Customer = require('../models/Customer')

// @desc    Get all customers
// @route   GET /api/v1/customers
exports.getCustomers = async (req, res, next) => {
  try {
    const { search, type, status } = req.query

    const query = {}
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { contact: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ]
    }
    if (type) query.type = type
    if (status) query.status = status

    const customers = await Customer.find(query).sort({ createdAt: -1 })

    res.json({
      success: true,
      count: customers.length,
      data: customers,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get single customer
// @route   GET /api/v1/customers/:id
exports.getCustomerById = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id)

    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' })
    }

    res.json({ success: true, data: customer })
  } catch (error) {
    next(error)
  }
}

// @desc    Create customer
// @route   POST /api/v1/customers
exports.createCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.create({
      ...req.body,
      createdBy: req.user._id,
    })

    res.status(201).json({
      success: true,
      message: 'Customer created successfully',
      data: customer,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Update customer
// @route   PUT /api/v1/customers/:id
exports.updateCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )

    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' })
    }

    res.json({
      success: true,
      message: 'Customer updated successfully',
      data: customer,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Delete customer
// @route   DELETE /api/v1/customers/:id
exports.deleteCustomer = async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id)

    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' })
    }

    await customer.deleteOne()

    res.json({
      success: true,
      message: 'Customer deleted successfully',
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get customer stats
// @route   GET /api/v1/customers/stats
exports.getCustomerStats = async (req, res, next) => {
  try {
    const total = await Customer.countDocuments()
    const active = await Customer.countDocuments({ status: 'Active' })
    const corporate = await Customer.countDocuments({ type: 'Corporate' })

    // Sum total credit limits
    const creditStats = await Customer.aggregate([
      { $group: { _id: null, totalCredit: { $sum: '$creditLimit' } } },
    ])
    const totalCredit = creditStats[0]?.totalCredit || 0

    res.json({
      success: true,
      data: { total, active, corporate, totalCredit },
    })
  } catch (error) {
    next(error)
  }
}