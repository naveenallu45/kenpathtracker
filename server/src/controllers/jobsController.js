const { enqueueReminderNow, findUsersNeedingReminder } = require('../jobs/reminderQueue');
const { todayISO } = require('../jobs/jobHelpers');

async function runReminder(req, res, next) {
  try {
    const date = req.body.date || todayISO();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: 'Please select a valid date.' });
    }

    const preview = await findUsersNeedingReminder(date);
    const job = await enqueueReminderNow(date);

    return res.status(202).json({
      message: 'Reminder job queued.',
      jobId: job.id,
      date,
      patientsNeedingReminder: preview.length,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { runReminder };
