const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const AppError = require('./AppError');

const DEV_FALLBACK_ACCESS_SECRET = 'applytrack_dev_access_secret_change_in_production_32chars';
const DEV_FALLBACK_REFRESH_SECRET = 'applytrack_dev_refresh_secret_change_in_production_32chars';

const getAccessSecret = () => {
  if (env.jwt.accessSecret) return env.jwt.accessSecret;
  if (env.isProduction) {
    throw new AppError('JWT_ACCESS_SECRET belum dikonfigurasi pada environment production.', 500);
  }
  return DEV_FALLBACK_ACCESS_SECRET;
};

const getRefreshSecret = () => {
  if (env.jwt.refreshSecret) return env.jwt.refreshSecret;
  if (env.isProduction) {
    throw new AppError('JWT_REFRESH_SECRET belum dikonfigurasi pada environment production.', 500);
  }
  return DEV_FALLBACK_REFRESH_SECRET;
};

const parseDurationToSeconds = (duration, fallbackSeconds) => {
  if (typeof duration === 'number' && Number.isFinite(duration)) {
    return duration;
  }

  const match = /^(\d+)([smhd])$/i.exec(String(duration || '').trim());
  if (!match) return fallbackSeconds;

  const value = Number.parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1, m: 60, h: 3600, d: 86400 };
  return value * multipliers[unit];
};

const hashToken = (token) =>
  crypto.createHash('sha256').update(String(token)).digest('hex');

const signAccessToken = (user) => {
  const expiresInSeconds = parseDurationToSeconds(env.jwt.accessExpiresIn, 1800);
  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
      type: 'access',
    },
    getAccessSecret(),
    { expiresIn: expiresInSeconds }
  );

  return { token, expiresInSeconds };
};

const signRefreshToken = (user) => {
  const jti = crypto.randomUUID();
  const expiresInSeconds = parseDurationToSeconds(env.jwt.refreshExpiresIn, 7 * 86400);
  const token = jwt.sign(
    {
      sub: user.id,
      role: user.role,
      type: 'refresh',
      jti,
    },
    getRefreshSecret(),
    { expiresIn: expiresInSeconds }
  );

  const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);
  return { token, jti, expiresAt, expiresInSeconds };
};

const verifyAccessToken = (token) => {
  const payload = jwt.verify(token, getAccessSecret());
  if (payload.type !== 'access') {
    throw new AppError('Token tidak valid untuk mengakses endpoint ini.', 401);
  }
  return payload;
};

const verifyRefreshToken = (token) => {
  const payload = jwt.verify(token, getRefreshSecret());
  if (payload.type !== 'refresh' || !payload.jti) {
    throw new AppError('Token yang dikirim bukan refresh token yang sah.', 401);
  }
  return payload;
};

module.exports = {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  parseDurationToSeconds,
};
