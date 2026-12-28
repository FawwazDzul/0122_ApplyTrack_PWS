const { body, param } = require('express-validator');
const { Application } = require('../models');

const RECRUITER_TRANSITION_STATUSES = [
  Application.STATUSES.UNDER_REVIEW,
  Application.STATUSES.INTERVIEW,
  Application.STATUSES.ACCEPTED,
  Application.STATUSES.REJECTED,
];

const applicationIdParamValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID lamaran tidak valid.').toInt(),
];

const createApplicationValidator = [
  body('vacancy_id')
    .notEmpty()
    .withMessage('vacancy_id wajib diisi.')
    .isInt({ min: 1 })
    .withMessage('vacancy_id harus berupa bilangan bulat positif.')
    .toInt(),
  body('cv_document_id')
    .optional({ values: 'null' })
    .isInt({ min: 1 })
    .withMessage('cv_document_id harus berupa bilangan bulat positif.')
    .toInt(),
  body('portfolio_document_id')
    .optional({ values: 'null' })
    .isInt({ min: 1 })
    .withMessage('portfolio_document_id harus berupa bilangan bulat positif.')
    .toInt(),
  body('submit')
    .optional()
    .isBoolean()
    .withMessage('Field submit harus berupa boolean.')
    .toBoolean(),
];

const updateApplicationValidator = [
  ...applicationIdParamValidator,
  body('cv_document_id')
    .optional({ values: 'null' })
    .isInt({ min: 1 })
    .withMessage('cv_document_id harus berupa bilangan bulat positif.')
    .toInt(),
  body('portfolio_document_id')
    .optional({ values: 'null' })
    .isInt({ min: 1 })
    .withMessage('portfolio_document_id harus berupa bilangan bulat positif.')
    .toInt(),
];

const withdrawApplicationValidator = [
  ...applicationIdParamValidator,
  body('note')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Catatan penarikan lamaran maksimal 500 karakter.'),
];

const updateApplicationStatusValidator = [
  ...applicationIdParamValidator,
  body('status')
    .trim()
    .toUpperCase()
    .isIn(RECRUITER_TRANSITION_STATUSES)
    .withMessage(`status harus salah satu dari: ${RECRUITER_TRANSITION_STATUSES.join(', ')}.`),
  body('note')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Catatan perubahan status maksimal 1000 karakter.'),
];

const reviewValidator = [
  ...applicationIdParamValidator,
  body('cv_rating')
    .notEmpty()
    .withMessage('cv_rating wajib diisi (1-5).')
    .isInt({ min: 1, max: 5 })
    .withMessage('cv_rating harus bilangan bulat antara 1 hingga 5.')
    .toInt(),
  body('skill_rating')
    .notEmpty()
    .withMessage('skill_rating wajib diisi (1-5).')
    .isInt({ min: 1, max: 5 })
    .withMessage('skill_rating harus bilangan bulat antara 1 hingga 5.')
    .toInt(),
  body('portfolio_rating')
    .optional({ values: 'null' })
    .isInt({ min: 1, max: 5 })
    .withMessage('portfolio_rating harus bilangan bulat antara 1 hingga 5.')
    .toInt(),
  body('comment')
    .trim()
    .notEmpty()
    .withMessage('Komentar ulasan wajib diisi.')
    .isLength({ max: 2000 })
    .withMessage('Komentar ulasan maksimal 2000 karakter.'),
];

module.exports = {
  applicationIdParamValidator,
  createApplicationValidator,
  updateApplicationValidator,
  withdrawApplicationValidator,
  updateApplicationStatusValidator,
  reviewValidator,
};
