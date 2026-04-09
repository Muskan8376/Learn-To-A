const { Router } = require('express');

const router = Router();

router.get('/', (_req, res) => {
  res.json({
    success: true,
    message: 'Lecture-to-A API is running 🚀',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      materials: '/api/materials   (Phase 3)',
      flashcards: '/api/flashcards  (Phase 3)',
      marketplace: '/api/marketplace (Phase 4)',
      communities: '/api/communities (Phase 5)',
      live: '/api/live         (Phase 6)',
    },
  });
});

module.exports = router;
