const { body, param } = require('express-validator');
const { Interview } = require('../models');

const VALID_STATUSES = Object.values(Interview.STATUSES);

const interviewIdParamValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID jadwal wawancara tidak valid.').toInt(),
];

const createInterviewValidator = [
  body('application_id')
    .notEmpty()
    .withMessage('application_id wajib diisi.')
    .isInt({ min: 1 })
    .withMessage('application_id harus berupa bilangan bulat positif.')
    .toInt(),
  body('interview_at')
    .notEmpty()
    .withMessage('Jadwal interview_at wajib diisi.')
    .isISO8601()
    .withMessage('Format interview_at harus tanggal ISO 8601 yang valid.'),
  body('location_or_link')
    .trim()
    .notEmpty()
    .withMessage('Lokasi atau tautan wawancara wajib diisi.')
    .isLength({ max: 255 })
    .withMessage('Lokasi atau tautan maksimal 255 karakter.'),
  body('notes')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Catatan wawancara maksimal 2000 karakter.'),
];

const updateInterviewValidator = [
  ...interviewIdParamValidator,
  body('interview_at')
    .optional({ values: 'null' })
    .isISO8601()
    .withMessage('Format interview_at harus tanggal ISO 8601 yang valid.'),
  body('location_or_link')
    .optional({ values: 'null' })
    .trim()
    .notEmpty()
    .withMessage('Lokasi atau tautan wawancara tidak boleh kosong.')
    .isLength({ max: 255 })
    .withMessage('Lokasi atau tautan maksimal 255 karakter.'),
  body('notes')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Catatan wawancara maksimal 2000 karakter.'),
  body('status')
    .optional({ values: 'null' })
    .trim()
    .toUpperCase()
    .isIn(VALID_STATUSES)
    .withMessage(`status harus salah satu dari: ${VALID_STATUSES.join(', ')}.`),
];

module.exports = {
  interviewIdParamValidator,
  createInterviewValidator,
  updateInterviewValidator,
};
