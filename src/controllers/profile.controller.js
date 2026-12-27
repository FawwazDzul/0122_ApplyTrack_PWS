const asyncHandler = require('../utils/asyncHandler');

const show = asyncHandler(async (req, res) => {
  return res.status(200).json({
    success: true,
    data: req.user.toSafeJSON(),
  });
});

const update = asyncHandler(async (req, res) => {
  await req.user.update({
    name: req.body.name.trim(),
    phone: req.body.phone !== undefined && req.body.phone !== null ? req.body.phone.trim() || null : null,
    bio: req.body.bio !== undefined && req.body.bio !== null ? req.body.bio.trim() || null : null,
  });

  await req.user.reload();

  return res.status(200).json({
    success: true,
    message: 'Profil berhasil diperbarui.',
    data: req.user.toSafeJSON(),
  });
});

module.exports = {
  show,
  update,
};
