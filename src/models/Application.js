const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const STATUSES = Object.freeze({
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  INTERVIEW: 'INTERVIEW',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  WITHDRAWN: 'WITHDRAWN',
});

const TERMINAL_STATUSES = Object.freeze([
  STATUSES.ACCEPTED,
  STATUSES.REJECTED,
  STATUSES.WITHDRAWN,
]);

const Application = sequelize.define(
  'Application',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    student_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    vacancy_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'vacancies',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    cv_document_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'documents',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    portfolio_document_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'documents',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    status: {
      type: DataTypes.ENUM(
        STATUSES.DRAFT,
        STATUSES.SUBMITTED,
        STATUSES.UNDER_REVIEW,
        STATUSES.INTERVIEW,
        STATUSES.ACCEPTED,
        STATUSES.REJECTED,
        STATUSES.WITHDRAWN
      ),
      allowNull: false,
      defaultValue: STATUSES.DRAFT,
    },
    submitted_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: 'applications',
    underscored: true,
    timestamps: true,
    indexes: [
      { unique: true, fields: ['student_id', 'vacancy_id'] },
      { fields: ['student_id', 'status'] },
      { fields: ['vacancy_id', 'status'] },
    ],
  }
);

Application.STATUSES = STATUSES;
Application.TERMINAL_STATUSES = TERMINAL_STATUSES;

Application.prototype.isTerminal = function isTerminal() {
  return TERMINAL_STATUSES.includes(this.status);
};

module.exports = Application;
