const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PollVote = sequelize.define('PollVote', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  poll_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'community_polls', key: 'id' },
  },
  option_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'poll_options', key: 'id' },
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
}, {
  tableName: 'poll_votes',
  indexes: [
    { fields: ['poll_id', 'user_id'] },
    { fields: ['option_id'] },
  ],
});

module.exports = PollVote;
