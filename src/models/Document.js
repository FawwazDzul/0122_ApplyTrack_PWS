const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const DOCUMENT_TYPES = Object.freeze({
  CV: 'CV',
  PORTFOLIO: 'PORTFOLIO',
});

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const Document = sequelize.define(
  'Document',
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    },
    document_type: {
      type: DataTypes.ENUM(DOCUMENT_TYPES.CV, DOCUMENT_TYPES.PORTFOLIO),
      allowNull: false,
    },
    original_file_name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    mime_type: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: 'application/pdf',
    },
    size_bytes: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    server_storage_path: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    is_archived: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: 'documents',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['user_id', 'document_type', 'is_archived'] },
    ],
  }
);

Document.TYPES = DOCUMENT_TYPES;
Document.MAX_SIZE_BYTES = MAX_SIZE_BYTES;

module.exports = Document;
