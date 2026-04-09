const { Queue } = require('bullmq');
const { redisConnection, redisAvailable } = require('./redis');

let materialQueue = null;

if (redisConnection && redisAvailable !== false) {
  try {
    // ─── Material Processing Queue ───────────────────────────
    // Jobs: PDF text extraction → AI summary → Flashcard generation
    materialQueue = new Queue('process-material', {
      connection: redisConnection,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: { age: 24 * 3600 },  // keep completed jobs for 24h
        removeOnFail: { age: 7 * 24 * 3600 },  // keep failed jobs for 7 days
      },
    });
    console.log('✅  BullMQ "process-material" queue initialized.');
  } catch (err) {
    console.warn('⚠️   BullMQ queue initialization skipped (background jobs disabled):', err.message);
  }
} else {
  console.warn('⚠️   Redis unavailable. Material processing jobs will be skipped.');
}

module.exports = { materialQueue };
