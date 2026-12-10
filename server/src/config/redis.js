const Redis = require('ioredis');

let client = null;
let enabled = false;

function getRedisUrl() {
  return process.env.REDIS_URL || 'redis://localhost:6379';
}

function getRedis() {
  if (client) return client;

  try {
    client = new Redis(getRedisUrl(), {
      maxRetriesPerRequest: null, // required by BullMQ
      enableReadyCheck: true,
      lazyConnect: false,
    });

    client.on('connect', () => {
      enabled = true;
    });
    client.on('ready', () => {
      enabled = true;
    });
    client.on('error', (err) => {
      enabled = false;
      console.warn('Redis error:', err.message);
    });
    client.on('end', () => {
      enabled = false;
    });
  } catch (err) {
    console.warn('Redis unavailable:', err.message);
    client = null;
    enabled = false;
  }

  return client;
}

function isRedisEnabled() {
  return enabled && client && client.status === 'ready';
}

async function cacheGet(key) {
  const redis = getRedis();
  if (!redis) return null;
  try {
    const raw = await redis.get(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function cacheSet(key, value, ttlSeconds = 3600) {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch (err) {
    console.warn('Redis cacheSet failed:', err.message);
  }
}

async function cacheDelPattern(pattern) {
  const redis = getRedis();
  if (!redis) return;
  try {
    const stream = redis.scanStream({ match: pattern, count: 100 });
    const keys = [];
    await new Promise((resolve, reject) => {
      stream.on('data', (batch) => keys.push(...batch));
      stream.on('end', resolve);
      stream.on('error', reject);
    });
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch (err) {
    console.warn('Redis cacheDelPattern failed:', err.message);
  }
}

function reportCacheKey(userId, date) {
  return `reports:${userId}:${date}`;
}

async function invalidateUserReports(userId) {
  await cacheDelPattern(`reports:${userId}:*`);
}

module.exports = {
  getRedis,
  getRedisUrl,
  isRedisEnabled,
  cacheGet,
  cacheSet,
  cacheDelPattern,
  reportCacheKey,
  invalidateUserReports,
};
