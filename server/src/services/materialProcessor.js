const { StudyMaterial, Flashcard } = require('../models');
const { extractTextFromPDF, transcribeAudio } = require('./extractionService');
const { generateFlashcardsAndSummary } = require('./aiService');

/**
 * In-process material processing pipeline (used when Redis/BullMQ is not configured).
 *   1. Fetch StudyMaterial record from MySQL
 *   2. Extract text (PDF -> pdf-parse | Audio -> Whisper API or mock)
 *   3. Generate summary + flashcards via Gemini AI (with automatic mock fallback)
 *   4. Bulk-insert flashcards & mark material as completed
 */
const processMaterialById = async (materialId, onProgress = () => {}) => {
  const material = await StudyMaterial.findByPk(materialId);
  if (!material) {
    throw new Error(`Material not found: ${materialId}`);
  }

  await material.update({ processing_status: 'processing' });
  onProgress(10);

  try {
    let extractedText = '';

    if (material.file_type === 'pdf') {
      console.log(`📄  [Processor] Extracting text from PDF (${materialId})...`);
      extractedText = await extractTextFromPDF(material.file_url);
    } else {
      console.log(`🎙️  [Processor] Transcribing audio (${materialId})...`);
      extractedText = await transcribeAudio(material.file_url);
    }

    if (!extractedText || extractedText.trim().length === 0) {
      throw new Error('No text could be extracted from the file.');
    }

    await material.update({ extracted_text: extractedText });
    onProgress(40);

    console.log(`🤖  [Processor] Generating summary & flashcards via AI (${materialId})...`);
    const { summary, flashcards } = await generateFlashcardsAndSummary(extractedText);
    onProgress(70);

    await material.update({ ai_summary: summary });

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
      console.log(`✅  [Processor] ${flashcardRecords.length} flashcards created for ${materialId}.`);
    }

    await material.update({ processing_status: 'completed' });
    onProgress(100);
    console.log(`🎉  [Processor] Material ${materialId} processed successfully!`);

    return { success: true, flashcardCount: flashcards?.length || 0 };
  } catch (error) {
    console.error(`❌  [Processor] Processing failed for ${materialId}:`, error.message);
    await material.update({ processing_status: 'failed' });
    throw error;
  }
};

module.exports = { processMaterialById };
