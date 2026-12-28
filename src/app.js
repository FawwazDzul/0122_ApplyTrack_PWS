const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const profileRoutes = require('./routes/profile.routes');
const skillRoutes = require('./routes/skill.routes');
const vacancyRoutes = require('./routes/vacancy.routes');
const documentRoutes = require('./routes/document.routes');
const applicationRoutes = require('./routes/application.routes');
const interviewRoutes = require('./routes/interview.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const AppError = require('./utils/AppError');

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
app.use('/api', authRoutes);
app.use('/api', profileRoutes);
app.use('/api', skillRoutes);
app.use('/api', vacancyRoutes);
app.use('/api', documentRoutes);
app.use('/api', applicationRoutes);
app.use('/api', interviewRoutes);
app.use('/api', dashboardRoutes);

// Temporary 404 handler (will be unified with centralized error handling in Phase 5)
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
});

// Basic operational error handler (expanded to full centralized handler in Phase 5)
app.use((err, req, res, next) => {
  if (err && err.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Ukuran berkas PDF tidak boleh melebihi 10 MB.'
        : `Gagal memproses unggahan berkas: ${err.message}`;
    return res.status(422).json({
      success: false,
      message,
      errors: { file: [message] },
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  return res.status(err.statusCode || 500).json({
    success: false,
    message: env.isProduction ? 'Terjadi kesalahan internal pada server.' : err.message,
  });
});

module.exports = app;
