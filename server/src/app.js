const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const readingsRoutes = require('./routes/readings');
const reportsRoutes = require('./routes/reports');
const dashboardRoutes = require('./routes/dashboard');
const insightsRoutes = require('./routes/insights');
const notificationsRoutes = require('./routes/notifications');
const profileRoutes = require('./routes/profile');
const carePlanRoutes = require('./routes/carePlan');
const analyticsRoutes = require('./routes/analytics');
const coachRoutes = require('./routes/coach');
const medicationsRoutes = require('./routes/medications');
const doctorRoutes = require('./routes/doctor');
const jobsRoutes = require('./routes/jobs');
const { errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', app: 'kenpath' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/readings', readingsRoutes);
  app.use('/api/reports', reportsRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/insights', insightsRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/care-plan', carePlanRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/coach', coachRoutes);
  app.use('/api/medications', medicationsRoutes);
  app.use('/api/doctor', doctorRoutes);
  app.use('/api/jobs', jobsRoutes);

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
