const { body, param } = require('express-validator');
const { Vacancy } = require('../models');

const VALID_WORK_MODES = Object.values(Vacancy.WORK_MODES);
const VALID_STATUSES = Object.values(Vacancy.STATUSES);

const baseVacancyRules = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Judul lowongan wajib diisi.')
    .isLength({ max: 150 })
    .withMessage('Judul lowongan maksimal 150 karakter.'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Deskripsi lowongan wajib diisi.'),
  body('requirements')
    .trim()
    .notEmpty()
    .withMessage('Persyaratan lowongan wajib diisi.'),
  body('location')
    .trim()
    .notEmpty()
    .withMessage('Lokasi magang wajib diisi.')
    .isLength({ max: 150 })
    .withMessage('Lokasi maksimal 150 karakter.'),
  body('work_mode')
    .trim()
    .toUpperCase()
    .isIn(VALID_WORK_MODES)
    .withMessage(`work_mode harus salah satu dari: ${VALID_WORK_MODES.join(', ')}.`),
  body('deadline')
    .notEmpty()
    .withMessage('Deadline pendaftaran wajib diisi.')
    .isISO8601()
    .withMessage('Format deadline harus tanggal ISO 8601 yang valid.'),
  body('skill_ids')
    .optional({ values: 'null' })
    .isArray()
    .withMessage('skill_ids harus berupa array ID skill.'),
  body('skill_ids.*')
    .isInt({ min: 1 })
    .withMessage('Setiap elemen skill_ids harus berupa bilangan bulat positif.')
    .toInt(),
];

const createVacancyValidator = [
  ...baseVacancyRules,
  body('status')
    .optional({ values: 'null' })
    .trim()
    .toUpperCase()
    .isIn(VALID_STATUSES)
    .withMessage(`status harus salah satu dari: ${VALID_STATUSES.join(', ')}.`),
];

const updateVacancyValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID lowongan tidak valid.').toInt(),
  ...baseVacancyRules,
  body('status')
    .trim()
    .toUpperCase()
    .isIn(VALID_STATUSES)
    .withMessage(`status wajib diisi dan harus salah satu dari: ${VALID_STATUSES.join(', ')}.`),
];

const vacancyIdParamValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID lowongan tidak valid.').toInt(),
];

module.exports = {
  createVacancyValidator,
  updateVacancyValidator,
  vacancyIdParamValidator,
};
