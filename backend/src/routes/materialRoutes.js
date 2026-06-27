const express = require('express')
const router = express.Router()
const {
  getMaterials,
  getMaterialById,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  getNextCode,
} = require('../controllers/materialController')
const { protect } = require('../middleware/authMiddleware')

router.use(protect)

router.get('/next-code', getNextCode)
router.get('/', getMaterials)
router.post('/', createMaterial)
router.get('/:id', getMaterialById)
router.put('/:id', updateMaterial)
router.delete('/:id', deleteMaterial)

module.exports = router