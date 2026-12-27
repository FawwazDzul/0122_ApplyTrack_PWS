const multer = require('multer');
const { Document } = require('../models');
const AppError = require('../utils/AppError');

const uploadPdfMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Document.MAX_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = /\.pdf$/i.test(file.originalname || '');

    if (!isPdfMime && !isPdfExt) {
      return cb(
        new AppError('Hanya berkas berformat PDF (application/pdf) yang diizinkan.', 422, {
          file: ['Hanya berkas berformat PDF (application/pdf) yang diizinkan.'],
        })
      );
    }

    return cb(null, true);
  },
});

module.exports = {
  uploadSinglePdf: uploadPdfMiddleware.single('file'),
};
