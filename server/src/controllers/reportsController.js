const {
  validateReportDate,
  getReportsForUser,
} = require('../services/reportsService');

async function getReports(req, res, next) {
  try {
    const check = validateReportDate(req.query.date);
    if (check.error) {
      return res.status(400).json({ error: check.error });
    }

    const reports = await getReportsForUser(req.user.id, check.date);
    return res.json(reports);
  } catch (err) {
    return next(err);
  }
}

module.exports = { getReports };
