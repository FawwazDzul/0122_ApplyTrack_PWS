const { Op } = require('sequelize');
const {
  sequelize,
  Application,
  ApplicationStatusHistory,
  ApplicationReview,
  Interview,
  Vacancy,
  Company,
  Document,
  User,
} = require('../models');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const VALID_STATUSES = Object.values(Application.STATUSES);

const formatDocSummary = (doc, req) => {
  if (!doc) return null;
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  return {
    id: doc.id,
    document_type: doc.document_type,
    original_file_name: doc.original_file_name,
    size_bytes: doc.size_bytes,
    is_archived: doc.is_archived,
    download_url: `${baseUrl}/api/documents/${doc.id}/download`,
  };
};

const formatApplication = (application, req) => ({
  id: application.id,
  student_id: application.student_id,
  vacancy_id: application.vacancy_id,
  cv_document_id: application.cv_document_id,
  portfolio_document_id: application.portfolio_document_id,
  status: application.status,
  submitted_at: application.submitted_at,
  student: application.student
    ? {
        id: application.student.id,
        name: application.student.name,
        email: application.student.email,
        phone: application.student.phone,
        bio: application.student.bio,
      }
    : undefined,
  vacancy: application.vacancy
    ? {
        id: application.vacancy.id,
        title: application.vacancy.title,
        location: application.vacancy.location,
        work_mode: application.vacancy.work_mode,
        deadline: application.vacancy.deadline,
        status: application.vacancy.status,
        company: application.vacancy.company
          ? {
              id: application.vacancy.company.id,
              name: application.vacancy.company.name,
              industry: application.vacancy.company.industry,
            }
          : null,
      }
    : null,
  cv_document: formatDocSummary(application.cvDocument, req),
  portfolio_document: formatDocSummary(application.portfolioDocument, req),
  interview: application.interview
    ? {
        id: application.interview.id,
        interview_at: application.interview.interview_at,
        location_or_link: application.interview.location_or_link,
        notes: application.interview.notes,
        status: application.interview.status,
      }
    : null,
  review: application.review
    ? {
        id: application.review.id,
        recruiter_id: application.review.recruiter_id,
        cv_rating: application.review.cv_rating,
        skill_rating: application.review.skill_rating,
        portfolio_rating: application.review.portfolio_rating,
        comment: application.review.comment,
        reviewed_at: application.review.reviewed_at,
      }
    : null,
  status_histories: Array.isArray(application.statusHistories)
    ? application.statusHistories.map((h) => ({
        id: h.id,
        from_status: h.from_status,
        to_status: h.to_status,
        changed_by: h.changed_by,
        actor: h.actor
          ? { id: h.actor.id, name: h.actor.name, role: h.actor.role }
          : null,
        note: h.note,
        changed_at: h.changed_at,
      }))
    : undefined,
  created_at: application.created_at,
  updated_at: application.updated_at,
});

const getHydratedApplication = (id, includeHistories = false) => {
  const include = [
    { model: User, as: 'student', attributes: ['id', 'name', 'email', 'phone', 'bio'] },
    {
      model: Vacancy,
      as: 'vacancy',
      include: [{ model: Company, as: 'company' }],
    },
    { model: Document, as: 'cvDocument' },
    { model: Document, as: 'portfolioDocument' },
    { model: Interview, as: 'interview' },
    { model: ApplicationReview, as: 'review' },
  ];

  if (includeHistories) {
    include.push({
      model: ApplicationStatusHistory,
      as: 'statusHistories',
      include: [{ model: User, as: 'actor', attributes: ['id', 'name', 'role'] }],
    });
  }

  return Application.findByPk(id, {
    include,
    ...(includeHistories
      ? { order: [[{ model: ApplicationStatusHistory, as: 'statusHistories' }, 'changed_at', 'ASC']] }
      : {}),
  });
};

const validateStudentDocument = async (userId, documentId, expectedType, fieldName) => {
  if (documentId === undefined || documentId === null) return null;

  const doc = await Document.findByPk(documentId);
  if (!doc || doc.user_id !== userId) {
    throw new AppError(`Dokumen ${expectedType} tidak ditemukan atau bukan milik Anda.`, 422, {
      [fieldName]: [`Dokumen ${expectedType} tidak valid atau bukan milik akun Anda.`],
    });
  }

  if (doc.document_type !== expectedType) {
    throw new AppError(`Dokumen pada ${fieldName} harus bertipe ${expectedType}.`, 422, {
      [fieldName]: [`Tipe dokumen harus ${expectedType}.`],
    });
  }

  if (doc.is_archived) {
    throw new AppError(`Dokumen ${expectedType} yang sudah diarsipkan tidak dapat dipilih lagi.`, 422, {
      [fieldName]: ['Pilih dokumen aktif (bukan arsip).'],
    });
  }

  return doc;
};

/**
 * Read & Search daftar lamaran (CRUDS #4).
 * GET /api/applications?q=&status=&vacancy_id=
 */
const index = asyncHandler(async (req, res) => {
  const user = req.user;
  const where = {};

  const status = typeof req.query.status === 'string' ? req.query.status.trim().toUpperCase() : '';
  const vacancyId = req.query.vacancy_id ? Number.parseInt(req.query.vacancy_id, 10) : null;
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  if (vacancyId && !Number.isNaN(vacancyId)) {
    where.vacancy_id = vacancyId;
  }

  let company = null;
  if (user.isStudent()) {
    where.student_id = user.id;
    if (status && VALID_STATUSES.includes(status)) {
      where.status = status;
    }
  } else {
    company = await Company.findOne({ where: { recruiter_id: user.id } });
    if (!company) {
      return res.status(200).json({ success: true, data: [] });
    }

    if (status && VALID_STATUSES.includes(status) && status !== Application.STATUSES.DRAFT) {
      where.status = status;
    } else {
      where.status = { [Op.ne]: Application.STATUSES.DRAFT };
    }
  }

  if (q) {
    if (user.isStudent()) {
      where[Op.or] = [
        { '$vacancy.title$': { [Op.iLike]: `%${q}%` } },
        { '$vacancy.location$': { [Op.iLike]: `%${q}%` } },
        { '$vacancy.company.name$': { [Op.iLike]: `%${q}%` } },
      ];
    } else {
      where[Op.or] = [
        { '$student.name$': { [Op.iLike]: `%${q}%` } },
        { '$student.email$': { [Op.iLike]: `%${q}%` } },
        { '$vacancy.title$': { [Op.iLike]: `%${q}%` } },
      ];
    }
  }

  const applications = await Application.findAll({
    where,
    include: [
      { model: User, as: 'student', attributes: ['id', 'name', 'email', 'phone', 'bio'] },
      {
        model: Vacancy,
        as: 'vacancy',
        required: Boolean(company),
        ...(company ? { where: { company_id: company.id } } : {}),
        include: [{ model: Company, as: 'company' }],
      },
      { model: Document, as: 'cvDocument' },
      { model: Document, as: 'portfolioDocument' },
      { model: Interview, as: 'interview' },
      { model: ApplicationReview, as: 'review' },
    ],
    order: [['updated_at', 'DESC']],
  });

  return res.status(200).json({
    success: true,
    data: applications.map((item) => formatApplication(item, req)),
  });
});

/**
 * Detail lamaran lengkap + audit trail status.
 * GET /api/applications/:id
 */
const show = asyncHandler(async (req, res) => {
  const application = await getHydratedApplication(req.params.id, true);
  if (!application) {
    throw new AppError('Lamaran tidak ditemukan.', 404);
  }

  if (req.user.isStudent()) {
    if (application.student_id !== req.user.id) {
      throw new AppError('Anda tidak berwenang mengakses lamaran milik Student lain.', 403);
    }
  } else {
    const company = await Company.findOne({ where: { recruiter_id: req.user.id } });
    if (!company || application.vacancy?.company_id !== company.id) {
      throw new AppError('Anda tidak berwenang mengakses lamaran milik perusahaan lain.', 403);
    }
    if (application.status === Application.STATUSES.DRAFT) {
      throw new AppError('Lamaran berstatus DRAFT belum dikirim oleh Student.', 404);
    }
  }

  return res.status(200).json({
    success: true,
    data: formatApplication(application, req),
  });
});

/**
 * Create lamaran (DRAFT atau langsung SUBMITTED bila submit=true).
 * POST /api/applications
 */
const store = asyncHandler(async (req, res) => {
  const { vacancy_id: vacancyId, cv_document_id: cvDocId, portfolio_document_id: portfolioDocId } = req.body;
  const shouldSubmit = Boolean(req.body.submit);

  const vacancy = await Vacancy.findByPk(vacancyId);
  if (!vacancy) {
    throw new AppError('Lowongan tidak ditemukan.', 404);
  }

  if (!vacancy.isAcceptingApplications()) {
    throw new AppError('Lowongan tidak lagi menerima lamaran (status bukan OPEN atau melewati deadline).', 422);
  }

  const existing = await Application.findOne({
    where: { student_id: req.user.id, vacancy_id: vacancyId },
  });
  if (existing) {
    throw new AppError('Anda sudah memiliki lamaran pada lowongan ini.', 409, {
      vacancy_id: ['Satu Student hanya dapat membuat 1 lamaran per lowongan.'],
    });
  }

  if (shouldSubmit && !cvDocId) {
    throw new AppError('Dokumen CV wajib dilampirkan untuk langsung mengirim lamaran.', 422, {
      cv_document_id: ['Lampirkan dokumen CV sebelum mengirim lamaran.'],
    });
  }

  await validateStudentDocument(req.user.id, cvDocId, Document.TYPES.CV, 'cv_document_id');
  await validateStudentDocument(req.user.id, portfolioDocId, Document.TYPES.PORTFOLIO, 'portfolio_document_id');

  const initialStatus = shouldSubmit ? Application.STATUSES.SUBMITTED : Application.STATUSES.DRAFT;

  const created = await sequelize.transaction(async (transaction) => {
    const app = await Application.create(
      {
        student_id: req.user.id,
        vacancy_id: vacancyId,
        cv_document_id: cvDocId || null,
        portfolio_document_id: portfolioDocId || null,
        status: initialStatus,
        submitted_at: shouldSubmit ? new Date() : null,
      },
      { transaction }
    );

    await ApplicationStatusHistory.create(
      {
        application_id: app.id,
        from_status: null,
        to_status: initialStatus,
        changed_by: req.user.id,
        note: shouldSubmit ? 'Lamaran langsung dikirim oleh Student.' : 'Draft lamaran dibuat oleh Student.',
        changed_at: new Date(),
      },
      { transaction }
    );

    return app;
  });

  const hydrated = await getHydratedApplication(created.id, true);

  return res.status(201).json({
    success: true,
    message: shouldSubmit ? 'Lamaran berhasil dikirim.' : 'Draft lamaran berhasil disimpan.',
    data: formatApplication(hydrated, req),
  });
});

/**
 * Update dokumen lampiran pada lamaran berstatus DRAFT.
 * PUT /api/applications/:id
 */
const update = asyncHandler(async (req, res) => {
  const application = await Application.findByPk(req.params.id);
  if (!application) {
    throw new AppError('Lamaran tidak ditemukan.', 404);
  }

  if (application.student_id !== req.user.id) {
    throw new AppError('Anda tidak berwenang mengubah lamaran milik Student lain.', 403);
  }

  if (application.status !== Application.STATUSES.DRAFT) {
    throw new AppError('Hanya lamaran berstatus DRAFT yang dapat diperbarui lampirannya.', 422);
  }

  const updates = {};
  if (Object.prototype.hasOwnProperty.call(req.body, 'cv_document_id')) {
    await validateStudentDocument(req.user.id, req.body.cv_document_id, Document.TYPES.CV, 'cv_document_id');
    updates.cv_document_id = req.body.cv_document_id || null;
  }

  if (Object.prototype.hasOwnProperty.call(req.body, 'portfolio_document_id')) {
    await validateStudentDocument(
      req.user.id,
      req.body.portfolio_document_id,
      Document.TYPES.PORTFOLIO,
      'portfolio_document_id'
    );
    updates.portfolio_document_id = req.body.portfolio_document_id || null;
  }

  await application.update(updates);
  const hydrated = await getHydratedApplication(application.id, true);

  return res.status(200).json({
    success: true,
    message: 'Draft lamaran berhasil diperbarui.',
    data: formatApplication(hydrated, req),
  });
});

/**
 * Delete permanen khusus untuk lamaran berstatus DRAFT.
 * DELETE /api/applications/:id
 */
const destroy = asyncHandler(async (req, res) => {
  const application = await Application.findByPk(req.params.id);
  if (!application) {
    throw new AppError('Lamaran tidak ditemukan.', 404);
  }

  if (application.student_id !== req.user.id) {
    throw new AppError('Anda tidak berwenang menghapus lamaran milik Student lain.', 403);
  }

  if (application.status !== Application.STATUSES.DRAFT) {
    throw new AppError(
      'Lamaran yang sudah dikirim tidak dapat dihapus. Gunakan endpoint /withdraw untuk menarik lamaran.',
      422
    );
  }

  await sequelize.transaction(async (transaction) => {
    await ApplicationStatusHistory.destroy({
      where: { application_id: application.id },
      transaction,
    });
    await application.destroy({ transaction });
  });

  return res.status(200).json({
    success: true,
    message: 'Draft lamaran berhasil dihapus.',
  });
});

const ALLOWED_RECRUITER_TRANSITIONS = Object.freeze({
  [Application.STATUSES.SUBMITTED]: [
    Application.STATUSES.UNDER_REVIEW,
    Application.STATUSES.INTERVIEW,
    Application.STATUSES.REJECTED,
  ],
  [Application.STATUSES.UNDER_REVIEW]: [
    Application.STATUSES.INTERVIEW,
    Application.STATUSES.ACCEPTED,
    Application.STATUSES.REJECTED,
  ],
  [Application.STATUSES.INTERVIEW]: [
    Application.STATUSES.ACCEPTED,
    Application.STATUSES.REJECTED,
  ],
});

/**
 * Submit lamaran dari status DRAFT ke SUBMITTED (Student only).
 * POST /api/applications/:id/submit
 */
const submit = asyncHandler(async (req, res) => {
  const application = await Application.findByPk(req.params.id, {
    include: [{ model: Vacancy, as: 'vacancy' }],
  });

  if (!application) {
    throw new AppError('Lamaran tidak ditemukan.', 404);
  }

  if (application.student_id !== req.user.id) {
    throw new AppError('Anda tidak berwenang mengirim lamaran milik Student lain.', 403);
  }

  if (application.status !== Application.STATUSES.DRAFT) {
    throw new AppError('Hanya lamaran berstatus DRAFT yang dapat dikirim.', 422);
  }

  if (!application.cv_document_id) {
    throw new AppError('Dokumen CV wajib dilampirkan sebelum mengirim lamaran.', 422, {
      cv_document_id: ['Lampirkan dokumen CV terlebih dahulu.'],
    });
  }

  if (!application.vacancy || !application.vacancy.isAcceptingApplications()) {
    throw new AppError('Lowongan sudah ditutup atau melewati batas deadline pendaftaran.', 422);
  }

  const fromStatus = application.status;

  await sequelize.transaction(async (transaction) => {
    await application.update(
      {
        status: Application.STATUSES.SUBMITTED,
        submitted_at: new Date(),
      },
      { transaction }
    );

    await ApplicationStatusHistory.create(
      {
        application_id: application.id,
        from_status: fromStatus,
        to_status: Application.STATUSES.SUBMITTED,
        changed_by: req.user.id,
        note: 'Lamaran dikirim oleh Student.',
        changed_at: new Date(),
      },
      { transaction }
    );
  });

  const hydrated = await getHydratedApplication(application.id, true);

  return res.status(200).json({
    success: true,
    message: 'Lamaran berhasil dikirim ke perusahaan.',
    data: formatApplication(hydrated, req),
  });
});

/**
 * Tarik kembali lamaran terkirim menjadi WITHDRAWN (Student only).
 * POST /api/applications/:id/withdraw
 */
const withdraw = asyncHandler(async (req, res) => {
  const application = await Application.findByPk(req.params.id, {
    include: [{ model: Interview, as: 'interview' }],
  });

  if (!application) {
    throw new AppError('Lamaran tidak ditemukan.', 404);
  }

  if (application.student_id !== req.user.id) {
    throw new AppError('Anda tidak berwenang menarik lamaran milik Student lain.', 403);
  }

  if (application.status === Application.STATUSES.DRAFT) {
    throw new AppError('Lamaran masih berstatus DRAFT. Hapus langsung melalui DELETE /api/applications/:id.', 422);
  }

  if (application.isTerminal()) {
    throw new AppError(`Lamaran berstatus ${application.status} sudah final dan tidak dapat ditarik.`, 422);
  }

  const fromStatus = application.status;
  const note =
    (typeof req.body?.note === 'string' && req.body.note.trim()) ||
    'Lamaran ditarik kembali oleh Student.';

  await sequelize.transaction(async (transaction) => {
    await application.update({ status: Application.STATUSES.WITHDRAWN }, { transaction });

    if (application.interview && application.interview.status === Interview.STATUSES.SCHEDULED) {
      await application.interview.update({ status: Interview.STATUSES.CANCELLED }, { transaction });
    }

    await ApplicationStatusHistory.create(
      {
        application_id: application.id,
        from_status: fromStatus,
        to_status: Application.STATUSES.WITHDRAWN,
        changed_by: req.user.id,
        note,
        changed_at: new Date(),
      },
      { transaction }
    );
  });

  const hydrated = await getHydratedApplication(application.id, true);

  return res.status(200).json({
    success: true,
    message: 'Lamaran berhasil ditarik (WITHDRAWN).',
    data: formatApplication(hydrated, req),
  });
});

/**
 * Perbarui status seleksi lamaran sesuai state machine (Recruiter pemilik lowongan).
 * PATCH /api/applications/:id/status
 */
const updateStatus = asyncHandler(async (req, res) => {
  const application = await Application.findByPk(req.params.id, {
    include: [{ model: Vacancy, as: 'vacancy' }],
  });

  if (!application) {
    throw new AppError('Lamaran tidak ditemukan.', 404);
  }

  const company = await Company.findOne({ where: { recruiter_id: req.user.id } });
  if (!company || application.vacancy?.company_id !== company.id) {
    throw new AppError('Anda tidak berwenang mengubah status lamaran milik perusahaan lain.', 403);
  }

  if (application.status === Application.STATUSES.DRAFT) {
    throw new AppError('Lamaran berstatus DRAFT belum dikirim oleh Student.', 422);
  }

  const targetStatus = req.body.status;
  const allowedTargets = ALLOWED_RECRUITER_TRANSITIONS[application.status] || [];

  if (!allowedTargets.includes(targetStatus)) {
    throw new AppError(
      `Transisi status dari ${application.status} ke ${targetStatus} tidak diizinkan.`,
      422,
      {
        status: [
          allowedTargets.length
            ? `Status tujuan yang valid dari ${application.status}: ${allowedTargets.join(', ')}.`
            : `Status ${application.status} sudah bersifat final (terminal).`,
        ],
      }
    );
  }

  const fromStatus = application.status;
  const note =
    (typeof req.body.note === 'string' && req.body.note.trim()) ||
    `Status diperbarui oleh Recruiter ke ${targetStatus}.`;

  await sequelize.transaction(async (transaction) => {
    await application.update({ status: targetStatus }, { transaction });

    await ApplicationStatusHistory.create(
      {
        application_id: application.id,
        from_status: fromStatus,
        to_status: targetStatus,
        changed_by: req.user.id,
        note,
        changed_at: new Date(),
      },
      { transaction }
    );
  });

  const hydrated = await getHydratedApplication(application.id, true);

  return res.status(200).json({
    success: true,
    message: `Status lamaran berhasil diperbarui menjadi ${targetStatus}.`,
    data: formatApplication(hydrated, req),
  });
});

/**
 * Riwayat kronologis audit trail perubahan status lamaran.
 * GET /api/applications/:id/histories
 */
const histories = asyncHandler(async (req, res) => {
  const application = await Application.findByPk(req.params.id, {
    include: [{ model: Vacancy, as: 'vacancy' }],
  });

  if (!application) {
    throw new AppError('Lamaran tidak ditemukan.', 404);
  }

  if (req.user.isStudent()) {
    if (application.student_id !== req.user.id) {
      throw new AppError('Anda tidak berwenang melihat riwayat lamaran milik Student lain.', 403);
    }
  } else {
    const company = await Company.findOne({ where: { recruiter_id: req.user.id } });
    if (!company || application.vacancy?.company_id !== company.id) {
      throw new AppError('Anda tidak berwenang melihat riwayat lamaran milik perusahaan lain.', 403);
    }
    if (application.status === Application.STATUSES.DRAFT) {
      throw new AppError('Lamaran berstatus DRAFT belum dikirim oleh Student.', 404);
    }
  }

  const rows = await ApplicationStatusHistory.findAll({
    where: { application_id: application.id },
    include: [{ model: User, as: 'actor', attributes: ['id', 'name', 'role'] }],
    order: [['changed_at', 'ASC']],
  });

  const data = rows.map((h) => ({
    id: h.id,
    application_id: h.application_id,
    from_status: h.from_status,
    to_status: h.to_status,
    changed_by: h.changed_by,
    actor: h.actor ? { id: h.actor.id, name: h.actor.name, role: h.actor.role } : null,
    note: h.note,
    changed_at: h.changed_at,
  }));

  return res.status(200).json({
    success: true,
    data,
  });
});

module.exports = {
  index,
  show,
  store,
  update,
  destroy,
  submit,
  withdraw,
  updateStatus,
  histories,
  formatApplication,
  getHydratedApplication,
};
