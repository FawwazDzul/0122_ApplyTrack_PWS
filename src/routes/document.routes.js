const express = require('express');
const documentController = require('../controllers/document.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/role.middleware');
const { uploadSinglePdf } = require('../middlewares/upload.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  createDocumentValidator,
  updateDocumentValidator,
  documentIdParamValidator,
} = require('../validators/document.validator');
const { User } = require('../models');

const router = express.Router();

// Unduh PDF privat (Student pemilik atau Recruiter pemilik lowongan)
router.get(
  '/documents/:id/download',
  authenticate,
  documentIdParamValidator,
  validate,
  documentController.download
);

// CRUDS #3: Student PDF Documents
router.get('/documents', authenticate, authorize(User.ROLES.STUDENT), documentController.index);
router.post(
  '/documents',
  authenticate,
  authorize(User.ROLES.STUDENT),
  uploadSinglePdf,
  createDocumentValidator,
  validate,
  documentController.store
);
router.put(
  '/documents/:id',
  authenticate,
  authorize(User.ROLES.STUDENT),
  uploadSinglePdf,
  updateDocumentValidator,
  validate,
  documentController.update
);
router.post(
  '/documents/:id',
  authenticate,
  authorize(User.ROLES.STUDENT),
  uploadSinglePdf,
  updateDocumentValidator,
  validate,
  documentController.update
);
router.delete(
  '/documents/:id',
  authenticate,
  authorize(User.ROLES.STUDENT),
  documentIdParamValidator,
  validate,
  documentController.destroy
);

module.exports = router;
