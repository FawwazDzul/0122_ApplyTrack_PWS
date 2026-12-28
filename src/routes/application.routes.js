const express = require('express');
const applicationController = require('../controllers/application.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  applicationIdParamValidator,
  createApplicationValidator,
  updateApplicationValidator,
} = require('../validators/application.validator');
const { User } = require('../models');

const router = express.Router();

// CRUDS #4: Applications (Read & Search scoped by role)
router.get('/applications', authenticate, applicationController.index);
router.get(
  '/applications/:id',
  authenticate,
  applicationIdParamValidator,
  validate,
  applicationController.show
);

// Student-only Application CRUD
router.post(
  '/applications',
  authenticate,
  authorize(User.ROLES.STUDENT),
  createApplicationValidator,
  validate,
  applicationController.store
);
router.put(
  '/applications/:id',
  authenticate,
  authorize(User.ROLES.STUDENT),
  updateApplicationValidator,
  validate,
  applicationController.update
);
router.delete(
  '/applications/:id',
  authenticate,
  authorize(User.ROLES.STUDENT),
  applicationIdParamValidator,
  validate,
  applicationController.destroy
);

module.exports = router;
