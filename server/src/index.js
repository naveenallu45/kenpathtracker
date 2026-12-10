require('dotenv').config();
const { createApp } = require('./app');
const { getRedis } = require('./config/redis');
const { startReminderWorker } = require('./jobs/reminderQueue');

const PORT = process.env.PORT || 5001;
const app = createApp();

getRedis();

app.listen(PORT, async () => {
  console.log(`Kenpath API listening on http://localhost:${PORT}`);

  if (process.env.DISABLE_JOBS === 'true') {
    console.log('BullMQ jobs disabled (DISABLE_JOBS=true)');
    return;
  }

  try {
    await startReminderWorker();
  } catch (err) {
    console.warn('Could not start reminder worker:', err.message);
    console.warn('Start Redis and restart the API to enable BullMQ reminders.');
  }
});
