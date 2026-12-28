const {
  Application,
  ApplicationReview,
  Vacancy,
  Company,
  User,
} = require('../models');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const formatReview = (review) => ({
  id: review.id,
  application_id: review.application_id,
  recruiter_id: review.recruiter_id,
  recruiter: review.recruiter
    ? {
        id: review.recruiter.id,
        name: review.recruiter.name,
        email: review.recruiter.email,
      }
    : undefined,
  cv_rating: review.cv_rating,
  skill_rating: review.skill_rating,
  portfolio_rating: review.portfolio_rating,
  comment: review.comment,
  reviewed_at: review.reviewed_at,
  created_at: review.created_at,
  updated_at: review.updated_at,
});

const loadApplicationForRecruiter = async (applicationId, recruiterId) => {
  const application = await Application.findByPk(applicationId, {
    include: [{ model: Vacancy, as: 'vacancy' }],
  });

  if (!application) {
    throw new AppError('Lamaran tidak ditemukan.', 404);
  }

  const company = await Company.findOne({ where: { recruiter_id: recruiterId } });
  if (!company || application.vacancy?.company_id !== company.id) {
    throw new AppError('Anda tidak berwenang memberikan ulasan pada lamaran perusahaan lain.', 403);
  }

  if (application.status === Application.STATUSES.DRAFT) {
    throw new AppError('Tidak dapat mengulas lamaran yang masih berstatus DRAFT.', 422);
  }

  return application;
};

/**
 * Lihat ulasan / feedback Recruiter pada suatu lamaran.
 * GET /api/applications/:id/review
 */
const show = asyncHandler(async (req, res) => {
  const application = await Application.findByPk(req.params.id, {
    include: [{ model: Vacancy, as: 'vacancy' }],
  });

  if (!application) {
    throw new AppError('Lamaran tidak ditemukan.', 404);
  }

  if (req.user.isStudent()) {
    if (application.student_id !== req.user.id) {
      throw new AppError('Anda tidak berwenang mengakses ulasan lamaran milik Student lain.', 403);
    }
  } else {
    const company = await Company.findOne({ where: { recruiter_id: req.user.id } });
    if (!company || application.vacancy?.company_id !== company.id) {
      throw new AppError('Anda tidak berwenang mengakses ulasan lamaran perusahaan lain.', 403);
    }
  }

  const review = await ApplicationReview.findOne({
    where: { application_id: application.id },
    include: [{ model: User, as: 'recruiter', attributes: ['id', 'name', 'email'] }],
  });

  if (!review) {
    throw new AppError('Belum ada ulasan dari Recruiter untuk lamaran ini.', 404);
  }

  return res.status(200).json({
    success: true,
    data: formatReview(review),
  });
});

/**
 * Buat ulasan baru pada lamaran (Recruiter pemilik perusahaan).
 * POST /api/applications/:id/review
 */
const store = asyncHandler(async (req, res) => {
  const application = await loadApplicationForRecruiter(req.params.id, req.user.id);

  const existing = await ApplicationReview.findOne({
    where: { application_id: application.id },
  });

  if (existing) {
    throw new AppError(
      'Ulasan untuk lamaran ini sudah tersedia. Gunakan PUT /api/applications/:id/review untuk memperbaruinya.',
      409
    );
  }

  const created = await ApplicationReview.create({
    application_id: application.id,
    recruiter_id: req.user.id,
    cv_rating: req.body.cv_rating,
    skill_rating: req.body.skill_rating,
    portfolio_rating: req.body.portfolio_rating ?? null,
    comment: req.body.comment.trim(),
    reviewed_at: new Date(),
  });

  const hydrated = await ApplicationReview.findByPk(created.id, {
    include: [{ model: User, as: 'recruiter', attributes: ['id', 'name', 'email'] }],
  });

  return res.status(201).json({
    success: true,
    message: 'Ulasan lamaran berhasil disimpan.',
    data: formatReview(hydrated),
  });
});

/**
 * Perbarui ulasan lamaran (Recruiter pemilik perusahaan).
 * PUT /api/applications/:id/review
 */
const update = asyncHandler(async (req, res) => {
  const application = await loadApplicationForRecruiter(req.params.id, req.user.id);

  const review = await ApplicationReview.findOne({
    where: { application_id: application.id },
  });

  if (!review) {
    throw new AppError('Ulasan belum ditemukan. Gunakan POST untuk membuat ulasan baru.', 404);
  }

  await review.update({
    recruiter_id: req.user.id,
    cv_rating: req.body.cv_rating,
    skill_rating: req.body.skill_rating,
    portfolio_rating: req.body.portfolio_rating ?? null,
    comment: req.body.comment.trim(),
    reviewed_at: new Date(),
  });

  const hydrated = await ApplicationReview.findByPk(review.id, {
    include: [{ model: User, as: 'recruiter', attributes: ['id', 'name', 'email'] }],
  });

  return res.status(200).json({
    success: true,
    message: 'Ulasan lamaran berhasil diperbarui.',
    data: formatReview(hydrated),
  });
});

module.exports = {
  show,
  store,
  update,
};
