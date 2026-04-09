const { Router } = require('express');
const { authenticate } = require('../middleware/auth');
const {
  getDueFlashcards,
  getFlashcardsByMaterial,
  rateFlashcard,
  getFlashcardStats,
} = require('../controllers/flashcardController');

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/review', getDueFlashcards);
router.get('/stats', getFlashcardStats);
router.get('/material/:materialId', getFlashcardsByMaterial);
router.post('/:id/rate', rateFlashcard);

module.exports = router;
