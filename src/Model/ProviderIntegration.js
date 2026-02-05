import { DataTypes } from 'sequelize';
import sequelize from '../database/index.js';
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.PROVIDER_ENCRYPTION_KEY || 'change-me-in-production-32chars';
const ENCRYPTION_IV_LENGTH = 16;
const ENCRYPTION_ALGORITHM = 'aes-256-cbc';

const ProviderIntegration = sequelize.define('ProviderIntegration', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  brand_id: { type: DataTypes.UUID, allowNull: false },
  name: { type: DataTypes.STRING(255), allowNull: false },
  endpoint: { type: DataTypes.STRING(500), allowNull: false, validate: { isUrl: true, isHttps(value) { if (!value.startsWith('https://')) throw new Error('Endpoint must use HTTPS'); }, notLocalhost(value) { const forbiddenHosts = ['localhost', '127.0.0.1', '0.0.0.0', '::1']; const url = new URL(value); if (forbiddenHosts.some(host => url.hostname.includes(host))) throw new Error('Localhost endpoints are not allowed'); } } },
  method: { type: DataTypes.ENUM('GET', 'POST', 'PUT', 'PATCH', 'DELETE'), allowNull: false, defaultValue: 'POST' },
  auth_type: { type: DataTypes.ENUM('none', 'bearer', 'basic', 'header', 'api_key'), allowNull: false, defaultValue: 'none' },
  auth_config: { type: DataTypes.TEXT, allowNull: true, get() { const encrypted = this.getDataValue('auth_config'); if (!encrypted) return null; return ProviderIntegration.decryptAuthConfig(encrypted); }, set(value) { if (!value) { this.setDataValue('auth_config', null); return; } const encrypted = ProviderIntegration.encryptAuthConfig(value); this.setDataValue('auth_config', encrypted); } },
  rate_limit: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 60, validate: { min: 1, max: 10000 } },
  batch_size: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1, validate: { min: 1, max: 100 } },
  timeout_ms: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5000, validate: { min: 1000, max: 30000 } },
  active: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true }
}, { tableName: 'provider_integrations', underscored: true, timestamps: true });

ProviderIntegration.encryptAuthConfig = function(data) {
  const text = typeof data === 'string' ? data : JSON.stringify(data);
  const iv = crypto.randomBytes(ENCRYPTION_IV_LENGTH);
  const key = Buffer.from(ENCRYPTION_KEY.slice(0, 32));
  const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
};

ProviderIntegration.decryptAuthConfig = function(encryptedData) {
  try {
    const [ivHex, encrypted] = encryptedData.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const key = Buffer.from(ENCRYPTION_KEY.slice(0, 32));
    const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return JSON.parse(decrypted);
  } catch (error) {
    console.error('Failed to decrypt auth_config:', error.message);
    return null;
  }
};

export default ProviderIntegration;