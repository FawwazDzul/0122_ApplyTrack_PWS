const { Sequelize } = require('sequelize');
const pg = require('pg');
const env = require('./env');

const dialectOptions = env.db.ssl
  ? {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
    }
  : {};

const commonOptions = {
  dialect: 'postgres',
  dialectModule: pg, // Explicitly pass pg so Vercel serverless bundler includes it
  logging: env.db.logging ? console.log : false,
  dialectOptions,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  define: {
    underscored: true,
    timestamps: true,
  },
};

const sequelize = env.db.url
  ? new Sequelize(env.db.url, commonOptions)
  : new Sequelize(env.db.name, env.db.user, env.db.password, {
      ...commonOptions,
      host: env.db.host,
      port: env.db.port,
    });

const isDatabaseConfigured = () => Boolean(env.db.url || env.db.password);

const testDatabaseConnection = async () => {
  if (!isDatabaseConfigured()) {
    return {
      status: 'not_configured',
      message: 'DATABASE_URL belum diatur di file .env.',
    };
  }

  try {
    await sequelize.authenticate();
    return {
      status: 'connected',
      message: 'Koneksi PostgreSQL (Sequelize) berhasil.',
    };
  } catch (error) {
    return {
      status: 'disconnected',
      message: error.message,
    };
  }
};

module.exports = {
  sequelize,
  testDatabaseConnection,
  isDatabaseConfigured,
};
