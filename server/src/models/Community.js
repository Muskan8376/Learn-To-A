const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Community = sequelize.define('Community', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  creator_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  name: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  cover_image_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  is_private: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    comment: 'Private communities require an invite code to join',
  },
  invite_code: {
    type: DataTypes.STRING(20),
    allowNull: true,
    unique: true,
    comment: 'Unique alphanumeric code for joining private communities',
  },
  member_count: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
  },
  rules: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'Markdown rules text shown to new joiners',
  },
}, {
  tableName: 'communities',
  indexes: [
    { fields: ['creator_id'] },
    { fields: ['is_private'] },
  ],
});

module.exports = Community;
