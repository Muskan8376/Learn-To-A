const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const CommunityPoll = sequelize.define('CommunityPoll', {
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
  created_by: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  question: {
    type: DataTypes.STRING(500),
    allowNull: false,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
  is_multiple_choice: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'If true, users can vote for multiple options',
  },
  ends_at: {
    type: DataTypes.DATE,
    allowNull: true,
    comment: 'Optional deadline',
  },
  total_votes: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
}, {
  tableName: 'community_polls',
  indexes: [
    { fields: ['community_id', 'created_at'] },
    { fields: ['created_by'] },
  ],
});

module.exports = CommunityPoll;
