const Material = require('../models/Material')

// ─── Auto-generate material code ─────────────────────────────────────────
const generateMaterialCode = async () => {
  const count = await Material.countDocuments()
  const number = String(count + 1).padStart(3, '0')
  return `MAT-${number}`
}

// @desc    Get all materials
// @route   GET /api/v1/materials
exports.getMaterials = async (req, res, next) => {
  try {
    const { search, category, status } = req.query

    const query = {}
    if (search) {
      query.$or = [
        { code: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ]
    }
    if (category) query.category = category
    if (status) query.status = status

    const materials = await Material.find(query).sort({ createdAt: -1 })

    res.json({
      success: true,
      count: materials.length,
      data: materials,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get single material
// @route   GET /api/v1/materials/:id
exports.getMaterialById = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id)

    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found' })
    }

    res.json({ success: true, data: material })
  } catch (error) {
    next(error)
  }
}

// @desc    Create material
// @route   POST /api/v1/materials
exports.createMaterial = async (req, res, next) => {
  try {
    // Auto-generate code if not provided
    let code = req.body.code
    if (!code) {
      code = await generateMaterialCode()
    }

    // Check if code exists
    const exists = await Material.findOne({ code: code.toUpperCase() })
    if (exists) {
      return res.status(400).json({
        success: false,
        message: 'Material with this code already exists',
      })
    }

    const material = await Material.create({
      ...req.body,
      code: code.toUpperCase(),
      createdBy: req.user._id,
    })

    res.status(201).json({
      success: true,
      message: 'Material created successfully',
      data: material,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Update material
// @route   PUT /api/v1/materials/:id
exports.updateMaterial = async (req, res, next) => {
  try {
    const material = await Material.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    )

    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found' })
    }

    res.json({
      success: true,
      message: 'Material updated successfully',
      data: material,
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Delete material
// @route   DELETE /api/v1/materials/:id
exports.deleteMaterial = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id)

    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found' })
    }

    await material.deleteOne()

    res.json({
      success: true,
      message: 'Material deleted successfully',
    })
  } catch (error) {
    next(error)
  }
}

// @desc    Get next code
// @route   GET /api/v1/materials/next-code
exports.getNextCode = async (req, res, next) => {
  try {
    const code = await generateMaterialCode()
    res.json({ success: true, data: { code } })
  } catch (error) {
    next(error)
  }
}