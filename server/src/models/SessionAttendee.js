const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const SessionAttendee = sequelize.define('SessionAttendee', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  session_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'study_sessions', key: 'id' },
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  status: {
    type: DataTypes.ENUM('going', 'maybe', 'not_going'),
    defaultValue: 'going',
  },
}, {
  tableName: 'session_attendees',
  indexes: [
    { fields: ['session_id'] },
    { fields: ['user_id'] },
    { unique: true, fields: ['session_id', 'user_id'] },
  ],
});

module.exports = SessionAttendee;
