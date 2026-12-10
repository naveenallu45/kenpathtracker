function errorHandler(err, req, res, next) {
  console.error(err);

  if (err.code === '23505') {
    // unique_violation — surface a friendly message when possible
    return res.status(409).json({
      error: err.message || 'A conflicting record already exists.',
    });
  }

  if (err.status) {
    return res.status(err.status).json({ error: err.message });
  }

  return res.status(500).json({ error: 'Something went wrong. Please try again.' });
}

module.exports = { errorHandler };
