const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ApplicationStatusHistory = sequelize.define(
  'ApplicationStatusHistory',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    application_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'applications',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    from_status: {
      type: DataTypes.STRING(30),
      allowNull: true,
    },
    to_status: {
      type: DataTypes.STRING(30),
      allowNull: false,
    },
    changed_by: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    note: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    changed_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: 'application_status_histories',
    underscored: true,
    timestamps: false,
    indexes: [
      { fields: ['application_id', 'changed_at'] },
    ],
  }
);

module.exports = ApplicationStatusHistory;
