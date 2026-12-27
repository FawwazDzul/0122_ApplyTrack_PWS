const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const healthRoutes = require('./routes/health.routes');

const app = express();

// Security & HTTP middlewares
app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigin === '*' ? true : env.corsOrigin.split(',').map((item) => item.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

if (env.nodeEnv !== 'test') {
  app.use(morgan(env.isProduction ? 'combined' : 'dev'));
}

// Root API summary (will be upgraded to interactive landing page + Chatbot UI link in Phase 5)
app.get('/', (req, res) => {
  return res.status(200).json({
    app: 'ApplyTrack REST API (PWS 2026)',
    description: 'Backend manajemen dan pelacakan lamaran magang mahasiswa berbasis Express.js, PostgreSQL (Supabase), dan Sequelize ORM.',
    endpoints: {
      health: '/api/health',
      docs: '/api-docs (planned in Phase 5)',
      chatbot_ui: '/chat (planned in Phase 5)',
    },
  });
});

// API Routes
app.use('/api/health', healthRoutes);

// Temporary 404 handler (will be unified with centralized error handling in Phase 5)
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
});

module.exports = app;
