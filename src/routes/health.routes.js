const express = require('express');
const env = require('../config/env');
const { testDatabaseConnection } = require('../config/database');

const router = express.Router();

router.get('/', async (req, res) => {
  const database = await testDatabaseConnection();

  return res.status(200).json({
    status: 'ok',
    app: 'ApplyTrack REST API (PWS 2026)',
    version: '1.0.0',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.floor(process.uptime()),
    database: {
      dialect: 'postgres',
      status: database.status,
      ...(database.status !== 'connected' ? { detail: database.message } : {}),
    },
  });
});

module.exports = router;
