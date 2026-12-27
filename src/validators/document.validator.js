const { body, param } = require('express-validator');
const { Document } = require('../models');

const VALID_TYPES = Object.values(Document.TYPES);

const createDocumentValidator = [
  body('document_type')
    .trim()
    .toUpperCase()
    .isIn(VALID_TYPES)
    .withMessage(`document_type wajib diisi dan harus salah satu dari: ${VALID_TYPES.join(', ')}.`),
  body('original_file_name')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 255 })
    .withMessage('Nama file maksimal 255 karakter.'),
];

const updateDocumentValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID dokumen tidak valid.').toInt(),
  body('document_type')
    .optional({ values: 'null' })
    .trim()
    .toUpperCase()
    .isIn(VALID_TYPES)
    .withMessage(`document_type harus salah satu dari: ${VALID_TYPES.join(', ')}.`),
  body('original_file_name')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 255 })
    .withMessage('Nama file maksimal 255 karakter.'),
];

const documentIdParamValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID dokumen tidak valid.').toInt(),
];

module.exports = {
  createDocumentValidator,
  updateDocumentValidator,
  documentIdParamValidator,
};
