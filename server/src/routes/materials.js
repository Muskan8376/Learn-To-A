const { Router } = require('express');
const { authenticate } = require('../middleware/auth');
const upload = require('../config/multer');
const {
  uploadMaterial,
  getMyMaterials,
  getMaterialById,
  getMaterialStatus,
  deleteMaterial,
} = require('../controllers/materialController');

const router = Router();

// All routes require authentication
router.use(authenticate);

router.post('/upload', upload.single('file'), uploadMaterial);
router.get('/', getMyMaterials);
router.get('/:id', getMaterialById);
router.get('/:id/status', getMaterialStatus);
router.delete('/:id', deleteMaterial);

module.exports = router;
