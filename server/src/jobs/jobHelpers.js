function getRedisUrl() {
  return process.env.REDIS_URL || 'redis://localhost:6379';
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

module.exports = { getRedisUrl, todayISO };
