const { buildInsights } = require('../services/insightsService');

async function getInsights(req, res, next) {
  try {
    const insights = await buildInsights(req.user.id);
    return res.json(insights);
  } catch (err) {
    return next(err);
  }
}

module.exports = { getInsights };
