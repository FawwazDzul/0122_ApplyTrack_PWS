const env = require('../config/env');
const AppError = require('../utils/AppError');

const notFoundHandler = (req, res, next) => {
  next(new AppError(`Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`, 404));
};

const formatSequelizeValidationErrors = (err) => {
  const formatted = {};
  for (const item of err.errors || []) {
    const field = item.path || 'general';
    if (!formatted[field]) {
      formatted[field] = [];
    }
    formatted[field].push(item.message);
  }
  return formatted;
};

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // 1. Custom Operational Error
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  // 2. Invalid JSON body syntax
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Format JSON pada request body tidak valid.',
    });
  }

  // 3. Multer File Upload Errors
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

  // 4. JWT Errors
  if (err && err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token telah kedaluwarsa. Silakan perbarui sesi atau login kembali.',
    });
  }

  if (err && err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Token autentikasi tidak valid.',
    });
  }

  // 5. Sequelize ORM & PostgreSQL Errors
  if (err && err.name === 'SequelizeValidationError') {
    const errors = formatSequelizeValidationErrors(err);
    return res.status(422).json({
      success: false,
      message: 'Validasi data model gagal.',
      errors,
    });
  }

  if (err && err.name === 'SequelizeUniqueConstraintError') {
    const errors = formatSequelizeValidationErrors(err);
    return res.status(409).json({
      success: false,
      message: 'Data duplikat terdeteksi dan melanggar aturan unik database.',
      errors,
    });
  }

  if (err && err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(409).json({
      success: false,
      message: 'Operasi ditolak karena data masih terikat relasi dengan entitas lain.',
    });
  }

  if (err && err.name === 'SequelizeDatabaseError') {
    // PG invalid_text_representation (22P02) e.g. invalid enum or integer cast
    if (err.parent && err.parent.code === '22P02') {
      return res.status(400).json({
        success: false,
        message: 'Nilai parameter atau tipe data tidak valid untuk database.',
      });
    }
  }

  if (err && (err.name === 'SequelizeConnectionError' || err.name === 'SequelizeConnectionRefusedError')) {
    return res.status(503).json({
      success: false,
      message: 'Layanan database sementara tidak dapat dijangkau. Silakan coba lagi beberapa saat.',
    });
  }

  // 6. Unexpected Server Error
  if (!env.isProduction) {
    console.error('[ERROR]', err);
  }

  return res.status(err.statusCode || 500).json({
    success: false,
    message: env.isProduction
      ? 'Terjadi kesalahan internal pada server.'
      : err.message || 'Terjadi kesalahan internal pada server.',
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
