const { Op } = require('sequelize');
const { Skill, StudentSkill } = require('../models');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const VALID_LEVELS = Object.values(StudentSkill.PROFICIENCY_LEVELS);

/**
 * Search katalog master skills baku (shared Student & Recruiter).
 * GET /api/skills?q=&category=
 */
const catalog = asyncHandler(async (req, res) => {
  const where = {};
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

  if (q) {
    where[Op.or] = [
      { name: { [Op.iLike]: `%${q}%` } },
      { category: { [Op.iLike]: `%${q}%` } },
    ];
  }

  if (category) {
    where.category = { [Op.iLike]: category };
  }

  const skills = await Skill.findAll({
    where,
    attributes: ['id', 'name', 'category'],
    order: [
      ['category', 'ASC'],
      ['name', 'ASC'],
    ],
  });

  return res.status(200).json({
    success: true,
    data: skills,
  });
});

/**
 * Read & Search daftar skill milik Student (CRUDS #1).
 * GET /api/me/skills?q=&category=&proficiency_level=
 */
const mySkills = asyncHandler(async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const level = typeof req.query.proficiency_level === 'string'
    ? req.query.proficiency_level.trim().toUpperCase()
    : '';

  const skillWhere = {};
  if (q) {
    skillWhere[Op.or] = [
      { name: { [Op.iLike]: `%${q}%` } },
      { category: { [Op.iLike]: `%${q}%` } },
    ];
  }
  if (category) {
    skillWhere.category = { [Op.iLike]: category };
  }

  const throughWhere = {};
  if (level && VALID_LEVELS.includes(level)) {
    throughWhere.proficiency_level = level;
  }

  const skills = await req.user.getSkills({
    where: skillWhere,
    through: {
      attributes: ['proficiency_level'],
      ...(Object.keys(throughWhere).length ? { where: throughWhere } : {}),
    },
    order: [['name', 'ASC']],
  });

  const data = skills.map((skill) => ({
    skill_id: skill.id,
    name: skill.name,
    category: skill.category,
    proficiency_level: skill.StudentSkill.proficiency_level,
  }));

  return res.status(200).json({
    success: true,
    data,
  });
});

/**
 * Create: tambahkan skill dari katalog master ke profil Student.
 * POST /api/me/skills
 */
const store = asyncHandler(async (req, res) => {
  const { skill_id: skillId, proficiency_level: proficiencyLevel } = req.body;

  const skill = await Skill.findByPk(skillId);
  if (!skill) {
    throw new AppError('Skill harus dipilih dari katalog baku yang tersedia.', 422, {
      skill_id: ['Skill tidak ditemukan di katalog master.'],
    });
  }

  const existing = await StudentSkill.findOne({
    where: { student_id: req.user.id, skill_id: skillId },
  });

  if (existing) {
    throw new AppError('Skill ini sudah ada di profil kamu.', 422, {
      skill_id: ['Skill sudah ditambahkan sebelumnya.'],
    });
  }

  await StudentSkill.create({
    student_id: req.user.id,
    skill_id: skillId,
    proficiency_level: proficiencyLevel,
  });

  return res.status(201).json({
    success: true,
    message: 'Skill berhasil ditambahkan.',
    data: {
      skill_id: skill.id,
      name: skill.name,
      category: skill.category,
      proficiency_level: proficiencyLevel,
    },
  });
});

/**
 * Update: ubah proficiency_level skill pada profil Student.
 * PUT /api/me/skills/:skillId
 */
const update = asyncHandler(async (req, res) => {
  const skillId = Number.parseInt(req.params.skillId, 10);
  const { proficiency_level: proficiencyLevel } = req.body;

  const studentSkill = await StudentSkill.findOne({
    where: { student_id: req.user.id, skill_id: skillId },
  });

  if (!studentSkill) {
    throw new AppError('Skill tidak ditemukan pada profil kamu.', 404);
  }

  await studentSkill.update({ proficiency_level: proficiencyLevel });
  const skill = await Skill.findByPk(skillId);

  return res.status(200).json({
    success: true,
    message: 'Tingkat penguasaan skill berhasil diperbarui.',
    data: {
      skill_id: skill.id,
      name: skill.name,
      category: skill.category,
      proficiency_level: proficiencyLevel,
    },
  });
});

/**
 * Delete: hapus relasi skill dari student_skills tanpa menghapus katalog master.
 * DELETE /api/me/skills/:skillId
 */
const destroy = asyncHandler(async (req, res) => {
  const skillId = Number.parseInt(req.params.skillId, 10);

  const deletedCount = await StudentSkill.destroy({
    where: { student_id: req.user.id, skill_id: skillId },
  });

  if (deletedCount === 0) {
    throw new AppError('Skill tidak ditemukan pada profil kamu.', 404);
  }

  return res.status(200).json({
    success: true,
    message: 'Skill berhasil dihapus dari profil.',
  });
});

module.exports = {
  catalog,
  mySkills,
  store,
  update,
  destroy,
};
