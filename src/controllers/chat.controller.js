const { ChatMessage } = require('../models');
const chatbotService = require('../services/chatbot.service');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Kirim pesan ke ApplyBot (publik atau terpersonalisasi dengan Bearer Token).
 * POST /api/chat
 */
const sendMessage = asyncHandler(async (req, res) => {
  const message = req.body.message.trim();
  const clientHistory = Array.isArray(req.body.history) ? req.body.history : [];

  const result = await chatbotService.generateReply({
    message,
    user: req.user || null,
    clientHistory,
  });

  return res.status(200).json({
    success: true,
    data: result,
  });
});

/**
 * Ambil riwayat percakapan ApplyBot milik user yang login.
 * GET /api/chat/history
 */
const getHistory = asyncHandler(async (req, res) => {
  const rows = await ChatMessage.findAll({
    where: { user_id: req.user.id },
    order: [['created_at', 'ASC']],
    limit: 50,
  });

  return res.status(200).json({
    success: true,
    data: rows.map((row) => ({
      id: row.id,
      role: row.role,
      content: row.content,
      provider: row.provider,
      created_at: row.created_at,
    })),
  });
});

/**
 * Hapus seluruh riwayat percakapan ApplyBot milik user yang login.
 * DELETE /api/chat/history
 */
const clearHistory = asyncHandler(async (req, res) => {
  await ChatMessage.destroy({
    where: { user_id: req.user.id },
  });

  return res.status(200).json({
    success: true,
    message: 'Riwayat percakapan ApplyBot berhasil dibersihkan.',
  });
});

module.exports = {
  sendMessage,
  getHistory,
  clearHistory,
};
