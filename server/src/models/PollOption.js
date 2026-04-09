const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const PollOption = sequelize.define('PollOption', {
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
  text: {
    type: DataTypes.STRING(300),
    allowNull: false,
  },
  vote_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
}, {
  tableName: 'poll_options',
  indexes: [
    { fields: ['poll_id'] },
  ],
});

module.exports = PollOption;
