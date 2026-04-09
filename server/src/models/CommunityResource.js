const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CommunityResource = sequelize.define('CommunityResource', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  community_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'communities', key: 'id' },
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  url: {
    type: DataTypes.STRING(1000),
    allowNull: true,
    comment: 'External link URL',
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  resource_type: {
    type: DataTypes.ENUM('link', 'note', 'file'),
    defaultValue: 'link',
  },
  is_pinned: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'community_resources',
  indexes: [
    { fields: ['community_id', 'created_at'] },
    { fields: ['user_id'] },
  ],
});

module.exports = CommunityResource;
