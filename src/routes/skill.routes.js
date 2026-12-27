const express = require('express');
const skillController = require('../controllers/skill.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  addStudentSkillValidator,
  updateStudentSkillValidator,
  skillIdParamValidator,
} = require('../validators/skill.validator');
const { User } = require('../models');

const router = express.Router();

// Katalog master skill (shared Student & Recruiter)
router.get('/skills', authenticate, skillController.catalog);

// CRUDS #1: Student Skills
router.get('/me/skills', authenticate, authorize(User.ROLES.STUDENT), skillController.mySkills);
router.post(
  '/me/skills',
  authenticate,
  authorize(User.ROLES.STUDENT),
  addStudentSkillValidator,
  validate,
  skillController.store
);
router.put(
  '/me/skills/:skillId',
  authenticate,
  authorize(User.ROLES.STUDENT),
  updateStudentSkillValidator,
  validate,
  skillController.update
);
router.delete(
  '/me/skills/:skillId',
  authenticate,
  authorize(User.ROLES.STUDENT),
  skillIdParamValidator,
  validate,
  skillController.destroy
);

module.exports = router;
