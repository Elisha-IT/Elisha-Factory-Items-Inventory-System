const jwt = require('jsonwebtoken')
const { JWT_SECRET } = require('../config/env')
const User = require('../models/User')

const protect = async (req, res, next) => {
  let token

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1]
      const decoded = jwt.verify(token, JWT_SECRET)
      req.user = await User.findById(decoded.id).select('-password')

      if (!req.user) {
        return res.status(401).json({ success: false, message: 'User not found' })
      }

      next()
    } catch (error) {
      return res.status(401).json({ success: false, message: 'Not authorized, token failed' })
    }
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' })
  }
}

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' not authorized for this action`,
      })
    }
    next()
  }
}

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'Admin') {
    next()
  } else {
    return res.status(403).json({ success: false, message: 'Admin access required' })
  }
}

module.exports = { protect, authorize, adminOnly }