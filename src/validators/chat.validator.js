const { body } = require('express-validator');

const sendChatValidator = [
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Pesan (message) wajib diisi.')
    .isLength({ max: 2000 })
    .withMessage('Pesan maksimal 2000 karakter.'),
  body('history')
    .optional({ values: 'null' })
    .isArray({ max: 20 })
    .withMessage('history harus berupa array maksimal 20 pesan.'),
];

module.exports = {
  sendChatValidator,
};
