const { Router } = require('express');
const { authenticate } = require('../middleware/auth');
const {
  browseMarketplace,
  publishMaterial,
  unpublishMaterial,
  getListingDetails,
} = require('../controllers/marketplaceController');
const {
  createOrder,
  verifyPayment,
  getMyPurchases,
  getMySales,
} = require('../controllers/paymentController');

const router = Router();

// ─── Public browse (auth still required for hasPurchased check) ──
router.get('/', authenticate, browseMarketplace);
router.get('/purchases', authenticate, getMyPurchases);
router.get('/sales', authenticate, getMySales);
router.get('/:id', authenticate, getListingDetails);

// ─── Publish / Unpublish ──────────────────────────────────────────
router.post('/publish', authenticate, publishMaterial);
router.post('/unpublish', authenticate, unpublishMaterial);

// ─── Payments ─────────────────────────────────────────────────────
router.post('/buy/create-order', authenticate, createOrder);
router.post('/buy/verify', authenticate, verifyPayment);

module.exports = router;
