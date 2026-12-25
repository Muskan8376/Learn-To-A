const { StudyMaterial, Flashcard } = require('../models');
const { materialQueue } = require('../config/queue');
const { isRedisAvailable } = require('../config/redis');
const { processMaterialById } = require('../services/materialProcessor');
const path = require('path');

/**
 * POST /api/materials/upload
 * Upload a PDF or audio file → saves record → enqueues BullMQ job
 */
const uploadMaterial = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a PDF or audio file.' });
    }

    const { title } = req.body;
    if (!title || title.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide a title for the material.' });
    }

    // Determine file type
    const ext = path.extname(req.file.originalname).toLowerCase();
    const fileType = ext === '.pdf' ? 'pdf' : 'audio';

    // Save to DB
    const material = await StudyMaterial.create({
      user_id: req.user.id,
      title: title.trim(),
      file_type: fileType,
      file_url: req.file.path,
      processing_status: 'pending',
    });

    // Enqueue background job (if Redis is available) or process in-process
    if (materialQueue && isRedisAvailable()) {
      await materialQueue.add(
        'process',
        { materialId: material.id },
        { jobId: material.id }
      );
      return res.status(202).json({
        success: true,
        message: 'File uploaded successfully. AI processing has been queued.',
        data: {
          id: material.id,
          title: material.title,
          file_type: material.file_type,
          processing_status: material.processing_status,
        },
      });
    } else {
      console.log('ℹ️   Redis disabled — processing material in-process:', material.id);
      setImmediate(() => {
        processMaterialById(material.id).catch((err) => {
          console.error('In-process material error:', err.message);
        });
      });
      return res.status(202).json({
        success: true,
        message: 'File uploaded successfully. AI processing has started.',
        data: {
          id: material.id,
          title: material.title,
          file_type: material.file_type,
          processing_status: 'processing',
        },
      });
    }
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/materials
 * Fetch all materials for the logged-in user
 */
const getMyMaterials = async (req, res, next) => {
  try {
    const materials = await StudyMaterial.findAll({
      where: { user_id: req.user.id },
      attributes: { exclude: ['extracted_text'] },
      order: [['created_at', 'DESC']],
      include: [{
        model: Flashcard,
        as: 'flashcards',
        attributes: ['id'],
      }],
    });

    const formatted = materials.map((m) => ({
      ...m.toJSON(),
      flashcard_count: m.flashcards?.length || 0,
      flashcards: undefined,
    }));

    res.status(200).json({ success: true, data: formatted });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/materials/:id
 * Fetch a single material with its summary
 */
const getMaterialById = async (req, res, next) => {
  try {
    const material = await StudyMaterial.findOne({
      where: { id: req.params.id, user_id: req.user.id },
      include: [{
        model: Flashcard,
        as: 'flashcards',
        attributes: ['id', 'front', 'back', 'srs_interval', 'next_review_date'],
      }],
    });

    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found.' });
    }

    res.status(200).json({ success: true, data: material });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/materials/:id/status
 * Poll processing status (for the frontend progress bar)
 */
const getMaterialStatus = async (req, res, next) => {
  try {
    const material = await StudyMaterial.findOne({
      where: { id: req.params.id, user_id: req.user.id },
      attributes: ['id', 'processing_status'],
    });

    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found.' });
    }

    // Try to get job progress from BullMQ (if available)
    let progress = 0;
    if (materialQueue && isRedisAvailable()) {
      try {
        const job = await materialQueue.getJob(material.id);
        if (job) {
          progress = job.progress || 0;
        }
      } catch (_) { /* queue might not have the job anymore */ }
    } else if (material.processing_status === 'processing') {
      progress = 50;
    }

    if (material.processing_status === 'completed') progress = 100;
    if (material.processing_status === 'failed') progress = -1;

    res.status(200).json({
      success: true,
      data: {
        id: material.id,
        processing_status: material.processing_status,
        progress,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/materials/:id
 */
const deleteMaterial = async (req, res, next) => {
  try {
    const material = await StudyMaterial.findOne({
      where: { id: req.params.id, user_id: req.user.id },
    });

    if (!material) {
      return res.status(404).json({ success: false, message: 'Material not found.' });
    }

    // Delete related flashcards first
    await Flashcard.destroy({ where: { material_id: material.id } });
    await material.destroy();

    res.status(200).json({ success: true, message: 'Material and flashcards deleted.' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadMaterial,
  getMyMaterials,
  getMaterialById,
  getMaterialStatus,
  deleteMaterial,
};
