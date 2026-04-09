const { Flashcard, StudyMaterial } = require('../models');
const { Op } = require('sequelize');
const { calculateNextReview } = require('../services/srsService');

/**
 * GET /api/flashcards/review
 * Get all flashcards due for review (next_review_date <= now)
 */
const getDueFlashcards = async (req, res, next) => {
  try {
    const flashcards = await Flashcard.findAll({
      where: {
        next_review_date: { [Op.lte]: new Date() },
      },
      include: [{
        model: StudyMaterial,
        as: 'material',
        attributes: ['id', 'title', 'user_id'],
        where: { user_id: req.user.id },
      }],
      order: [['next_review_date', 'ASC']],
      limit: 50,
    });

    res.status(200).json({
      success: true,
      data: flashcards,
      meta: { total: flashcards.length },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/flashcards/material/:materialId
 * Get all flashcards for a specific material
 */
const getFlashcardsByMaterial = async (req, res, next) => {
  try {
    // Verify the material belongs to the user
    const material = await StudyMaterial.findOne({
      where: { id: req.params.materialId, user_id: req.user.id },
    });

    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found.' });
    }

    const flashcards = await Flashcard.findAll({
      where: { material_id: req.params.materialId },
      order: [['next_review_date', 'ASC']],
    });

    res.status(200).json({ success: true, data: flashcards });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/flashcards/:id/rate
 * Rate a flashcard after review → update SRS fields
 * Body: { rating: 1 | 2 | 3 }
 */
const rateFlashcard = async (req, res, next) => {
  try {
    const { rating } = req.body;

    if (!rating || ![1, 2, 3].includes(Number(rating))) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be 1 (Hard), 2 (Good), or 3 (Easy).',
      });
    }

    // Find the flashcard & verify ownership
    const flashcard = await Flashcard.findOne({
      where: { id: req.params.id },
      include: [{
        model: StudyMaterial,
        as: 'material',
        attributes: ['user_id'],
        where: { user_id: req.user.id },
      }],
    });

    if (!flashcard) {
      return res.status(404).json({ success: false, message: 'Flashcard not found.' });
    }

    // Apply SM-2 algorithm
    const updated = calculateNextReview({
      srs_interval: flashcard.srs_interval,
      srs_ease_factor: flashcard.srs_ease_factor,
      srs_repetitions: flashcard.srs_repetitions,
      rating: Number(rating),
    });

    await flashcard.update(updated);

    res.status(200).json({
      success: true,
      message: 'Flashcard rated successfully.',
      data: {
        id: flashcard.id,
        front: flashcard.front,
        back: flashcard.back,
        ...updated,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/flashcards/stats
 * Get review statistics for the logged-in user
 */
const getFlashcardStats = async (req, res, next) => {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(todayStart);
    todayEnd.setDate(todayEnd.getDate() + 1);

    // Get all user flashcards
    const allFlashcards = await Flashcard.findAll({
      include: [{
        model: StudyMaterial,
        as: 'material',
        attributes: ['user_id'],
        where: { user_id: req.user.id },
      }],
      attributes: ['id', 'srs_repetitions', 'next_review_date'],
    });

    const total = allFlashcards.length;
    const dueToday = allFlashcards.filter((f) => new Date(f.next_review_date) <= now).length;
    const mastered = allFlashcards.filter((f) => f.srs_repetitions >= 5).length;
    const learning = total - mastered;

    res.status(200).json({
      success: true,
      data: { total, dueToday, mastered, learning },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDueFlashcards,
  getFlashcardsByMaterial,
  rateFlashcard,
  getFlashcardStats,
};
