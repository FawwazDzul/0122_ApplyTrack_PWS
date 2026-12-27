const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ROLES = Object.freeze({
  STUDENT: 'STUDENT',
  RECRUITER: 'RECRUITER',
});

const User = sequelize.define(
  'User',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM(ROLES.STUDENT, ROLES.RECRUITER),
      allowNull: false,
      defaultValue: ROLES.STUDENT,
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    bio: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
  },
  {
    tableName: 'users',
    underscored: true,
    timestamps: true,
  }
);

User.ROLES = ROLES;

User.prototype.isStudent = function isStudent() {
  return this.role === ROLES.STUDENT;
};

User.prototype.isRecruiter = function isRecruiter() {
  return this.role === ROLES.RECRUITER;
};

User.prototype.toSafeJSON = function toSafeJSON() {
  return {
    id: this.id,
    name: this.name,
    email: this.email,
    role: this.role,
    phone: this.phone,
    bio: this.bio,
    created_at: this.created_at,
    updated_at: this.updated_at,
  };
};

module.exports = User;
