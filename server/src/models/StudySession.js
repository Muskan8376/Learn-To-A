const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const StudySession = sequelize.define('StudySession', {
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
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  scheduled_at: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  duration_minutes: {
    type: DataTypes.INTEGER,
    defaultValue: 60,
    comment: 'Expected duration in minutes',
  },
  status: {
    type: DataTypes.ENUM('upcoming', 'in_progress', 'completed', 'cancelled'),
    defaultValue: 'upcoming',
  },
  max_participants: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'Null = unlimited',
  },
  attendee_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
}, {
  tableName: 'study_sessions',
  indexes: [
    { fields: ['community_id', 'scheduled_at'] },
    { fields: ['created_by'] },
    { fields: ['status'] },
  ],
});

module.exports = StudySession;
