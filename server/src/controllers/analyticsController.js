const { buildAnalytics } = require('../services/analyticsService');

async function getAnalytics(req, res, next) {
  try {
    const analytics = await buildAnalytics(req.user.id);
    return res.json(analytics);
  } catch (err) {
    return next(err);
  }
}

module.exports = { getAnalytics };
