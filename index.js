import app from './src/app.js';
import { config } from './src/Config/env.js';
import { logger } from './src/Config/logger.js';
import { testConnection } from './src/database/index.js';
import RedisService from './src/Service/RedisService.js';
import './src/workers/leadDistributionWorker.js'; // Inicia Worker
import { startOrphanLeadsProcessor } from './src/jobs/orphanLeadsProcessor.js';
import { startUpcomingInteractionsNotifier } from './src/jobs/upcomingInteractionsNotifier.js';

const startServer = async () => {
  try {
    // Testar conexão com banco
    await testConnection();

    // Conectar Redis (não bloqueia se falhar)
    await RedisService.connect();

    // Inicia cron job para processar leads órfãos (fallback se Bull falhar)
    startOrphanLeadsProcessor();

    // Inicia cron job para notificações de agendamentos próximos
    startUpcomingInteractionsNotifier();

    app.listen(config.port, () => {
      logger.info(`🚀 ${config.appName} rodando na porta ${config.port}`);
      logger.info(`📝 Ambiente: ${config.env}`);
      logger.info(`🌐 URL: http://localhost:${config.port}`);
      logger.info(`💚 Health Check: http://localhost:${config.port}/health`);
      logger.info(`📚 API Docs: http://localhost:${config.port}/api-docs`);
      logger.info('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      logger.info('');
      logger.info('🔐 Login padrão:');
      logger.info('   Email: admin@sistema-cap.com');
      logger.info('   Senha: Admin@123');
      logger.info('');
      logger.info('📡 Endpoints principais:');
      logger.info('   POST /api/v1/auth/login - Login');
      logger.info('   POST /api/v1/auth/register - Registro');
      logger.info('   GET  /api/v1/auth/me - Meus dados');
      logger.info('   GET  /api/v1/users - Listar usuários');
      logger.info('');
    });
  } catch (error) {
    logger.error('❌ Erro ao iniciar o servidor:', error);
    process.exit(1);
  }
};

// Tratamento de erros não capturados
process.on('uncaughtException', (error) => {
  logger.error('❌ Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('❌ Unhandled Rejection:', reason);
  process.exit(1);
});

// Graceful Shutdown
process.on('SIGTERM', async () => {
  logger.info('👋 SIGTERM recebido. Encerrando servidor graciosamente...');
  await RedisService.disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('👋 SIGINT recebido. Encerrando servidor graciosamente...');
  await RedisService.disconnect();
  process.exit(0);
});

startServer();
