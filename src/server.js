const app = require('./app');
const env = require('./config/env');
const { testDatabaseConnection } = require('./config/database');

const startServer = async () => {
  const dbStatus = await testDatabaseConnection();

  if (dbStatus.status === 'connected') {
    console.log('[DB] PostgreSQL connected via Sequelize.');
  } else {
    console.warn(`[DB] Status: ${dbStatus.status} — ${dbStatus.message}`);
  }

  app.listen(env.port, () => {
    console.log(`[SERVER] ApplyTrack PWS API running at http://localhost:${env.port}`);
    console.log(`[SERVER] Health check: http://localhost:${env.port}/api/health`);
  });
};

startServer();
