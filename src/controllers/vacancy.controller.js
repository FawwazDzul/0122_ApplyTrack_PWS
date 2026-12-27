const { Op } = require('sequelize');
const {
  sequelize,
  Vacancy,
  Company,
  Skill,
  StudentSkill,
  Application,
} = require('../models');
const { calculateSkillMatch } = require('../services/skillMatching.service');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const VALID_WORK_MODES = Object.values(Vacancy.WORK_MODES);
const VALID_STATUSES = Object.values(Vacancy.STATUSES);

const formatVacancy = (
  vacancy,
  user,
  { studentSkillIds = [], studentApplication = null, submittedApplicationsCount = 0 } = {}
) => {
  const skills = (vacancy.skills || [])
    .map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  const payload = {
    id: vacancy.id,
    company_id: vacancy.company_id,
    title: vacancy.title,
    description: vacancy.description,
    requirements: vacancy.requirements,
    location: vacancy.location,
    work_mode: vacancy.work_mode,
    deadline: vacancy.deadline,
    status: vacancy.status,
    is_accepting_applications: vacancy.isAcceptingApplications(),
    company: vacancy.company
      ? {
          id: vacancy.company.id,
          name: vacancy.company.name,
          industry: vacancy.company.industry,
          description: vacancy.company.description,
          address: vacancy.company.address,
          website: vacancy.company.website,
        }
      : null,
    required_skills: skills,
    created_at: vacancy.created_at,
    updated_at: vacancy.updated_at,
  };

  if (user.isStudent()) {
    payload.skill_matching = calculateSkillMatch(skills, studentSkillIds);
    payload.existing_application = studentApplication
      ? {
          id: studentApplication.id,
          status: studentApplication.status,
        }
      : null;
  } else {
    payload.submitted_applications_count = submittedApplicationsCount;
  }

  return payload;
};

const validateSkillIdsExist = async (skillIds) => {
  if (!Array.isArray(skillIds) || skillIds.length === 0) return [];
  const uniqueIds = [...new Set(skillIds.map((id) => Number(id)))];
  const foundSkills = await Skill.findAll({
    where: { id: { [Op.in]: uniqueIds } },
    attributes: ['id'],
  });

  if (foundSkills.length !== uniqueIds.length) {
    throw new AppError('Terdapat skill_id yang tidak terdaftar di katalog master.', 422, {
      skill_ids: ['Pastikan seluruh skill_ids valid dan terdaftar di katalog master skills.'],
    });
  }

  return uniqueIds;
};

/**
 * Read & Search lowongan (CRUDS #2).
 * GET /api/vacancies?q=&location=&work_mode=&status=
 */
const index = asyncHandler(async (req, res) => {
  const user = req.user;
  const where = {};

  if (user.isRecruiter()) {
    const company = await Company.findOne({ where: { recruiter_id: user.id } });
    if (!company) {
      return res.status(200).json({ success: true, data: [] });
    }

    where.company_id = company.id;

    const status = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
    if (status && VALID_STATUSES.includes(status)) {
      where.status = status;
    }
  } else {
    // Student hanya melihat lowongan OPEN sebelum deadline (FR-VAC-04)
    where.status = Vacancy.STATUSES.OPEN;
    where.deadline = { [Op.gte]: new Date() };
  }

  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q) {
    where[Op.or] = [
      { title: { [Op.iLike]: `%${q}%` } },
      { location: { [Op.iLike]: `%${q}%` } },
      { description: { [Op.iLike]: `%${q}%` } },
      { '$company.name$': { [Op.iLike]: `%${q}%` } },
    ];
  }

  const location = typeof req.query.location === 'string' ? req.query.location.trim() : '';
  if (location) {
    where.location = { [Op.iLike]: `%${location}%` };
  }

  const workMode = typeof req.query.work_mode === 'string' ? req.query.work_mode.trim().toUpperCase() : '';
  if (workMode && VALID_WORK_MODES.includes(workMode)) {
    where.work_mode = workMode;
  }

  const vacancies = await Vacancy.findAll({
    where,
    include: [
      { model: Company, as: 'company' },
      { model: Skill, as: 'skills', through: { attributes: [] } },
    ],
    order: [['created_at', 'DESC']],
  });

  const vacancyIds = vacancies.map((v) => v.id);

  let studentSkillIds = [];
  const existingAppsMap = new Map();
  const submittedCountsMap = new Map();

  if (user.isStudent()) {
    const studentSkills = await StudentSkill.findAll({
      where: { student_id: user.id },
      attributes: ['skill_id'],
    });
    studentSkillIds = studentSkills.map((item) => item.skill_id);

    if (vacancyIds.length > 0) {
      const existingApps = await Application.findAll({
        where: {
          student_id: user.id,
          vacancy_id: { [Op.in]: vacancyIds },
        },
        attributes: ['id', 'vacancy_id', 'status'],
      });
      existingApps.forEach((app) => existingAppsMap.set(app.vacancy_id, app));
    }
  } else if (vacancyIds.length > 0) {
    const counts = await Application.findAll({
      where: {
        vacancy_id: { [Op.in]: vacancyIds },
        status: { [Op.ne]: Application.STATUSES.DRAFT },
      },
      attributes: [
        'vacancy_id',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      group: ['vacancy_id'],
      raw: true,
    });
    counts.forEach((row) => submittedCountsMap.set(Number(row.vacancy_id), Number(row.count)));
  }

  const data = vacancies.map((vacancy) =>
    formatVacancy(vacancy, user, {
      studentSkillIds,
      studentApplication: existingAppsMap.get(vacancy.id) || null,
      submittedApplicationsCount: submittedCountsMap.get(vacancy.id) || 0,
    })
  );

  return res.status(200).json({
    success: true,
    data,
  });
});

/**
 * Detail lowongan + perusahaan + Non-AI Skill Matching (Student).
 * GET /api/vacancies/:id
 */
const show = asyncHandler(async (req, res) => {
  const user = req.user;
  const vacancy = await Vacancy.findByPk(req.params.id, {
    include: [
      { model: Company, as: 'company' },
      { model: Skill, as: 'skills', through: { attributes: [] } },
    ],
  });

  if (!vacancy) {
    throw new AppError('Lowongan tidak ditemukan.', 404);
  }

  if (user.isRecruiter()) {
    const company = await Company.findOne({ where: { recruiter_id: user.id } });
    if (!company || vacancy.company_id !== company.id) {
      throw new AppError('Anda tidak berwenang mengakses lowongan milik perusahaan lain.', 403);
    }

    const submittedCount = await Application.count({
      where: {
        vacancy_id: vacancy.id,
        status: { [Op.ne]: Application.STATUSES.DRAFT },
      },
    });

    return res.status(200).json({
      success: true,
      data: formatVacancy(vacancy, user, { submittedApplicationsCount: submittedCount }),
    });
  }

  const studentApplication = await Application.findOne({
    where: { student_id: user.id, vacancy_id: vacancy.id },
  });

  if (vacancy.status === Vacancy.STATUSES.DRAFT && !studentApplication) {
    throw new AppError('Lowongan tidak ditemukan.', 404);
  }

  const studentSkills = await StudentSkill.findAll({
    where: { student_id: user.id },
    attributes: ['skill_id'],
  });
  const studentSkillIds = studentSkills.map((item) => item.skill_id);

  return res.status(200).json({
    success: true,
    data: formatVacancy(vacancy, user, { studentSkillIds, studentApplication }),
  });
});

/**
 * Create lowongan baru (Recruiter only).
 * POST /api/vacancies
 */
const store = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ where: { recruiter_id: req.user.id } });
  if (!company) {
    throw new AppError('Profil perusahaan belum tersedia untuk akun Recruiter ini.', 422);
  }

  const status = req.body.status || Vacancy.STATUSES.DRAFT;
  const deadline = new Date(req.body.deadline);

  if (status === Vacancy.STATUSES.OPEN && deadline.getTime() <= Date.now()) {
    throw new AppError('Deadline tidak boleh di masa lalu untuk lowongan berstatus OPEN.', 422, {
      deadline: ['Deadline harus berada di waktu mendatang untuk lowongan OPEN.'],
    });
  }

  const skillIds =
    req.body.skill_ids !== undefined ? await validateSkillIdsExist(req.body.skill_ids) : null;

  const vacancy = await sequelize.transaction(async (transaction) => {
    const created = await Vacancy.create(
      {
        company_id: company.id,
        title: req.body.title.trim(),
        description: req.body.description.trim(),
        requirements: req.body.requirements.trim(),
        location: req.body.location.trim(),
        work_mode: req.body.work_mode,
        deadline,
        status,
      },
      { transaction }
    );

    if (skillIds !== null) {
      await created.setSkills(skillIds, { transaction });
    }

    return created;
  });

  const hydrated = await Vacancy.findByPk(vacancy.id, {
    include: [
      { model: Company, as: 'company' },
      { model: Skill, as: 'skills', through: { attributes: [] } },
    ],
  });

  return res.status(201).json({
    success: true,
    message: 'Lowongan berhasil dibuat.',
    data: formatVacancy(hydrated, req.user),
  });
});

/**
 * Update lowongan (Recruiter pemilik perusahaan).
 * PUT /api/vacancies/:id
 */
const update = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ where: { recruiter_id: req.user.id } });
  const vacancy = await Vacancy.findByPk(req.params.id);

  if (!vacancy) {
    throw new AppError('Lowongan tidak ditemukan.', 404);
  }

  if (!company || vacancy.company_id !== company.id) {
    throw new AppError('Anda tidak berwenang mengubah lowongan milik perusahaan lain.', 403);
  }

  const deadline = new Date(req.body.deadline);
  if (req.body.status === Vacancy.STATUSES.OPEN && deadline.getTime() <= Date.now()) {
    throw new AppError('Deadline tidak boleh di masa lalu untuk lowongan berstatus OPEN.', 422, {
      deadline: ['Deadline harus berada di waktu mendatang untuk lowongan OPEN.'],
    });
  }

  const skillIds =
    req.body.skill_ids !== undefined ? await validateSkillIdsExist(req.body.skill_ids) : null;

  await sequelize.transaction(async (transaction) => {
    await vacancy.update(
      {
        title: req.body.title.trim(),
        description: req.body.description.trim(),
        requirements: req.body.requirements.trim(),
        location: req.body.location.trim(),
        work_mode: req.body.work_mode,
        deadline,
        status: req.body.status,
      },
      { transaction }
    );

    if (skillIds !== null) {
      await vacancy.setSkills(skillIds, { transaction });
    }
  });

  const hydrated = await Vacancy.findByPk(vacancy.id, {
    include: [
      { model: Company, as: 'company' },
      { model: Skill, as: 'skills', through: { attributes: [] } },
    ],
  });

  return res.status(200).json({
    success: true,
    message: 'Lowongan berhasil diperbarui.',
    data: formatVacancy(hydrated, req.user),
  });
});

/**
 * Delete/Archive lowongan: jika sudah memiliki histori lamaran, arsipkan ke CLOSED (FR-VAC-02).
 * DELETE /api/vacancies/:id
 */
const destroy = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ where: { recruiter_id: req.user.id } });
  const vacancy = await Vacancy.findByPk(req.params.id);

  if (!vacancy) {
    throw new AppError('Lowongan tidak ditemukan.', 404);
  }

  if (!company || vacancy.company_id !== company.id) {
    throw new AppError('Anda tidak berwenang menghapus lowongan milik perusahaan lain.', 403);
  }

  const applicationCount = await Application.count({ where: { vacancy_id: vacancy.id } });

  if (applicationCount > 0) {
    await vacancy.update({ status: Vacancy.STATUSES.CLOSED });
    const hydrated = await Vacancy.findByPk(vacancy.id, {
      include: [
        { model: Company, as: 'company' },
        { model: Skill, as: 'skills', through: { attributes: [] } },
      ],
    });

    return res.status(200).json({
      success: true,
      action: 'archived',
      message: 'Lowongan telah memiliki histori lamaran sehingga diarsipkan menjadi CLOSED.',
      data: formatVacancy(hydrated, req.user),
    });
  }

  await vacancy.destroy();

  return res.status(200).json({
    success: true,
    action: 'deleted',
    message: 'Lowongan berhasil dihapus.',
  });
});

module.exports = {
  index,
  show,
  store,
  update,
  destroy,
  formatVacancy,
};
