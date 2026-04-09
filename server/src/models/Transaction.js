const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const Transaction = sequelize.define('Transaction', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  buyer_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  seller_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' },
  },
  material_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'study_materials', key: 'id' },
  },
  razorpay_order_id: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  razorpay_payment_id: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  razorpay_signature: {
    type: DataTypes.STRING(500),
    allowNull: true,
  },
  amount_inr: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  platform_fee_inr: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0.00,
    comment: '20% platform commission',
  },
  status: {
    type: DataTypes.ENUM('pending', 'success', 'failed', 'refunded'),
    defaultValue: 'pending',
  },
}, {
  tableName: 'transactions',
  indexes: [
    { fields: ['buyer_id'] },
    { fields: ['seller_id'] },
    { fields: ['material_id'] },
    { fields: ['razorpay_order_id'] },
    { fields: ['status'] },
  ],
});

module.exports = Transaction;
