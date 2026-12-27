const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const RefreshToken = sequelize.define(
  'RefreshToken',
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
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    jti: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
    },
    token_hash: {
      type: DataTypes.STRING(128),
      allowNull: false,
      unique: true,
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    revoked_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    replaced_by_jti: {
      type: DataTypes.STRING(64),
      allowNull: true,
    },
  },
  {
    tableName: 'refresh_tokens',
    underscored: true,
    timestamps: true,
    indexes: [
      { fields: ['user_id'] },
      { fields: ['expires_at'] },
    ],
  }
);

RefreshToken.prototype.isRevoked = function isRevoked() {
  return Boolean(this.revoked_at);
};

RefreshToken.prototype.isExpired = function isExpired() {
  return new Date(this.expires_at).getTime() <= Date.now();
};

module.exports = RefreshToken;
