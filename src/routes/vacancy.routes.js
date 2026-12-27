const express = require('express');
const vacancyController = require('../controllers/vacancy.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  createVacancyValidator,
  updateVacancyValidator,
  vacancyIdParamValidator,
} = require('../validators/vacancy.validator');
const { User } = require('../models');

const router = express.Router();

// Read & Search Vacancies (role-scoped inside controller)
router.get('/vacancies', authenticate, vacancyController.index);
router.get('/vacancies/:id', authenticate, vacancyIdParamValidator, validate, vacancyController.show);

// Recruiter-only Vacancy Management (CRUDS #2)
router.post(
  '/vacancies',
  authenticate,
  authorize(User.ROLES.RECRUITER),
  createVacancyValidator,
  validate,
  vacancyController.store
);
router.put(
  '/vacancies/:id',
  authenticate,
  authorize(User.ROLES.RECRUITER),
  updateVacancyValidator,
  validate,
  vacancyController.update
);
router.delete(
  '/vacancies/:id',
  authenticate,
  authorize(User.ROLES.RECRUITER),
  vacancyIdParamValidator,
  validate,
  vacancyController.destroy
);

module.exports = router;
