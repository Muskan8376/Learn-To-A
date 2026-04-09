const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const LiveSession = sequelize.define('LiveSession', {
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
  host_id: {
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
  session_type: {
    type: DataTypes.ENUM('video_call', 'live_stream'),
    defaultValue: 'video_call',
  },
  stream_token: {
    type: DataTypes.STRING(500),
    allowNull: true,
    comment: 'LiveKit / Agora room token',
  },
  room_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  is_live: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  max_participants: {
    type: DataTypes.INTEGER,
    defaultValue: 50,
  },
  started_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  ended_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'live_sessions',
  indexes: [
    { fields: ['community_id'] },
    { fields: ['host_id'] },
    { fields: ['is_live'] },
  ],
});

module.exports = LiveSession;
