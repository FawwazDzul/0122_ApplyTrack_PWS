const { Op } = require('sequelize');
const { Document, Application, Company, Vacancy } = require('../models');
const storageService = require('../services/storage.service');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const VALID_TYPES = Object.values(Document.TYPES);

const isBoundToSubmittedApplication = async (documentId) => {
  const count = await Application.count({
    where: {
      status: { [Op.ne]: Application.STATUSES.DRAFT },
      [Op.or]: [
        { cv_document_id: documentId },
        { portfolio_document_id: documentId },
      ],
    },
  });
  return count > 0;
};

const isReferencedByAnyApplication = async (documentId) => {
  const count = await Application.count({
    where: {
      [Op.or]: [
        { cv_document_id: documentId },
        { portfolio_document_id: documentId },
      ],
    },
  });
  return count > 0;
};

const formatDocument = async (document, req) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const isSnapshotLocked = await isBoundToSubmittedApplication(document.id);

  return {
    id: document.id,
    user_id: document.user_id,
    document_type: document.document_type,
    original_file_name: document.original_file_name,
    mime_type: document.mime_type,
    size_bytes: document.size_bytes,
    is_archived: document.is_archived,
    is_snapshot_locked: isSnapshotLocked,
    download_url: `${baseUrl}/api/documents/${document.id}/download`,
    created_at: document.created_at,
    updated_at: document.updated_at,
  };
};

const canAccessDocument = async (user, document) => {
  if (user.isStudent()) {
    return document.user_id === user.id;
  }

  if (user.isRecruiter()) {
    const company = await Company.findOne({ where: { recruiter_id: user.id } });
    if (!company) return false;

    const authorizedApp = await Application.findOne({
      where: {
        status: { [Op.ne]: Application.STATUSES.DRAFT },
        [Op.or]: [
          { cv_document_id: document.id },
          { portfolio_document_id: document.id },
        ],
      },
      include: [
        {
          model: Vacancy,
          as: 'vacancy',
          where: { company_id: company.id },
          attributes: ['id'],
        },
      ],
    });

    return Boolean(authorizedApp);
  }

  return false;
};

/**
 * Read & Search dokumen PDF milik Student (CRUDS #3).
 * GET /api/documents?q=&document_type=&include_archived=
 */
const index = asyncHandler(async (req, res) => {
  const where = { user_id: req.user.id };

  const includeArchived = ['true', '1', 'yes'].includes(
    String(req.query.include_archived || '').trim().toLowerCase()
  );
  if (!includeArchived) {
    where.is_archived = false;
  }

  const documentType = typeof req.query.document_type === 'string'
    ? req.query.document_type.trim().toUpperCase()
    : '';
  if (documentType && VALID_TYPES.includes(documentType)) {
    where.document_type = documentType;
  }

  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q) {
    where.original_file_name = { [Op.iLike]: `%${q}%` };
  }

  const docs = await Document.findAll({
    where,
    order: [['created_at', 'DESC']],
  });

  const data = await Promise.all(docs.map((doc) => formatDocument(doc, req)));

  return res.status(200).json({
    success: true,
    data,
  });
});

/**
 * Create: unggah dokumen PDF (maks. 10 MB) ke private storage (FR-DOC-01, FR-DOC-05).
 * POST /api/documents
 */
const store = asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file) {
    throw new AppError('Berkas PDF (field: file) wajib diunggah.', 422, {
      file: ['Berkas PDF wajib disertakan.'],
    });
  }

  if (file.size > Document.MAX_SIZE_BYTES) {
    throw new AppError('Ukuran berkas PDF melebihi batas maksimal 10 MB.', 422, {
      file: ['Ukuran berkas PDF maksimal 10 MB (10.485.760 bytes).'],
    });
  }

  if (!storageService.hasPdfMagicBytes(file.buffer)) {
    throw new AppError('Berkas bukan dokumen PDF yang valid.', 422, {
      file: ['Isi berkas harus merupakan dokumen PDF yang valid (%PDF-).'],
    });
  }

  const storedPath = await storageService.uploadPdf(req.user.id, file.buffer);
  const displayName =
    (typeof req.body.original_file_name === 'string' && req.body.original_file_name.trim()) ||
    file.originalname;

  const document = await Document.create({
    user_id: req.user.id,
    document_type: req.body.document_type,
    original_file_name: displayName,
    mime_type: 'application/pdf',
    size_bytes: file.size,
    server_storage_path: storedPath,
    is_archived: false,
  });

  return res.status(201).json({
    success: true,
    message: 'Dokumen PDF berhasil diunggah ke penyimpanan privat.',
    data: await formatDocument(document, req),
  });
});

/**
 * Update metadata atau ganti PDF dengan perlindungan immutable snapshot (FR-DOC-04).
 * PUT /api/documents/:id (atau POST /api/documents/:id)
 */
const update = asyncHandler(async (req, res) => {
  const document = await Document.findByPk(req.params.id);
  if (!document) {
    throw new AppError('Dokumen tidak ditemukan.', 404);
  }

  if (document.user_id !== req.user.id) {
    throw new AppError('Anda tidak berwenang mengubah dokumen milik pengguna lain.', 403);
  }

  const newFile = req.file || null;
  if (newFile) {
    if (newFile.size > Document.MAX_SIZE_BYTES || !storageService.hasPdfMagicBytes(newFile.buffer)) {
      throw new AppError('Berkas PDF pengganti tidak valid atau melebihi 10 MB.', 422, {
        file: ['Pastikan berkas adalah PDF valid maksimal 10 MB.'],
      });
    }
  }

  // Immutable Snapshot Protection jika sudah terikat lamaran terkirim
  if (await isBoundToSubmittedApplication(document.id)) {
    await document.update({ is_archived: true });

    const newStoragePath = newFile
      ? await storageService.uploadPdf(req.user.id, newFile.buffer)
      : await storageService.copyPdf(document.server_storage_path, req.user.id);

    const replacement = await Document.create({
      user_id: req.user.id,
      document_type: req.body.document_type || document.document_type,
      original_file_name:
        (typeof req.body.original_file_name === 'string' && req.body.original_file_name.trim()) ||
        (newFile ? newFile.originalname : document.original_file_name),
      mime_type: 'application/pdf',
      size_bytes: newFile ? newFile.size : document.size_bytes,
      server_storage_path: newStoragePath,
      is_archived: false,
    });

    return res.status(200).json({
      success: true,
      action: 'snapshot_preserved',
      message: 'Dokumen lama diarsipkan sebagai snapshot lamaran terkirim; versi baru berhasil disimpan.',
      data: await formatDocument(replacement, req),
      archived_document_id: document.id,
    });
  }

  const updates = {};
  if (req.body.document_type) {
    updates.document_type = req.body.document_type;
  }
  if (typeof req.body.original_file_name === 'string' && req.body.original_file_name.trim()) {
    updates.original_file_name = req.body.original_file_name.trim();
  }

  if (newFile) {
    const oldPath = document.server_storage_path;
    updates.server_storage_path = await storageService.uploadPdf(req.user.id, newFile.buffer);
    updates.size_bytes = newFile.size;
    updates.mime_type = 'application/pdf';
    if (!updates.original_file_name) {
      updates.original_file_name = newFile.originalname;
    }
    await storageService.deletePdf(oldPath);
  }

  await document.update(updates);
  await document.reload();

  return res.status(200).json({
    success: true,
    action: 'updated',
    message: 'Dokumen berhasil diperbarui.',
    data: await formatDocument(document, req),
  });
});

/**
 * Delete/Archive dokumen: jika terikat lamaran, arsipkan tanpa hapus berkas fisik.
 * DELETE /api/documents/:id
 */
const destroy = asyncHandler(async (req, res) => {
  const document = await Document.findByPk(req.params.id);
  if (!document) {
    throw new AppError('Dokumen tidak ditemukan.', 404);
  }

  if (document.user_id !== req.user.id) {
    throw new AppError('Anda tidak berwenang menghapus dokumen milik pengguna lain.', 403);
  }

  if (await isReferencedByAnyApplication(document.id)) {
    await document.update({ is_archived: true });
    await document.reload();

    return res.status(200).json({
      success: true,
      action: 'archived',
      message: 'Dokumen terikat pada lamaran sehingga diarsipkan sebagai snapshot dan berkas historis tetap dijaga.',
      data: await formatDocument(document, req),
    });
  }

  await storageService.deletePdf(document.server_storage_path);
  await document.destroy();

  return res.status(200).json({
    success: true,
    action: 'deleted',
    message: 'Dokumen berhasil dihapus.',
  });
});

/**
 * Streaming unduh PDF privat terotorisasi (Student pemilik atau Recruiter terkait).
 * GET /api/documents/:id/download
 */
const download = asyncHandler(async (req, res) => {
  const document = await Document.findByPk(req.params.id);
  if (!document) {
    throw new AppError('Dokumen tidak ditemukan.', 404);
  }

  const allowed = await canAccessDocument(req.user, document);
  if (!allowed) {
    throw new AppError('Anda tidak memiliki otorisasi untuk mengunduh dokumen ini.', 403);
  }

  const fileBuffer = await storageService.downloadPdf(document.server_storage_path);
  const safeFileName = document.original_file_name.replace(/["\r\n]/g, '_');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${safeFileName}"`);
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Length', fileBuffer.length);

  return res.status(200).send(fileBuffer);
});

module.exports = {
  index,
  store,
  update,
  destroy,
  download,
};
