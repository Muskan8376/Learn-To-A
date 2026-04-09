const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CommunityMember = sequelize.define('CommunityMember', {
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
  role: {
    type: DataTypes.ENUM('admin', 'moderator', 'member'),
    defaultValue: 'member',
  },
  messages_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Number of chat messages sent',
  },
  materials_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Number of materials shared',
  },
  points: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Gamification score',
  },
  has_seen_rules: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Whether the member has acknowledged community rules',
  },
}, {
  tableName: 'community_members',
  indexes: [
    { unique: true, fields: ['community_id', 'user_id'] },
    { fields: ['user_id'] },
  ],
});

module.exports = CommunityMember;
