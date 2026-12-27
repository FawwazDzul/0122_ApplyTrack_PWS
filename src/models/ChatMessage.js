const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ROLES = Object.freeze({
  USER: 'user',
  ASSISTANT: 'assistant',
});

const ChatMessage = sequelize.define(
  'ChatMessage',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    role: {
      type: DataTypes.ENUM(ROLES.USER, ROLES.ASSISTANT),
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    provider: {
      type: DataTypes.STRING(30),
      allowNull: false,
      defaultValue: 'fallback',
    },
  },
  {
    tableName: 'chat_messages',
    underscored: true,
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ['user_id', 'created_at'] },
    ],
  }
);

ChatMessage.ROLES = ROLES;

module.exports = ChatMessage;
