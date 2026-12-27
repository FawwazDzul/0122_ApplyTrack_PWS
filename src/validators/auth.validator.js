const { body } = require('express-validator');

const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama wajib diisi.')
    .isLength({ max: 100 })
    .withMessage('Nama maksimal 100 karakter.'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email wajib diisi.')
    .isEmail()
    .withMessage('Format email tidak valid.')
    .isLength({ max: 150 })
    .withMessage('Email maksimal 150 karakter.')
    .normalizeEmail({ gmail_remove_dots: false }),
  body('password')
    .notEmpty()
    .withMessage('Kata sandi wajib diisi.')
    .isLength({ min: 8 })
    .withMessage('Kata sandi minimal 8 karakter.'),
  body('password_confirmation')
    .optional({ values: 'undefined' })
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Konfirmasi kata sandi tidak cocok.');
      }
      return true;
    }),
  body('phone')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 20 })
    .withMessage('Nomor telepon maksimal 20 karakter.'),
  body('bio')
    .optional({ values: 'null' })
    .trim()
    .isString()
    .withMessage('Bio harus berupa teks.'),
  body('role').custom((value) => {
    if (value !== undefined && value !== null && value !== '') {
      throw new Error('Registrasi publik hanya tersedia untuk peran STUDENT.');
    }
    return true;
  }),
];

const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email wajib diisi.')
    .isEmail()
    .withMessage('Format email tidak valid.'),
  body('password')
    .notEmpty()
    .withMessage('Kata sandi wajib diisi.'),
];

module.exports = {
  registerValidator,
  loginValidator,
};
