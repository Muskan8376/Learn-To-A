const crypto = require('crypto');
const { Transaction, StudyMaterial, User } = require('../models');

/**
 * Initialize Razorpay (or mock if keys not configured)
 */
let razorpay = null;
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  const Razorpay = require('razorpay');
  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
  console.log('✅  Razorpay initialized (real mode)');
} else {
  console.log('⚠️  Razorpay keys not set — using mock payment mode');
}

/**
 * POST /api/payments/create-order
 * Create a Razorpay order (or mock order) for purchasing a material
 */
const createOrder = async (req, res, next) => {
  try {
    const { materialId } = req.body;

    if (!materialId) {
      return res.status(400).json({ success: false, message: 'Material ID is required.' });
    }

    // Fetch the material
    const material = await StudyMaterial.findOne({
      where: { id: materialId, is_public: true },
    });

    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found on marketplace.' });
    }

    // Can't buy your own material
    if (material.user_id === req.user.id) {
      return res.status(400).json({ success: false, message: "You can't purchase your own material." });
    }

    // Check if already purchased
    const existing = await Transaction.findOne({
      where: { buyer_id: req.user.id, material_id: materialId, status: 'success' },
    });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You have already purchased this material.' });
    }

    const amountInr = parseFloat(material.price_inr);

    // Free materials — instant "purchase"
    if (amountInr === 0) {
      const txn = await Transaction.create({
        buyer_id: req.user.id,
        seller_id: material.user_id,
        material_id: materialId,
        amount_inr: 0,
        platform_fee_inr: 0,
        status: 'success',
      });

      await material.increment('download_count');

      return res.status(200).json({
        success: true,
        message: 'Free material added to your library!',
        data: { transaction_id: txn.id, free: true },
      });
    }

    const amountPaise = Math.round(amountInr * 100);
    const platformFee = Math.round(amountInr * 0.20 * 100) / 100; // 20% fee

    if (razorpay) {
      // ── Real Razorpay Order ─────────────────────
      const order = await razorpay.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: `lta_${materialId.substring(0, 8)}_${Date.now()}`,
        notes: {
          material_id: materialId,
          buyer_id: req.user.id,
          seller_id: material.user_id,
        },
      });

      // Save pending transaction
      await Transaction.create({
        buyer_id: req.user.id,
        seller_id: material.user_id,
        material_id: materialId,
        razorpay_order_id: order.id,
        amount_inr: amountInr,
        platform_fee_inr: platformFee,
        status: 'pending',
      });

      return res.status(200).json({
        success: true,
        data: {
          order_id: order.id,
          amount: amountPaise,
          currency: 'INR',
          key_id: process.env.RAZORPAY_KEY_ID,
          material_title: material.title,
        },
      });
    } else {
      // ── Mock Payment (no Razorpay keys) ─────────
      const mockOrderId = `mock_order_${Date.now()}`;

      const txn = await Transaction.create({
        buyer_id: req.user.id,
        seller_id: material.user_id,
        material_id: materialId,
        razorpay_order_id: mockOrderId,
        amount_inr: amountInr,
        platform_fee_inr: platformFee,
        status: 'success', // auto-success in mock mode
      });

      await material.increment('download_count');

      return res.status(200).json({
        success: true,
        message: `Mock payment successful! ₹${amountInr} (mock mode — no real charge)`,
        data: {
          transaction_id: txn.id,
          mock: true,
          order_id: mockOrderId,
        },
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/verify
 * Verify a Razorpay payment signature (real mode only)
 */
const verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Missing payment details.' });
    }

    // Verify signature
    const generatedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (generatedSignature !== razorpay_signature) {
      // Mark transaction as failed
      await Transaction.update(
        { status: 'failed' },
        { where: { razorpay_order_id } }
      );
      return res.status(400).json({ success: false, message: 'Payment verification failed.' });
    }

    // Update transaction to success
    const txn = await Transaction.findOne({ where: { razorpay_order_id } });
    if (!txn) {
      return res.status(404).json({ success: false, message: 'Transaction not found.' });
    }

    await txn.update({
      razorpay_payment_id,
      razorpay_signature,
      status: 'success',
    });

    // Increment download count
    await StudyMaterial.increment('download_count', {
      where: { id: txn.material_id },
    });

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully!',
      data: { transaction_id: txn.id },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/payments/my-purchases
 * Get all purchases by the logged-in user
 */
const getMyPurchases = async (req, res, next) => {
  try {
    const purchases = await Transaction.findAll({
      where: { buyer_id: req.user.id, status: 'success' },
      include: [{
        model: StudyMaterial,
        as: 'material',
        attributes: ['id', 'title', 'file_type', 'ai_summary', 'file_url'],
        include: [{ model: User, as: 'author', attributes: ['id', 'name'] }],
      }],
      order: [['created_at', 'DESC']],
    });

    res.status(200).json({ success: true, data: purchases });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/payments/my-sales
 * Get all sales (earnings) for the logged-in user
 */
const getMySales = async (req, res, next) => {
  try {
    const sales = await Transaction.findAll({
      where: { seller_id: req.user.id, status: 'success' },
      include: [{
        model: StudyMaterial,
        as: 'material',
        attributes: ['id', 'title'],
      }, {
        model: User,
        as: 'buyer',
        attributes: ['id', 'name'],
      }],
      order: [['created_at', 'DESC']],
    });

    // Calculate totals
    const totalEarnings = sales.reduce((sum, s) => sum + parseFloat(s.amount_inr) - parseFloat(s.platform_fee_inr), 0);
    const totalSales = sales.length;

    res.status(200).json({
      success: true,
      data: sales,
      meta: {
        totalEarnings: totalEarnings.toFixed(2),
        totalSales,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  verifyPayment,
  getMyPurchases,
  getMySales,
};
