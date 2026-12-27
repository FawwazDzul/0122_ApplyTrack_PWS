const express = require('express');
const profileController = require('../controllers/profile.controller');
const companyController = require('../controllers/company.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const { updateProfileValidator, updateCompanyValidator } = require('../validators/profile.validator');
const { User } = require('../models');

const router = express.Router();

router.get('/me', authenticate, profileController.show);
router.put(
  '/me',
  authenticate,
  authorize(User.ROLES.STUDENT),
  updateProfileValidator,
  validate,
  profileController.update
);

router.get('/companies', authenticate, authorize(User.ROLES.RECRUITER), companyController.show);
router.put(
  '/companies',
  authenticate,
  authorize(User.ROLES.RECRUITER),
  updateCompanyValidator,
  validate,
  companyController.update
);
router.put(
  '/companies/:id',
  authenticate,
  authorize(User.ROLES.RECRUITER),
  updateCompanyValidator,
  validate,
  companyController.update
);

module.exports = router;
