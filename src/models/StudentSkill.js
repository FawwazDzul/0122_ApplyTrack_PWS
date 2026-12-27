const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PROFICIENCY_LEVELS = Object.freeze({
  BEGINNER: 'BEGINNER',
  INTERMEDIATE: 'INTERMEDIATE',
  ADVANCED: 'ADVANCED',
});

const StudentSkill = sequelize.define(
  'StudentSkill',
  {
    student_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      primaryKey: true,
      references: {
        model: 'users',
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
    proficiency_level: {
      type: DataTypes.ENUM(
        PROFICIENCY_LEVELS.BEGINNER,
        PROFICIENCY_LEVELS.INTERMEDIATE,
        PROFICIENCY_LEVELS.ADVANCED
      ),
      allowNull: false,
    },
  },
  {
    tableName: 'student_skills',
    underscored: true,
    timestamps: false,
  }
);

StudentSkill.PROFICIENCY_LEVELS = PROFICIENCY_LEVELS;

module.exports = StudentSkill;
