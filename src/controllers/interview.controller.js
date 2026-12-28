const { Op } = require('sequelize');
const {
  sequelize,
  Interview,
  Application,
  ApplicationStatusHistory,
  Vacancy,
  Company,
  User,
} = require('../models');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const VALID_STATUSES = Object.values(Interview.STATUSES);

const formatInterview = (interview) => ({
  id: interview.id,
  application_id: interview.application_id,
  interview_at: interview.interview_at,
  location_or_link: interview.location_or_link,
  notes: interview.notes,
  status: interview.status,
  application: interview.application
    ? {
        id: interview.application.id,
        status: interview.application.status,
        student: interview.application.student
          ? {
              id: interview.application.student.id,
              name: interview.application.student.name,
              email: interview.application.student.email,
              phone: interview.application.student.phone,
            }
          : undefined,
        vacancy: interview.application.vacancy
          ? {
              id: interview.application.vacancy.id,
              title: interview.application.vacancy.title,
              location: interview.application.vacancy.location,
              work_mode: interview.application.vacancy.work_mode,
              company: interview.application.vacancy.company
                ? {
                    id: interview.application.vacancy.company.id,
                    name: interview.application.vacancy.company.name,
                  }
                : null,
            }
          : null,
      }
    : null,
  created_at: interview.created_at,
  updated_at: interview.updated_at,
});

const getHydratedInterview = (id) =>
  Interview.findByPk(id, {
    include: [
      {
        model: Application,
        as: 'application',
        include: [
          { model: User, as: 'student', attributes: ['id', 'name', 'email', 'phone'] },
          {
            model: Vacancy,
            as: 'vacancy',
            include: [{ model: Company, as: 'company' }],
          },
        ],
      },
    ],
  });

/**
 * Read & Search jadwal wawancara (CRUDS #5).
 * GET /api/interviews?q=&status=&from=&to=
 */
const index = asyncHandler(async (req, res) => {
  const user = req.user;
  const where = {};

  const status = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
  if (status && VALID_STATUSES.includes(status)) {
    where.status = status;
  }

  const fromDate = req.query.from ? new Date(req.query.from) : null;
  const toDate = req.query.to ? new Date(req.query.to) : null;
  if (fromDate && !Number.isNaN(fromDate.getTime()) && toDate && !Number.isNaN(toDate.getTime())) {
    where.interview_at = { [Op.between]: [fromDate, toDate] };
  } else if (fromDate && !Number.isNaN(fromDate.getTime())) {
    where.interview_at = { [Op.gte]: fromDate };
  } else if (toDate && !Number.isNaN(toDate.getTime())) {
    where.interview_at = { [Op.lte]: toDate };
  }

  let company = null;
  if (user.isRecruiter()) {
    company = await Company.findOne({ where: { recruiter_id: user.id } });
    if (!company) {
      return res.status(200).json({ success: true, data: [] });
    }
  }

  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q) {
    where[Op.or] = [
      { location_or_link: { [Op.iLike]: `%${q}%` } },
      { notes: { [Op.iLike]: `%${q}%` } },
      { '$application.vacancy.title$': { [Op.iLike]: `%${q}%` } },
      ...(user.isStudent()
        ? [{ '$application.vacancy.company.name$': { [Op.iLike]: `%${q}%` } }]
        : [{ '$application.student.name$': { [Op.iLike]: `%${q}%` } }]),
    ];
  }

  const interviews = await Interview.findAll({
    where,
    include: [
      {
        model: Application,
        as: 'application',
        required: true,
        ...(user.isStudent() ? { where: { student_id: user.id } } : {}),
        include: [
          { model: User, as: 'student', attributes: ['id', 'name', 'email', 'phone'] },
          {
            model: Vacancy,
            as: 'vacancy',
            required: Boolean(company),
            ...(company ? { where: { company_id: company.id } } : {}),
            include: [{ model: Company, as: 'company' }],
          },
        ],
      },
    ],
    order: [['interview_at', 'ASC']],
  });

  return res.status(200).json({
    success: true,
    data: interviews.map(formatInterview),
  });
});

/**
 * Detail jadwal wawancara (Student pemilik atau Recruiter perusahaan terkait).
 * GET /api/interviews/:id
 */
const show = asyncHandler(async (req, res) => {
  const interview = await getHydratedInterview(req.params.id);
  if (!interview) {
    throw new AppError('Jadwal wawancara tidak ditemukan.', 404);
  }

  if (req.user.isStudent()) {
    if (interview.application?.student_id !== req.user.id) {
      throw new AppError('Anda tidak berwenang mengakses jadwal wawancara milik Student lain.', 403);
    }
  } else {
    const company = await Company.findOne({ where: { recruiter_id: req.user.id } });
    if (!company || interview.application?.vacancy?.company_id !== company.id) {
      throw new AppError('Anda tidak berwenang mengakses jadwal wawancara milik perusahaan lain.', 403);
    }
  }

  return res.status(200).json({
    success: true,
    data: formatInterview(interview),
  });
});

/**
 * Create jadwal wawancara (Recruiter only) + otomatis promosikan lamaran ke INTERVIEW.
 * POST /api/interviews
 */
const store = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ where: { recruiter_id: req.user.id } });
  if (!company) {
    throw new AppError('Profil perusahaan belum tersedia untuk akun Recruiter ini.', 422);
  }

  const application = await Application.findByPk(req.body.application_id, {
    include: [{ model: Vacancy, as: 'vacancy' }],
  });

  if (!application) {
    throw new AppError('Lamaran tidak ditemukan.', 404);
  }

  if (application.vacancy?.company_id !== company.id) {
    throw new AppError('Anda tidak berwenang menjadwalkan wawancara untuk lamaran perusahaan lain.', 403);
  }

  if (application.status === Application.STATUSES.DRAFT || application.isTerminal()) {
    throw new AppError(
      `Tidak dapat menjadwalkan wawancara untuk lamaran berstatus ${application.status}.`,
      422
    );
  }

  const existing = await Interview.findOne({ where: { application_id: application.id } });
  if (existing) {
    throw new AppError(
      'Jadwal wawancara untuk lamaran ini sudah ada. Gunakan PUT /api/interviews/:id untuk mengubah jadwal.',
      409
    );
  }

  const interviewAt = new Date(req.body.interview_at);
  if (interviewAt.getTime() <= Date.now()) {
    throw new AppError('Waktu wawancara (interview_at) harus berada di waktu mendatang.', 422, {
      interview_at: ['Pilih jadwal wawancara di masa mendatang.'],
    });
  }

  const created = await sequelize.transaction(async (transaction) => {
    const interview = await Interview.create(
      {
        application_id: application.id,
        interview_at: interviewAt,
        location_or_link: req.body.location_or_link.trim(),
        notes: req.body.notes ? req.body.notes.trim() : null,
        status: Interview.STATUSES.SCHEDULED,
      },
      { transaction }
    );

    if (application.status !== Application.STATUSES.INTERVIEW) {
      const fromStatus = application.status;
      await application.update({ status: Application.STATUSES.INTERVIEW }, { transaction });
      await ApplicationStatusHistory.create(
        {
          application_id: application.id,
          from_status: fromStatus,
          to_status: Application.STATUSES.INTERVIEW,
          changed_by: req.user.id,
          note: `Jadwal wawancara dibuat pada ${interviewAt.toISOString()}.`,
          changed_at: new Date(),
        },
        { transaction }
      );
    }

    return interview;
  });

  const hydrated = await getHydratedInterview(created.id);

  return res.status(201).json({
    success: true,
    message: 'Jadwal wawancara berhasil dibuat.',
    data: formatInterview(hydrated),
  });
});

/**
 * Update jadwal, lokasi/link, catatan, atau status wawancara (Recruiter pemilik perusahaan).
 * PUT /api/interviews/:id
 */
const update = asyncHandler(async (req, res) => {
  const interview = await getHydratedInterview(req.params.id);
  if (!interview) {
    throw new AppError('Jadwal wawancara tidak ditemukan.', 404);
  }

  const company = await Company.findOne({ where: { recruiter_id: req.user.id } });
  if (!company || interview.application?.vacancy?.company_id !== company.id) {
    throw new AppError('Anda tidak berwenang mengubah jadwal wawancara milik perusahaan lain.', 403);
  }

  const updates = {};
  if (req.body.interview_at) {
    updates.interview_at = new Date(req.body.interview_at);
  }
  if (req.body.location_or_link) {
    updates.location_or_link = req.body.location_or_link.trim();
  }
  if (Object.prototype.hasOwnProperty.call(req.body, 'notes')) {
    updates.notes = req.body.notes ? req.body.notes.trim() : null;
  }
  if (req.body.status) {
    updates.status = req.body.status;
  }

  await interview.update(updates);
  const hydrated = await getHydratedInterview(interview.id);

  return res.status(200).json({
    success: true,
    message: 'Jadwal wawancara berhasil diperbarui.',
    data: formatInterview(hydrated),
  });
});

/**
 * Delete jadwal wawancara (Recruiter pemilik perusahaan).
 * DELETE /api/interviews/:id
 */
const destroy = asyncHandler(async (req, res) => {
  const interview = await getHydratedInterview(req.params.id);
  if (!interview) {
    throw new AppError('Jadwal wawancara tidak ditemukan.', 404);
  }

  const company = await Company.findOne({ where: { recruiter_id: req.user.id } });
  if (!company || interview.application?.vacancy?.company_id !== company.id) {
    throw new AppError('Anda tidak berwenang menghapus jadwal wawancara milik perusahaan lain.', 403);
  }

  if (interview.status === Interview.STATUSES.COMPLETED) {
    throw new AppError('Jadwal wawancara yang sudah COMPLETED tidak dapat dihapus demi menjaga riwayat seleksi.', 422);
  }

  await interview.destroy();

  return res.status(200).json({
    success: true,
    message: 'Jadwal wawancara berhasil dihapus.',
  });
});

module.exports = {
  index,
  show,
  store,
  update,
  destroy,
  formatInterview,
};
