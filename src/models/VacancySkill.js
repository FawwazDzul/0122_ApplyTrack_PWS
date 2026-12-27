const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const VacancySkill = sequelize.define(
  'VacancySkill',
  {
    vacancy_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'vacancies',
        key: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    skill_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'skills',
        key: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
  },
  {
    tableName: 'vacancy_skills',
    underscored: true,
    timestamps: false,
  }
);

module.exports = VacancySkill;
