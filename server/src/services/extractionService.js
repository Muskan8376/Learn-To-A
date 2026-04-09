const fs = require('fs');
const path = require('path');

/**
 * Extract text from a PDF file.
 * Uses `pdf-parse` — install with: npm install pdf-parse
 */
const extractTextFromPDF = async (filePath) => {
  try {
    const pdfParse = require('pdf-parse');
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  } catch (error) {
    console.error('PDF extraction error:', error.message);
    throw new Error(`Failed to extract text from PDF: ${error.message}`);
  }
};

/**
 * Transcribe audio to text.
 * Uses OpenAI Whisper API — install with: npm install openai
 *
 * If OPENAI_API_KEY is not set, returns a mock transcription
 * so you can test the pipeline without paying for API calls.
 */
const transcribeAudio = async (filePath) => {
  // ── Real Whisper Implementation ──────────────────
  if (process.env.OPENAI_API_KEY) {
    try {
      const OpenAI = require('openai');
      const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

      const transcription = await openai.audio.transcriptions.create({
        file: fs.createReadStream(filePath),
        model: 'whisper-1',
        language: 'en',
      });

      return transcription.text;
    } catch (error) {
      console.error('Whisper API error:', error.message);
      throw new Error(`Audio transcription failed: ${error.message}`);
    }
  }

  // ── Mock Fallback (for development) ──────────────
  console.log('⚠️  No OPENAI_API_KEY set — using mock transcription.');
  return `[Mock Transcription] This is a simulated transcription of the audio file: ${path.basename(filePath)}. 
  In today's lecture we covered the fundamentals of data structures including arrays, linked lists, stacks, and queues. 
  Arrays provide O(1) random access but O(n) insertion. Linked lists provide O(1) insertion at head but O(n) search. 
  Stacks follow LIFO (Last In First Out) principle and are used in function call management, undo operations, and expression evaluation. 
  Queues follow FIFO (First In First Out) principle and are used in BFS, CPU scheduling, and print job management.`;
};

module.exports = { extractTextFromPDF, transcribeAudio };
