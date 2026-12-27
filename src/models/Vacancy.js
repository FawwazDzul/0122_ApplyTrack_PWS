const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const WORK_MODES = Object.freeze({
  ONSITE: 'ONSITE',
  HYBRID: 'HYBRID',
  REMOTE: 'REMOTE',
});

const STATUSES = Object.freeze({
  DRAFT: 'DRAFT',
  OPEN: 'OPEN',
  CLOSED: 'CLOSED',
});

const Vacancy = sequelize.define(
  'Vacancy',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    company_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'companies',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    title: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    requirements: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    location: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    work_mode: {
      type: DataTypes.ENUM(WORK_MODES.ONSITE, WORK_MODES.HYBRID, WORK_MODES.REMOTE),
      allowNull: false,
    },
    deadline: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(STATUSES.DRAFT, STATUSES.OPEN, STATUSES.CLOSED),
      allowNull: false,
      defaultValue: STATUSES.DRAFT,
    },
  },
  {
    tableName: 'vacancies',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['company_id'] },
      { fields: ['title'] },
      { fields: ['location'] },
      { fields: ['status'] },
    ],
  }
);

Vacancy.WORK_MODES = WORK_MODES;
Vacancy.STATUSES = STATUSES;

Vacancy.prototype.isAcceptingApplications = function isAcceptingApplications() {
  return this.status === STATUSES.OPEN && new Date(this.deadline).getTime() > Date.now();
};

module.exports = Vacancy;
