const { StudyMaterial, User, Transaction } = require('../models');
const { Op } = require('sequelize');

/**
 * GET     /api/marketplace
 * Browse all public materials (with search + filters)
 */
const browseMarketplace = async (req, res, next) => {
  try {
    const { search, sort = 'newest', page = 1, limit = 12 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    const where = {
      is_public: true,
      processing_status: 'completed',
    };

    if (search) {
      where.title = { [Op.like]: `%${search}%` };
    }

    // Sort options
    let order;
    switch (sort) {
      case 'price_low':  order = [['price_inr', 'ASC']]; break;
      case 'price_high': order = [['price_inr', 'DESC']]; break;
      case 'popular':    order = [['download_count', 'DESC']]; break;
      default:           order = [['created_at', 'DESC']]; break;
    }

    const { count, rows } = await StudyMaterial.findAndCountAll({
      where,
      order,
      limit: parseInt(limit),
      offset,
      attributes: { exclude: ['extracted_text', 'file_url'] },
      include: [{
        model: User,
        as: 'author',
        attributes: ['id', 'name', 'avatar_url'],
      }],
    });

    // Check which materials the current user has purchased
    const materialIds = rows.map((r) => r.id);
    let purchasedSet = new Set();
    if (req.user && materialIds.length > 0) {
      const purchased = await Transaction.findAll({
        where: {
          buyer_id: req.user.id,
          material_id: { [Op.in]: materialIds },
          status: 'success',
        },
        attributes: ['material_id'],
      });
      purchasedSet = new Set(purchased.map((p) => p.material_id));
    }

    const data = rows.map((r) => ({
      ...r.toJSON(),
      hasPurchased: purchasedSet.has(r.id),
    }));

    res.status(200).json({
      success: true,
      data,
      meta: {
        total: count,
        page: parseInt(page),
        pages: Math.ceil(count / parseInt(limit)),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/marketplace/publish
 * Publish a completed material to the marketplace
 */
const publishMaterial = async (req, res, next) => {
  try {
    const { materialId, price, priceInr } = req.body;

    if (!materialId) {
      return res.status(400).json({ success: false, message: 'Material ID is required.' });
    }

    const finalPrice = parseFloat(priceInr ?? price) || 0;
    if (finalPrice < 0) {
      return res.status(400).json({ success: false, message: 'Price cannot be negative.' });
    }

    const material = await StudyMaterial.findOne({
      where: { id: materialId, user_id: req.user.id },
    });

    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found.' });
    }

    if (material.processing_status !== 'completed') {
      return res.status(400).json({ success: false, message: 'Only completed materials can be published.' });
    }

    await material.update({
      is_public: true,
      price_inr: finalPrice,
    });

    res.status(200).json({
      success: true,
      message: 'Material published to marketplace!',
      data: {
        id: material.id,
        title: material.title,
        is_public: true,
        price_inr: finalPrice,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/marketplace/unpublish
 * Remove a material from the marketplace
 */
const unpublishMaterial = async (req, res, next) => {
  try {
    const { materialId } = req.body;

    const material = await StudyMaterial.findOne({
      where: { id: materialId, user_id: req.user.id },
    });

    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found.' });
    }

    await material.update({ is_public: false, price_inr: 0 });

    res.status(200).json({ success: true, message: 'Material removed from marketplace.' });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/marketplace/:id
 * Get a single marketplace listing details
 */
const getListingDetails = async (req, res, next) => {
  try {
    const material = await StudyMaterial.findOne({
      where: { id: req.params.id, is_public: true },
      attributes: { exclude: ['extracted_text', 'file_url'] },
      include: [{
        model: User,
        as: 'author',
        attributes: ['id', 'name', 'avatar_url'],
      }],
    });

    if (!material) {
      return res.status(404).json({ success: false, message: 'Listing not found.' });
    }

    // Check if the current user already purchased this
    let hasPurchased = false;
    if (req.user) {
      const existing = await Transaction.findOne({
        where: {
          buyer_id: req.user.id,
          material_id: material.id,
          status: 'success',
        },
      });
      hasPurchased = !!existing;
    }

    res.status(200).json({
      success: true,
      data: { ...material.toJSON(), hasPurchased },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  browseMarketplace,
  publishMaterial,
  unpublishMaterial,
  getListingDetails,
};
