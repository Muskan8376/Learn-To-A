const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Flashcard = sequelize.define('Flashcard', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  material_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'study_materials', key: 'id' },
  },
  front: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: 'Question or prompt side of the flashcard',
  },
  back: {
    type: DataTypes.TEXT,
    allowNull: false,
    comment: 'Answer side of the flashcard',
  },
  srs_interval: {
    type: DataTypes.INTEGER,
    defaultValue: 1,
    comment: 'Current interval in days before next review',
  },
  srs_ease_factor: {
    type: DataTypes.FLOAT,
    defaultValue: 2.5,
    comment: 'SM-2 ease factor (minimum 1.3)',
  },
  srs_repetitions: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    comment: 'Number of consecutive correct responses',
  },
  next_review_date: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    comment: 'Timestamp when this card is next due for review',
  },
}, {
  tableName: 'flashcards',
  indexes: [
    { fields: ['material_id'] },
    { fields: ['next_review_date'] },
  ],
});

module.exports = Flashcard;
