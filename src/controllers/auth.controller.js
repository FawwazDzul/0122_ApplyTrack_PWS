const bcrypt = require('bcryptjs');
const { sequelize, User, RefreshToken } = require('../models');
const {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('../utils/jwt');
const { extractBearerToken } = require('../middlewares/auth.middleware');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const issueTokenPair = async (user, transaction = null) => {
  const access = signAccessToken(user);
  const refresh = signRefreshToken(user);

  await RefreshToken.create(
    {
      user_id: user.id,
      jti: refresh.jti,
      token_hash: hashToken(refresh.token),
      expires_at: refresh.expiresAt,
    },
    transaction ? { transaction } : undefined
  );

  return {
    access_token: access.token,
    refresh_token: refresh.token,
    token_type: 'bearer',
    expires_in: access.expiresInSeconds,
    refresh_jti: refresh.jti,
  };
};

const register = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  const existingUser = await User.findOne({ where: { email } });

  if (existingUser) {
    throw new AppError('Email sudah terdaftar. Gunakan email lain atau silakan login.', 409, {
      email: ['Email sudah digunakan oleh akun lain.'],
    });
  }

  const passwordHash = await bcrypt.hash(req.body.password, 10);

  const user = await User.create({
    name: req.body.name.trim(),
    email,
    password_hash: passwordHash,
    role: User.ROLES.STUDENT,
    phone: req.body.phone ? req.body.phone.trim() : null,
    bio: req.body.bio ? req.body.bio.trim() : null,
  });

  return res.status(201).json({
    success: true,
    message: 'Registrasi akun Student berhasil.',
    user: user.toSafeJSON(),
  });
});

const login = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ where: { email } });

  if (!user) {
    throw new AppError('Email atau kata sandi salah.', 401);
  }

  const isPasswordValid = await bcrypt.compare(req.body.password, user.password_hash);
  if (!isPasswordValid) {
    throw new AppError('Email atau kata sandi salah.', 401);
  }

  const { refresh_jti, ...tokens } = await issueTokenPair(user);

  return res.status(200).json({
    success: true,
    message: 'Login berhasil.',
    ...tokens,
    user: user.toSafeJSON(),
  });
});

const refresh = asyncHandler(async (req, res) => {
  const rawRefreshToken =
    (typeof req.body?.refresh_token === 'string' && req.body.refresh_token.trim()) ||
    extractBearerToken(req);

  if (!rawRefreshToken) {
    throw new AppError('Refresh token wajib disertakan.', 401);
  }

  let payload;
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError('Refresh token tidak valid atau telah kedaluwarsa.', 401);
  }

  const storedToken = await RefreshToken.findOne({
    where: {
      jti: payload.jti,
      token_hash: hashToken(rawRefreshToken),
    },
  });

  if (!storedToken) {
    throw new AppError('Refresh token tidak dikenali atau telah dicabut.', 401);
  }

  // Reuse detection: jika refresh token yang sudah dipakai/dicabut digunakan lagi, cabut semua sesi user
  if (storedToken.isRevoked()) {
    await RefreshToken.update(
      { revoked_at: new Date() },
      { where: { user_id: storedToken.user_id, revoked_at: null } }
    );
    throw new AppError('Refresh token telah digunakan atau dicabut. Seluruh sesi telah diamankan, silakan login kembali.', 401);
  }

  if (storedToken.isExpired()) {
    await storedToken.update({ revoked_at: new Date() });
    throw new AppError('Refresh token telah kedaluwarsa. Silakan login kembali.', 401);
  }

  const user = await User.findByPk(storedToken.user_id);
  if (!user) {
    throw new AppError('Pengguna tidak ditemukan.', 401);
  }

  // Single-use token rotation di dalam transaksi database
  const tokens = await sequelize.transaction(async (transaction) => {
    const newPair = await issueTokenPair(user, transaction);
    await storedToken.update(
      {
        revoked_at: new Date(),
        replaced_by_jti: newPair.refresh_jti,
      },
      { transaction }
    );
    const { refresh_jti, ...publicTokens } = newPair;
    return publicTokens;
  });

  return res.status(200).json({
    success: true,
    message: 'Sesi berhasil diperbarui.',
    ...tokens,
    user: user.toSafeJSON(),
  });
});

const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken =
    typeof req.body?.refresh_token === 'string' ? req.body.refresh_token.trim() : '';

  if (rawRefreshToken) {
    await RefreshToken.update(
      { revoked_at: new Date() },
      {
        where: {
          user_id: req.user.id,
          token_hash: hashToken(rawRefreshToken),
          revoked_at: null,
        },
      }
    );
  } else {
    // Jika tidak mengirim refresh_token spesifik, cabut seluruh refresh token aktif milik user
    await RefreshToken.update(
      { revoked_at: new Date() },
      {
        where: {
          user_id: req.user.id,
          revoked_at: null,
        },
      }
    );
  }

  return res.status(200).json({
    success: true,
    message: 'Logout berhasil. Sesi refresh token telah dicabut.',
  });
});

module.exports = {
  register,
  login,
  refresh,
  logout,
};
