const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const StudyMaterial = sequelize.define('StudyMaterial', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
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
  file_type: {
    type: DataTypes.ENUM('pdf', 'audio'),
    allowNull: false,
  },
  file_url: {
    type: DataTypes.STRING(500),
    allowNull: false,
  },
  extracted_text: {
    type: DataTypes.TEXT('long'),
    allowNull: true,
    comment: 'Raw extracted text from PDF or transcribed audio',
  },
  ai_summary: {
    type: DataTypes.TEXT,
    allowNull: true,
    comment: 'AI-generated summary of the material',
  },
  processing_status: {
    type: DataTypes.ENUM('pending', 'processing', 'completed', 'failed'),
    defaultValue: 'pending',
  },
  is_public: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    comment: 'Whether this material is listed on the P2P marketplace',
  },
  price_inr: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: 'Price in INR for marketplace listings',
  },
  download_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
  },
}, {
  tableName: 'study_materials',
  indexes: [
    { fields: ['user_id'] },
    { fields: ['is_public'] },
    { fields: ['processing_status'] },
  ],
});

module.exports = StudyMaterial;
