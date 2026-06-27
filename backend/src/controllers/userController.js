const User = require('../models/User')

// ─── @desc    Get all users ─────────────────────────────────────────────
// ─── @route   GET /api/v1/users ─────────────────────────────────────────
// ─── @access  Private/Admin ─────────────────────────────────────────────
exports.getUsers = async (req, res, next) => {
  try {
    const { search, role, status, page = 1, limit = 50 } = req.query

    // Build query
    const query = {}
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ]
    }
    if (role) query.role = role
    if (status) query.status = status

    // Pagination
    const skip = (page - 1) * limit

    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))

    const total = await User.countDocuments(query)

    res.json({
      success: true,
      count: users.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      data: users,
    })
  } catch (error) {
    next(error)
  }
}

// ─── @desc    Get single user ───────────────────────────────────────────
// ─── @route   GET /api/v1/users/:id ─────────────────────────────────────
// ─── @access  Private/Admin ─────────────────────────────────────────────
exports.getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      })
    }

    res.json({
      success: true,
      data: user,
    })
  } catch (error) {
    next(error)
  }
}

// ─── @desc    Create new user ───────────────────────────────────────────
// ─── @route   POST /api/v1/users ────────────────────────────────────────
// ─── @access  Private/Admin ─────────────────────────────────────────────
exports.createUser = async (req, res, next) => {
  try {
    const { name, username, email, password, role, status } = req.body

    // Check if user exists
    const userExists = await User.findOne({ $or: [{ email }, { username }] })
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User with this email or username already exists',
      })
    }

    const user = await User.create({
      name,
      username,
      email,
      password,
      role: role || 'Staff',
      status: status || 'Active',
    })

    res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: user,
    })
  } catch (error) {
    next(error)
  }
}

// ─── @desc    Update user ───────────────────────────────────────────────
// ─── @route   PUT /api/v1/users/:id ─────────────────────────────────────
// ─── @access  Private/Admin ─────────────────────────────────────────────
exports.updateUser = async (req, res, next) => {
  try {
    const { name, username, email, role, status, password } = req.body

    const user = await User.findById(req.params.id)
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      })
    }

    // Update fields if provided
    if (name) user.name = name
    if (username) user.username = username
    if (email) user.email = email
    if (role) user.role = role
    if (status) user.status = status
    if (password) user.password = password  // Will be hashed by pre-save hook

    const updatedUser = await user.save()

    res.json({
      success: true,
      message: 'User updated successfully',
      data: updatedUser,
    })
  } catch (error) {
    next(error)
  }
}

// ─── @desc    Delete user ───────────────────────────────────────────────
// ─── @route   DELETE /api/v1/users/:id ──────────────────────────────────
// ─── @access  Private/Admin ─────────────────────────────────────────────
exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      })
    }

    // Prevent deleting yourself
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account',
      })
    }

    await user.deleteOne()

    res.json({
      success: true,
      message: 'User deleted successfully',
    })
  } catch (error) {
    next(error)
  }
}

// ─── @desc    Get user stats ────────────────────────────────────────────
// ─── @route   GET /api/v1/users/stats ───────────────────────────────────
// ─── @access  Private/Admin ─────────────────────────────────────────────
exports.getUserStats = async (req, res, next) => {
  try {
    const total = await User.countDocuments()
    const active = await User.countDocuments({ status: 'Active' })
    const inactive = await User.countDocuments({ status: 'Inactive' })

    const roleStats = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ])

    res.json({
      success: true,
      data: {
        total,
        active,
        inactive,
        byRole: roleStats,
      },
    })
  } catch (error) {
    next(error)
  }
}