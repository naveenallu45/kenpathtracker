const { Queue, Worker } = require('bullmq');
const db = require('../config/db');
const { getRedisUrl, todayISO } = require('./jobHelpers');

const QUEUE_NAME = 'daily-reminders';

let queue = null;
let worker = null;

function connectionOptions() {
  // BullMQ accepts a connection URL string or ioredis options
  const url = new URL(getRedisUrl());
  return {
    host: url.hostname,
    port: Number(url.port || 6379),
    maxRetriesPerRequest: null,
  };
}

async function findUsersNeedingReminder(date) {
  const result = await db.query(
    `SELECT u.id, u.name, u.email,
            COALESCE(COUNT(r.id), 0)::int AS reading_count
     FROM users u
     LEFT JOIN readings r
       ON r.user_id = u.id AND r.reading_date = $1
     WHERE u.role = 'patient'
     GROUP BY u.id
     HAVING COALESCE(COUNT(r.id), 0) < 4
     ORDER BY u.id`,
    [date]
  );
  return result.rows;
}

async function processReminderJob(job) {
  const date = job.data?.date || todayISO();
  const users = await findUsersNeedingReminder(date);

  console.log(`[reminder] Checking readings for ${date} — ${users.length} patient(s) below 4 readings`);
  for (const user of users) {
    const missing = 4 - user.reading_count;
    console.log(
      `[reminder] ${user.email} (${user.name}) has ${user.reading_count}/4 readings on ${date}`
    );
    await db.query(
      `INSERT INTO notifications (user_id, title, body, type)
       VALUES ($1, $2, $3, 'reminder')`,
      [
        user.id,
        'Reading reminder',
        `You have ${user.reading_count}/4 readings on ${date}. ${missing} more to go today.`,
      ]
    );
  }

  return {
    date,
    reminded: users.length,
    users: users.map((u) => ({
      id: u.id,
      email: u.email,
      readingCount: u.reading_count,
    })),
  };
}

function getReminderQueue() {
  if (!queue) {
    queue = new Queue(QUEUE_NAME, { connection: connectionOptions() });
  }
  return queue;
}

async function startReminderWorker() {
  if (worker) return worker;

  worker = new Worker(QUEUE_NAME, processReminderJob, {
    connection: connectionOptions(),
  });

  worker.on('completed', (job, result) => {
    console.log(`[reminder] Job ${job.id} completed — reminded ${result.reminded} user(s)`);
  });
  worker.on('failed', (job, err) => {
    console.error(`[reminder] Job ${job?.id} failed:`, err.message);
  });

  const q = getReminderQueue();
  // Daily at 20:00 server time
  await q.add(
    'daily-check',
    {},
    {
      repeat: { pattern: '0 20 * * *' },
      removeOnComplete: 20,
      removeOnFail: 50,
    }
  );

  console.log('[reminder] BullMQ worker started (cron: 0 20 * * *)');
  return worker;
}

async function enqueueReminderNow(date) {
  const q = getReminderQueue();
  const job = await q.add(
    'manual-check',
    { date: date || todayISO() },
    { removeOnComplete: 20, removeOnFail: 50 }
  );
  return job;
}

module.exports = {
  startReminderWorker,
  enqueueReminderNow,
  processReminderJob,
  findUsersNeedingReminder,
};
