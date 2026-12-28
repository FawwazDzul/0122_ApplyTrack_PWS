const express = require('express');
const applicationController = require('../controllers/application.controller');
const reviewController = require('../controllers/review.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  applicationIdParamValidator,
  createApplicationValidator,
  updateApplicationValidator,
  withdrawApplicationValidator,
  updateApplicationStatusValidator,
  reviewValidator,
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

// Workflow transitions & audit trail
router.post(
  '/applications/:id/submit',
  authenticate,
  authorize(User.ROLES.STUDENT),
  applicationIdParamValidator,
  validate,
  applicationController.submit
);
router.post(
  '/applications/:id/withdraw',
  authenticate,
  authorize(User.ROLES.STUDENT),
  withdrawApplicationValidator,
  validate,
  applicationController.withdraw
);
router.patch(
  '/applications/:id/status',
  authenticate,
  authorize(User.ROLES.RECRUITER),
  updateApplicationStatusValidator,
  validate,
  applicationController.updateStatus
);
router.get(
  '/applications/:id/histories',
  authenticate,
  applicationIdParamValidator,
  validate,
  applicationController.histories
);

// Application Reviews / Recruiter Feedback
router.get(
  '/applications/:id/review',
  authenticate,
  applicationIdParamValidator,
  validate,
  reviewController.show
);
router.post(
  '/applications/:id/review',
  authenticate,
  authorize(User.ROLES.RECRUITER),
  reviewValidator,
  validate,
  reviewController.store
);
router.put(
  '/applications/:id/review',
  authenticate,
  authorize(User.ROLES.RECRUITER),
  reviewValidator,
  validate,
  reviewController.update
);

module.exports = router;
