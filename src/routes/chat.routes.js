const express = require('express');
const chatController = require('../controllers/chat.controller');
const { authenticate, optionalAuthenticate } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { sendChatValidator } = require('../validators/chat.validator');

const router = express.Router();

router.post('/chat', optionalAuthenticate, sendChatValidator, validate, chatController.sendMessage);
router.get('/chat/history', authenticate, chatController.getHistory);
router.delete('/chat/history', authenticate, chatController.clearHistory);

module.exports = router;
