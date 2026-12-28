const { Op } = require('sequelize');
const {
  sequelize,
  Application,
  Company,
  Document,
  Interview,
  Skill,
  StudentSkill,
  User,
  Vacancy,
} = require('../models');
const { calculateSkillMatch } = require('../services/skillMatching.service');
const asyncHandler = require('../utils/asyncHandler');

const buildStatusCounter = (rows, statuses) => {
  const counts = {};
  for (const status of statuses) {
    counts[status] = 0;
  }
  let total = 0;
  for (const row of rows) {
    const count = Number(row.count || 0);
    counts[row.status] = count;
    total += count;
  }
  return { total, by_status: counts };
};

/**
 * Ringkasan Dashboard sesuai peran (STUDENT & RECRUITER).
 * GET /api/dashboard
 */
const summary = asyncHandler(async (req, res) => {
  const user = req.user;
  const now = new Date();

  if (user.isStudent()) {
    const [
      studentSkills,
      activeDocumentsCount,
      applicationCounts,
      upcomingInterviews,
      openVacancies,
    ] = await Promise.all([
      StudentSkill.findAll({
        where: { student_id: user.id },
        attributes: ['skill_id'],
      }),
      Document.count({
        where: { user_id: user.id, is_archived: false },
      }),
      Application.findAll({
        where: { student_id: user.id },
        attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
        group: ['status'],
        raw: true,
      }),
      Interview.findAll({
        where: {
          status: Interview.STATUSES.SCHEDULED,
          interview_at: { [Op.gte]: now },
        },
        include: [
          {
            model: Application,
            as: 'application',
            required: true,
            where: { student_id: user.id },
            include: [
              {
                model: Vacancy,
                as: 'vacancy',
                include: [{ model: Company, as: 'company', attributes: ['id', 'name'] }],
              },
            ],
          },
        ],
        order: [['interview_at', 'ASC']],
        limit: 5,
      }),
      Vacancy.findAll({
        where: {
          status: Vacancy.STATUSES.OPEN,
          deadline: { [Op.gte]: now },
        },
        include: [
          { model: Company, as: 'company', attributes: ['id', 'name', 'industry'] },
          { model: Skill, as: 'skills', through: { attributes: [] } },
        ],
      }),
    ]);

    const studentSkillIds = studentSkills.map((s) => s.skill_id);
    const recommendedVacancies = openVacancies
      .map((vacancy) => {
        const match = calculateSkillMatch(vacancy.skills || [], studentSkillIds);
        return {
          id: vacancy.id,
          title: vacancy.title,
          location: vacancy.location,
          work_mode: vacancy.work_mode,
          deadline: vacancy.deadline,
          company: vacancy.company,
          skill_matching: match,
        };
      })
      .sort((a, b) => (b.skill_matching.match_percentage ?? -1) - (a.skill_matching.match_percentage ?? -1))
      .slice(0, 3);

    return res.status(200).json({
      success: true,
      role: user.role,
      data: {
        profile: {
          skills_count: studentSkillIds.length,
          active_documents_count: activeDocumentsCount,
        },
        applications: buildStatusCounter(applicationCounts, Object.values(Application.STATUSES)),
        upcoming_interviews: upcomingInterviews.map((iv) => ({
          id: iv.id,
          application_id: iv.application_id,
          interview_at: iv.interview_at,
          location_or_link: iv.location_or_link,
          vacancy_title: iv.application?.vacancy?.title || null,
          company_name: iv.application?.vacancy?.company?.name || null,
        })),
        recommended_vacancies: recommendedVacancies,
      },
    });
  }

  // RECRUITER Dashboard
  const company = await Company.findOne({ where: { recruiter_id: user.id } });
  if (!company) {
    return res.status(200).json({
      success: true,
      role: user.role,
      data: {
        company: null,
        vacancies: { total: 0, by_status: { DRAFT: 0, OPEN: 0, CLOSED: 0 } },
        applications: { total: 0, by_status: {} },
        upcoming_interviews: [],
      },
    });
  }

  const companyVacancies = await Vacancy.findAll({
    where: { company_id: company.id },
    attributes: ['id', 'status'],
    raw: true,
  });

  const vacancyIds = companyVacancies.map((v) => v.id);
  const vacancyStatusCounts = { DRAFT: 0, OPEN: 0, CLOSED: 0 };
  companyVacancies.forEach((v) => {
    vacancyStatusCounts[v.status] = (vacancyStatusCounts[v.status] || 0) + 1;
  });

  const recruiterStatuses = Object.values(Application.STATUSES).filter(
    (s) => s !== Application.STATUSES.DRAFT
  );

  const [applicationCounts, upcomingInterviews] = vacancyIds.length
    ? await Promise.all([
        Application.findAll({
          where: {
            vacancy_id: { [Op.in]: vacancyIds },
            status: { [Op.ne]: Application.STATUSES.DRAFT },
          },
          attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
          group: ['status'],
          raw: true,
        }),
        Interview.findAll({
          where: {
            status: Interview.STATUSES.SCHEDULED,
            interview_at: { [Op.gte]: now },
          },
          include: [
            {
              model: Application,
              as: 'application',
              required: true,
              where: { vacancy_id: { [Op.in]: vacancyIds } },
              include: [
                { model: User, as: 'student', attributes: ['id', 'name', 'email'] },
                { model: Vacancy, as: 'vacancy', attributes: ['id', 'title'] },
              ],
            },
          ],
          order: [['interview_at', 'ASC']],
          limit: 5,
        }),
      ])
    : [[], []];

  return res.status(200).json({
    success: true,
    role: user.role,
    data: {
      company: {
        id: company.id,
        name: company.name,
        industry: company.industry,
      },
      vacancies: {
        total: companyVacancies.length,
        by_status: vacancyStatusCounts,
      },
      applications: buildStatusCounter(applicationCounts, recruiterStatuses),
      upcoming_interviews: upcomingInterviews.map((iv) => ({
        id: iv.id,
        application_id: iv.application_id,
        interview_at: iv.interview_at,
        location_or_link: iv.location_or_link,
        student_name: iv.application?.student?.name || null,
        vacancy_title: iv.application?.vacancy?.title || null,
      })),
    },
  });
});

module.exports = {
  summary,
};
