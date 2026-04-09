/**
 * AI Service — Gemini API Integration
 *
 * Generates a summary + flashcards from extracted text in a SINGLE API call
 * to minimize quota usage. Includes automatic retry with backoff for rate limits.
 *
 * If GEMINI_API_KEY is not set, returns mock data for development.
 */

// ── Helper: sleep for ms ────────────────────────────
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ── Helper: call Gemini with auto-retry on 429 ─────
const callGeminiWithRetry = async (model, prompt, maxRetries = 3) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (error) {
      const is429 = error.message?.includes('429') || error.message?.includes('Too Many Requests');

      if (is429 && attempt < maxRetries) {
        // Extract retry delay from error, or use exponential backoff
        const retryMatch = error.message.match(/retry in ([\d.]+)s/i);
        const waitSec = retryMatch ? parseFloat(retryMatch[1]) + 2 : Math.pow(2, attempt) * 10;
        console.log(`⏳  Rate limited. Waiting ${waitSec}s before retry ${attempt + 1}/${maxRetries}...`);
        await sleep(waitSec * 1000);
        continue;
      }

      throw error;
    }
  }
};

const generateFlashcardsAndSummary = async (extractedText) => {
  // ── Real Gemini Implementation ────────────────────
  if (process.env.GEMINI_API_KEY) {
    try {
      const { GoogleGenerativeAI } = require('@google/generative-ai');
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

      // Truncate to ~15K chars to reduce token usage and stay within free limits
      const truncated = extractedText.substring(0, 15000);

      // ── Single combined prompt (saves 1 API call) ──
      const combinedPrompt = `You are an expert academic tutor. Read the following lecture/textbook content and produce TWO things:

1. **SUMMARY**: A clear, concise summary (max 300 words) highlighting key concepts, definitions, and important points.

2. **FLASHCARDS**: Exactly 10 high-quality flashcards for exam preparation. Each flashcard has a "front" (question) and "back" (answer). Questions should test understanding. Answers should be 1-2 sentences.

Content:
"""
${truncated}
"""

IMPORTANT: Return your response in this EXACT JSON format with no markdown, no code blocks, no extra text — ONLY valid JSON:
{"summary": "your summary text here", "flashcards": [{"front": "question", "back": "answer"}, ...]}`;

      const responseText = await callGeminiWithRetry(model, combinedPrompt);

      // Clean response — strip markdown code fences if present
      const cleaned = responseText
        .replace(/```json\n?/gi, '')
        .replace(/```\n?/gi, '')
        .trim();

      const parsed = JSON.parse(cleaned);

      if (!parsed.summary || !parsed.flashcards || !Array.isArray(parsed.flashcards)) {
        throw new Error('Invalid AI response format');
      }

      return { summary: parsed.summary, flashcards: parsed.flashcards };
    } catch (error) {
      console.error('Gemini API error:', error.message);

      // Fall back to mock data on ANY Gemini failure (quota, invalid key, network, etc.)
      console.log('⚠️  Gemini API failed — falling back to mock data for this request.');
      return generateMockData(extractedText);
    }
  }

  // ── Mock Fallback (for development) ──────────────
  console.log('⚠️  No GEMINI_API_KEY set — using mock AI response.');
  return generateMockData(extractedText);
};

const generateMockData = (extractedText) => {
  // Extract first few sentences for a rough "summary"
  const firstChunk = extractedText.substring(0, 500).replace(/\s+/g, ' ').trim();

  const summary = `This document covers important academic concepts. Here is a brief overview of the content:\n\n${firstChunk}...\n\nStudents should review the key topics and test their understanding using the generated flashcards below.`;

  const flashcards = [
    { front: 'What are the main topics covered in this material?', back: 'The material covers key academic concepts relevant to the course. Review the summary for specific topics.' },
    { front: 'What is the time complexity of binary search?', back: 'O(log n) — Binary search halves the search space with each comparison, making it very efficient for sorted data.' },
    { front: 'Explain the difference between a stack and a queue.', back: 'A stack is LIFO (Last In, First Out) — the most recent element is accessed first. A queue is FIFO (First In, First Out) — the oldest element is accessed first.' },
    { front: 'What is encapsulation in Object-Oriented Programming?', back: 'Encapsulation bundles data and methods that operate on that data within a single unit (class), restricting direct access to internal state.' },
    { front: 'What is the purpose of normalization in databases?', back: 'Normalization reduces data redundancy and prevents anomalies (insertion, update, deletion) by organizing data into well-structured tables.' },
    { front: 'What is the difference between TCP and UDP?', back: 'TCP is connection-oriented and reliable (guarantees delivery). UDP is connectionless and faster but does not guarantee delivery.' },
    { front: 'What is a hash table and what is its average lookup time?', back: 'A hash table maps keys to values using a hash function. Average lookup time is O(1), making it extremely efficient.' },
    { front: 'What is recursion? Give one example.', back: 'Recursion is when a function calls itself to solve smaller subproblems. Example: calculating factorial — fact(n) = n * fact(n-1).' },
    { front: 'What is the difference between process and thread?', back: 'A process is an independent program with its own memory space. A thread is a lightweight unit within a process that shares memory.' },
    { front: 'What is Big-O notation used for?', back: 'Big-O notation describes the upper bound of an algorithm\'s time/space complexity as input grows, enabling algorithm comparison.' },
  ];

  return { summary, flashcards };
};
module.exports = { generateFlashcardsAndSummary };