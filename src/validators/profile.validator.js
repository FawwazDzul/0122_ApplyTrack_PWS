const { body } = require('express-validator');

const updateProfileValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama wajib diisi.')
    .isLength({ max: 100 })
    .withMessage('Nama maksimal 100 karakter.'),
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
];

const updateCompanyValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Nama perusahaan wajib diisi.')
    .isLength({ max: 150 })
    .withMessage('Nama perusahaan maksimal 150 karakter.'),
  body('industry')
    .trim()
    .notEmpty()
    .withMessage('Bidang industri wajib diisi.')
    .isLength({ max: 100 })
    .withMessage('Bidang industri maksimal 100 karakter.'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Deskripsi perusahaan wajib diisi.'),
  body('address')
    .trim()
    .notEmpty()
    .withMessage('Alamat perusahaan wajib diisi.'),
  body('website')
    .optional({ values: 'null' })
    .trim()
    .isURL({ require_protocol: true })
    .withMessage('Website harus berupa URL yang valid (misal https://contoh.id).')
    .isLength({ max: 255 })
    .withMessage('URL website maksimal 255 karakter.'),
];

module.exports = {
  updateProfileValidator,
  updateCompanyValidator,
};
