const { getHistory, askCoach, clearHistory } = require('../services/coachService');

async function listMessages(req, res, next) {
  try {
    const messages = await getHistory(req.user.id);
    return res.json({ messages });
  } catch (err) {
    return next(err);
  }
}

async function ask(req, res, next) {
  try {
    const result = await askCoach(req.user.id, req.body.message);
    return res.json(result);
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    return next(err);
  }
}

async function clear(req, res, next) {
  try {
    await clearHistory(req.user.id);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listMessages, ask, clear };
