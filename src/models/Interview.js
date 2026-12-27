const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const STATUSES = Object.freeze({
  SCHEDULED: 'SCHEDULED',
  CANCELLED: 'CANCELLED',
  COMPLETED: 'COMPLETED',
});

const Interview = sequelize.define(
  'Interview',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    application_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      references: {
        model: 'applications',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    interview_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    location_or_link: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    status: {
      type: DataTypes.ENUM(STATUSES.SCHEDULED, STATUSES.CANCELLED, STATUSES.COMPLETED),
      allowNull: false,
      defaultValue: STATUSES.SCHEDULED,
    },
  },
  {
    tableName: 'interviews',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['interview_at', 'status'] },
    ],
  }
);

Interview.STATUSES = STATUSES;

module.exports = Interview;
