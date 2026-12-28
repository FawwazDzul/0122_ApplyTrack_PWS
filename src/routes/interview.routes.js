const express = require('express');
const interviewController = require('../controllers/interview.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  interviewIdParamValidator,
  createInterviewValidator,
  updateInterviewValidator,
} = require('../validators/interview.validator');
const { User } = require('../models');

const router = express.Router();

// CRUDS #5: Interviews (Read & Search scoped by role)
router.get('/interviews', authenticate, interviewController.index);
router.get(
  '/interviews/:id',
  authenticate,
  interviewIdParamValidator,
  validate,
  interviewController.show
);

// Recruiter-only Interview Management
router.post(
  '/interviews',
  authenticate,
  authorize(User.ROLES.RECRUITER),
  createInterviewValidator,
  validate,
  interviewController.store
);
router.put(
  '/interviews/:id',
  authenticate,
  authorize(User.ROLES.RECRUITER),
  updateInterviewValidator,
  validate,
  interviewController.update
);
router.delete(
  '/interviews/:id',
  authenticate,
  authorize(User.ROLES.RECRUITER),
  interviewIdParamValidator,
  validate,
  interviewController.destroy
);

module.exports = router;
