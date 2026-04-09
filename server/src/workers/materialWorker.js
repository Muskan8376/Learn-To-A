/**
 * BullMQ Worker — process-material
 *
 * Pipeline:
 *   1. Fetch the StudyMaterial record from MySQL
 *   2. Extract text (PDF → pdf-parse  |  Audio → Whisper API)
 *   3. Send text to Gemini API → get summary + flashcards JSON
 *   4. Bulk-insert flashcards into MySQL
 *   5. Update material status to 'completed'
 *
 * Run this file as a separate process:
 *   node src/workers/materialWorker.js
 */

require('dotenv').config();

const { Worker } = require('bullmq');
const { redisConnection } = require('../config/redis');
const { sequelize } = require('../config/database');

// Models (triggers associations)
const { StudyMaterial, Flashcard } = require('../models');

// Services
const { extractTextFromPDF, transcribeAudio } = require('../services/extractionService');
const { generateFlashcardsAndSummary } = require('../services/aiService');

const worker = new Worker(
  'process-material',
  async (job) => {
    const { materialId } = job.data;
    console.log(`📦  [Worker] Processing material: ${materialId}`);

    // ── 1. Fetch material from DB ─────────────────
    const material = await StudyMaterial.findByPk(materialId);
    if (!material) {
      throw new Error(`Material not found: ${materialId}`);
    }

    await material.update({ processing_status: 'processing' });
    job.updateProgress(10);

    try {
      // ── 2. Extract text ───────────────────────────
      let extractedText = '';

      if (material.file_type === 'pdf') {
        console.log('📄  Extracting text from PDF...');
        extractedText = await extractTextFromPDF(material.file_url);
      } else {
        console.log('🎙️  Transcribing audio...');
        extractedText = await transcribeAudio(material.file_url);
      }

      if (!extractedText || extractedText.trim().length === 0) {
        throw new Error('No text could be extracted from the file.');
      }

      await material.update({ extracted_text: extractedText });
      job.updateProgress(40);
      console.log(`✅  Text extracted (${extractedText.length} chars)`);

      // ── 3. AI Processing (Gemini) ─────────────────
      console.log('🤖  Generating summary & flashcards via AI...');
      const { summary, flashcards } = await generateFlashcardsAndSummary(extractedText);
      job.updateProgress(70);

      // ── 4. Save summary ───────────────────────────
      await material.update({ ai_summary: summary });
      console.log('✅  Summary saved.');

      // ── 5. Bulk-insert flashcards ─────────────────
      if (flashcards && flashcards.length > 0) {
        const flashcardRecords = flashcards.map((card) => ({
          material_id: materialId,
          front: card.front,
          back: card.back,
          srs_interval: 1,
          srs_ease_factor: 2.5,
          srs_repetitions: 0,
          next_review_date: new Date(),
        }));

        await Flashcard.bulkCreate(flashcardRecords);
        console.log(`✅  ${flashcardRecords.length} flashcards created.`);
      }

      job.updateProgress(90);

      // ── 6. Mark as completed ──────────────────────
      await material.update({ processing_status: 'completed' });
      job.updateProgress(100);
      console.log(`🎉  [Worker] Material ${materialId} processed successfully!`);

      return { success: true, flashcardCount: flashcards.length };
    } catch (error) {
      console.error(`❌  [Worker] Processing failed for ${materialId}:`, error.message);
      await material.update({ processing_status: 'failed' });
      throw error;
    }
  },
  {
    connection: redisConnection,
    concurrency: 2, // process 2 jobs in parallel
    limiter: {
      max: 5,
      duration: 60000, // max 5 jobs per minute (respect API rate limits)
    },
  }
);

// ─── Worker Events ─────────────────────────────────────
worker.on('completed', (job, result) => {
  console.log(`✅  [Worker] Job ${job.id} completed:`, result);
});

worker.on('failed', (job, err) => {
  console.error(`❌  [Worker] Job ${job?.id} failed:`, err.message);
});

worker.on('error', (err) => {
  console.error('❌  [Worker] Error:', err.message);
});

console.log('🔄  BullMQ material worker started and listening for jobs...');

module.exports = worker;
