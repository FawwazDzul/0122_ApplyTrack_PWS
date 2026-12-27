const { Company } = require('../models');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const formatCompany = (company) => ({
  id: company.id,
  recruiter_id: company.recruiter_id,
  name: company.name,
  industry: company.industry,
  description: company.description,
  address: company.address,
  website: company.website,
  is_active: company.is_active,
  created_at: company.created_at,
  updated_at: company.updated_at,
});

const show = asyncHandler(async (req, res) => {
  const company = await Company.findOne({ where: { recruiter_id: req.user.id } });
  if (!company) {
    throw new AppError('Profil perusahaan belum tersedia untuk akun Recruiter ini.', 404);
  }

  return res.status(200).json({
    success: true,
    data: formatCompany(company),
  });
});

const update = asyncHandler(async (req, res) => {
  const companyId = req.params.id ? Number.parseInt(req.params.id, 10) : null;

  let target;
  if (companyId !== null) {
    if (Number.isNaN(companyId)) {
      throw new AppError('ID perusahaan tidak valid.', 400);
    }
    target = await Company.findByPk(companyId);
  } else {
    target = await Company.findOne({ where: { recruiter_id: req.user.id } });
  }

  if (!target) {
    throw new AppError('Profil perusahaan tidak ditemukan.', 404);
  }

  if (target.recruiter_id !== req.user.id) {
    throw new AppError('Anda tidak berwenang mengubah profil perusahaan milik Recruiter lain.', 403);
  }

  await target.update({
    name: req.body.name.trim(),
    industry: req.body.industry.trim(),
    description: req.body.description.trim(),
    address: req.body.address.trim(),
    website: req.body.website ? req.body.website.trim() : null,
  });

  await target.reload();

  return res.status(200).json({
    success: true,
    message: 'Profil perusahaan berhasil diperbarui.',
    data: formatCompany(target),
  });
});

module.exports = {
  show,
  update,
  formatCompany,
};
