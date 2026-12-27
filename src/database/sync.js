const { sequelize } = require('../models');
const env = require('../config/env');

const runSync = async () => {
  const force = process.argv.includes('--force');

  if (force && env.isProduction) {
    console.error('[DB SYNC] Flag --force dilarang pada environment production.');
    process.exit(1);
  }

  try {
    console.log('[DB SYNC] Menguji koneksi ke PostgreSQL...');
    await sequelize.authenticate();

    console.log(`[DB SYNC] Menyinkronkan 13 model Sequelize (force=${force}, alter=${!force})...`);
    await sequelize.sync(force ? { force: true } : { alter: true });

    console.log('[DB SYNC] Sinkronisasi database selesai dengan sukses.');
    process.exit(0);
  } catch (error) {
    console.error('[DB SYNC] Gagal menyinkronkan database:', error.message);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
};

runSync();
