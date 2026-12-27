const { User } = require('../models');
const { verifyAccessToken } = require('../utils/jwt');
const AppError = require('../utils/AppError');

const extractBearerToken = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;

  const [scheme, token] = authHeader.trim().split(/\s+/);
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) return null;
  return token;
};

const authenticate = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError('Autentikasi diperlukan. Sertakan header Authorization: Bearer <access_token>.', 401);
    }

    const payload = verifyAccessToken(token);
    const user = await User.findByPk(payload.sub);

    if (!user) {
      throw new AppError('Pengguna tidak ditemukan atau sesi tidak lagi valid.', 401);
    }

    req.user = user;
    req.auth = payload;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Access token telah kedaluwarsa. Gunakan /api/refresh untuk memperbarui sesi.', 401));
    }
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Access token tidak valid.', 401));
    }
    return next(error);
  }
};

/**
 * Autentikasi opsional (dipakai untuk endpoint seperti ApplyBot /api/chat):
 * Jika Bearer token valid, req.user diisi agar jawaban terpersonalisasi;
 * jika tidak ada atau tidak valid, tetap lanjut sebagai tamu (req.user = null).
 */
const optionalAuthenticate = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }

    const payload = verifyAccessToken(token);
    const user = await User.findByPk(payload.sub);
    req.user = user || null;
    req.auth = user ? payload : null;
    return next();
  } catch {
    req.user = null;
    req.auth = null;
    return next();
  }
};

module.exports = {
  authenticate,
  optionalAuthenticate,
  extractBearerToken,
};
