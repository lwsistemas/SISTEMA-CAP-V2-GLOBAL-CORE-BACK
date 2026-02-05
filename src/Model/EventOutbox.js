import { DataTypes } from 'sequelize';
import sequelize from '../database/index.js';

const EventOutbox = sequelize.define('EventOutbox', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  type: { type: DataTypes.STRING(100), allowNull: false },
  payload: { type: DataTypes.TEXT, allowNull: false, get() { const raw = this.getDataValue('payload'); return raw ? JSON.parse(raw) : {}; }, set(value) { this.setDataValue('payload', JSON.stringify(value)); } },
  status: { type: DataTypes.ENUM('pending', 'published', 'failed'), allowNull: false, defaultValue: 'pending' },
  attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  max_attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
  next_retry_at: { type: DataTypes.DATE, allowNull: true },
  error_message: { type: DataTypes.TEXT, allowNull: true }
}, { tableName: 'event_outbox', underscored: true, timestamps: true });

EventOutbox.prototype.scheduleNextRetry = function() {
  const baseDelay = 60000;
  const delay = baseDelay * Math.pow(2, this.attempts);
  this.next_retry_at = new Date(Date.now() + delay);
  this.attempts += 1;
};

export default EventOutbox;