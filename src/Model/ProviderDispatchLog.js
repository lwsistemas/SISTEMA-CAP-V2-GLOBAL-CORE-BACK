import { DataTypes } from 'sequelize';
import sequelize from '../database/index.js';
import crypto from 'crypto';

const ProviderDispatchLog = sequelize.define('ProviderDispatchLog', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  provider_id: { type: DataTypes.UUID, allowNull: false },
  formula_version: { type: DataTypes.INTEGER, allowNull: false },
  entity_id: { type: DataTypes.UUID, allowNull: false },
  entity_type: { type: DataTypes.STRING(50), allowNull: false, defaultValue: 'lead' },
  status: { type: DataTypes.ENUM('success', 'failed', 'dead'), allowNull: false },
  request_hash: { type: DataTypes.STRING(64), allowNull: true },
  request_payload: { type: DataTypes.TEXT, allowNull: true, get() { const raw = this.getDataValue('request_payload'); return raw ? JSON.parse(raw) : null; }, set(value) { if (!value) { this.setDataValue('request_payload', null); return; } this.setDataValue('request_payload', JSON.stringify(value)); } },
  response_code: { type: DataTypes.INTEGER, allowNull: true },
  response_body: { type: DataTypes.TEXT, allowNull: true },
  error_message: { type: DataTypes.TEXT, allowNull: true },
  attempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
  executed_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
}, { tableName: 'provider_dispatch_logs', underscored: true, timestamps: true, updatedAt: false });

ProviderDispatchLog.generateRequestHash = function(providerId, entityId, payload) {
  const data = `${providerId}:${entityId}:${JSON.stringify(payload)}`;
  return crypto.createHash('sha256').update(data).digest('hex');
};

export default ProviderDispatchLog;