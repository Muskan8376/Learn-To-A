const Redis = require('ioredis');

const redisOptions = {
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: parseInt(process.env.REDIS_PORT, 10) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  enableOfflineQueue: false,
};

// Enable TLS for cloud Redis providers like Upstash
if (process.env.REDIS_TLS === 'true') {
  redisOptions.tls = {};
}

let redisConnection = null;
let redisAvailable = false;

try {
  redisConnection = new Redis(redisOptions);

  redisConnection.on('connect', () => {
    console.log('✅  Redis connection established successfully.');
    redisAvailable = true;
  });

  redisConnection.on('error', (err) => {
    console.warn('⚠️   Redis connection unavailable (background jobs disabled). Details:', err.message);
    redisAvailable = false;
  });
} catch (err) {
  console.warn('⚠️   Redis initialization failed. Background jobs will be skipped:', err.message);
}

module.exports = { redisConnection, redisAvailable };
