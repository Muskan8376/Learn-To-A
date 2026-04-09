const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const ChatMessage = sequelize.define('ChatMessage', {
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
  message: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  message_type: {
    type: DataTypes.ENUM('text', 'system', 'file'),
    defaultValue: 'text',
    comment: 'text = user message, system = join/leave notifications, file = file attachment',
  },
  is_pinned: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
  pinned_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: 'users', key: 'id' },
  },
  file_url: {
    type: DataTypes.STRING(500),
    allowNull: true,
    comment: 'URL/path for file attachments',
  },
  file_name: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  file_size: {
    type: DataTypes.INTEGER,
    allowNull: true,
    comment: 'File size in bytes',
  },
}, {
  tableName: 'chat_messages',
  indexes: [
    { fields: ['community_id', 'created_at'] },
    { fields: ['user_id'] },
  ],
});

module.exports = ChatMessage;
