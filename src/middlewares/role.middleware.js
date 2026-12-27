const AppError = require('../utils/AppError');

/**
 * Role-Based Access Control (RBAC) Middleware.
 * Contoh pemakaian: router.post('/vacancies', authenticate, authorize('RECRUITER'), ...)
 */
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Autentikasi diperlukan sebelum pengecekan peran.', 401));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(new AppError('Anda tidak memiliki izin (role) untuk mengakses fitur ini.', 403));
  }

  return next();
};

module.exports = authorize;
