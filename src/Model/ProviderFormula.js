import { DataTypes } from 'sequelize';
import sequelize from '../database/index.js';

const ProviderFormula = sequelize.define('ProviderFormula', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  provider_id: { type: DataTypes.UUID, allowNull: false },
  version: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
  payload_template: { type: DataTypes.TEXT, allowNull: false, get() { const raw = this.getDataValue('payload_template'); return raw ? JSON.parse(raw) : {}; }, set(value) { this.setDataValue('payload_template', JSON.stringify(value)); } },
  rules: { type: DataTypes.TEXT, allowNull: true, get() { const raw = this.getDataValue('rules'); return raw ? JSON.parse(raw) : null; }, set(value) { if (!value) { this.setDataValue('rules', null); return; } this.setDataValue('rules', JSON.stringify(value)); } },
  active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
  created_by: { type: DataTypes.UUID, allowNull: true }
}, { tableName: 'provider_formulas', underscored: true, timestamps: true });

export default ProviderFormula;