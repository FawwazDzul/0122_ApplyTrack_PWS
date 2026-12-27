const { body, param } = require('express-validator');
const { StudentSkill } = require('../models');

const VALID_LEVELS = Object.values(StudentSkill.PROFICIENCY_LEVELS);

const addStudentSkillValidator = [
  body('skill_id')
    .notEmpty()
    .withMessage('skill_id wajib diisi.')
    .isInt({ min: 1 })
    .withMessage('skill_id harus berupa bilangan bulat positif.')
    .toInt(),
  body('proficiency_level')
    .trim()
    .toUpperCase()
    .isIn(VALID_LEVELS)
    .withMessage(`proficiency_level harus salah satu dari: ${VALID_LEVELS.join(', ')}.`),
];

const updateStudentSkillValidator = [
  param('skillId')
    .isInt({ min: 1 })
    .withMessage('Parameter skillId tidak valid.')
    .toInt(),
  body('proficiency_level')
    .trim()
    .toUpperCase()
    .isIn(VALID_LEVELS)
    .withMessage(`proficiency_level harus salah satu dari: ${VALID_LEVELS.join(', ')}.`),
];

const skillIdParamValidator = [
  param('skillId')
    .isInt({ min: 1 })
    .withMessage('Parameter skillId tidak valid.')
    .toInt(),
];

module.exports = {
  addStudentSkillValidator,
  updateStudentSkillValidator,
  skillIdParamValidator,
};
