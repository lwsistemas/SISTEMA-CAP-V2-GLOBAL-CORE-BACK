import ProviderIntegration from './ProviderIntegration.js';
import ProviderFormula from './ProviderFormula.js';
import ProviderDispatchLog from './ProviderDispatchLog.js';

ProviderIntegration.hasMany(ProviderFormula, { foreignKey: 'provider_id', as: 'formulas' });
ProviderFormula.belongsTo(ProviderIntegration, { foreignKey: 'provider_id', as: 'provider' });
ProviderIntegration.hasMany(ProviderDispatchLog, { foreignKey: 'provider_id', as: 'dispatch_logs' });
ProviderDispatchLog.belongsTo(ProviderIntegration, { foreignKey: 'provider_id', as: 'provider' });

export default { ProviderIntegration, ProviderFormula, ProviderDispatchLog };