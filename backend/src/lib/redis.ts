import Redis from 'ioredis';
import { config } from '../config';

let redis: Redis;

try {
  redis = new Redis(config.redis.url, {
    maxRetriesPerRequest: null,
    lazyConnect: true,
    retryStrategy: (times) => {
      if (times > 3) {
        console.log('⚠️  Redis unavailable, using in-memory fallback');
        return null;
      }
      return Math.min(times * 100, 3000);
    },
  });

  redis.on('connect', () => {
    console.log('✅ Redis connected');
  });

  redis.on('error', (err) => {
    console.error('⚠️  Redis error (will use in-memory fallback):', err.message);
  });

  // Try to connect
  redis.connect().catch(() => {
    console.log('⚠️  Redis not available, continuing without it');
  });
} catch (error) {
  console.log('⚠️  Redis initialization failed, using in-memory fallback');
}

export { redis };
