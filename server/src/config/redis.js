const Redis = require('ioredis');

const redisHost = (process.env.REDIS_HOST || '').trim();
const redisEnabled = Boolean(redisHost || process.env.REDIS_URL);

let redisConnection = null;
let redisAvailable = false;

if (!redisEnabled) {
  console.log('ℹ️   Redis not configured — running without BullMQ (in-process material processing enabled).');
} else {
  const redisOptions = {
    host: redisHost || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    enableOfflineQueue: false,
    retryStrategy(times) {
      if (times > 3) {
        console.warn('⚠️   Redis unreachable after 3 attempts — disabling Redis retries.');
        return null;
      }
      return Math.min(times * 500, 2000);
    },
  };

  // Enable TLS for cloud Redis providers like Upstash
  if (process.env.REDIS_TLS === 'true') {
    redisOptions.tls = {};
  }

  try {
    redisConnection = process.env.REDIS_URL
      ? new Redis(process.env.REDIS_URL, redisOptions)
      : new Redis(redisOptions);

    redisConnection.on('connect', () => {
      console.log('✅  Redis connection established successfully.');
      redisAvailable = true;
    });

    redisConnection.on('error', (err) => {
      if (redisAvailable) {
        console.warn('⚠️   Redis connection lost (background jobs disabled). Details:', err.message);
      } else {
        console.warn('⚠️   Redis connection unavailable (background jobs disabled). Details:', err.message);
      }
      redisAvailable = false;
    });
  } catch (err) {
    console.warn('⚠️   Redis initialization failed. Background jobs will be skipped:', err.message);
  }
}

module.exports = {
  redisConnection,
  redisAvailable,
  isRedisAvailable: () => redisAvailable,
};
