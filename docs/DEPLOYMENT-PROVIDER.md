# Deployment - Provider Integration System

Guia de implantação do sistema de integrações dinâmicas.

## Pré-requisitos

- Node.js 16+
- MySQL 8.0+
- Redis (opcional, para queue avançada)

## 1. Variáveis de Ambiente

Adicione ao `.env`:

```bash
# Provider Integration System
PROVIDER_ENCRYPTION_KEY=your-32-character-encryption-key
PROVIDER_WORKER_INTERVAL_MS=60000
PROVIDER_MAX_RETRY_ATTEMPTS=5
```

**Importante:**
- `PROVIDER_ENCRYPTION_KEY` deve ter exatamente 32 caracteres
- Nunca commite esta key no repositório
- Use uma key diferente por ambiente (dev/staging/prod)

**Gerar key segura:**
```bash
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"
```

---

## 2. Migrations

Execute as migrations para criar as tabelas:

```bash
npx sequelize-cli db:migrate
```

**Tabelas criadas:**
- `provider_integrations`
- `provider_formulas`
- `event_outbox`
- `provider_dispatch_logs`

---

## 3. Registrar Rotas

Adicione ao arquivo principal de rotas (ex: `src/app.js`):

```javascript
const providerSelfServiceRoutes = require('./Router/providerSelfService.routes');

// Registrar rotas
app.use('/api/self-service', providerSelfServiceRoutes);
```

---

## 4. Registrar Associações

No arquivo de inicialização da aplicação (ex: `src/app.js` ou `src/database/index.js`):

```javascript
// Carregar associações após definir todos os models
require('./Model/associations');
```

---

## 5. Iniciar Worker

### Desenvolvimento (local)

```bash
node src/workers/providerDispatchWorker.js
```

### Produção (PM2)

Crie arquivo `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [
    {
      name: 'sistema-cap-api',
      script: 'src/app.js',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production'
      }
    },
    {
      name: 'provider-dispatch-worker',
      script: 'src/workers/providerDispatchWorker.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
```

**Iniciar:**
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

**Monitorar:**
```bash
pm2 logs provider-dispatch-worker
pm2 monit
```

---

## 6. Configurar Nginx (opcional)

```nginx
server {
  listen 80;
  server_name api.sistemacap.com;

  location /api/self-service {
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

    # Timeouts para requisições longas (testes de conexão)
    proxy_connect_timeout 30s;
    proxy_send_timeout 30s;
    proxy_read_timeout 30s;
  }
}
```

---

## 7. Monitoramento

### Logs de Dispatch

```sql
-- Leads com falhas recentes
SELECT
  provider_id,
  COUNT(*) as failed_count,
  MAX(executed_at) as last_failure
FROM provider_dispatch_logs
WHERE status = 'failed'
  AND executed_at >= NOW() - INTERVAL 1 HOUR
GROUP BY provider_id;
```

### Eventos não processados

```sql
-- Eventos pendentes há mais de 5 minutos
SELECT
  id,
  type,
  attempts,
  created_at
FROM event_outbox
WHERE status = 'pending'
  AND created_at < NOW() - INTERVAL 5 MINUTE;
```

### Integrações inativas com eventos

```sql
-- Integrações desativadas mas com eventos recentes
SELECT
  pi.id,
  pi.name,
  pi.brand_id,
  pi.active,
  COUNT(eo.id) as pending_events
FROM provider_integrations pi
LEFT JOIN event_outbox eo ON eo.payload->>'$.brand_id' = pi.brand_id
WHERE pi.active = false
  AND eo.status = 'pending'
  AND eo.created_at >= NOW() - INTERVAL 1 DAY
GROUP BY pi.id;
```

---

## 8. Health Check

Adicione endpoint de health check:

```javascript
// src/Router/healthcheck.routes.js
const express = require('express');
const router = express.Router();
const EventOutbox = require('../Model/EventOutbox');
const { Op } = require('sequelize');

router.get('/health/providers', async (req, res) => {
  try {
    // Verifica eventos travados
    const stuckEvents = await EventOutbox.count({
      where: {
        status: 'pending',
        created_at: {
          [Op.lt]: new Date(Date.now() - 5 * 60 * 1000) // > 5 min
        }
      }
    });

    const healthy = stuckEvents === 0;

    res.status(healthy ? 200 : 503).json({
      healthy,
      stuck_events: stuckEvents,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    res.status(503).json({
      healthy: false,
      error: error.message
    });
  }
});

module.exports = router;
```

---

## 9. Backup & Restore

### Backup das configurações

```bash
# Backup apenas das tabelas de provider
mysqldump -u root -p sistema_cap_prod \
  provider_integrations \
  provider_formulas \
  > backup_providers_$(date +%Y%m%d).sql
```

### Restore

```bash
mysql -u root -p sistema_cap_prod < backup_providers_20260204.sql
```

---

## 10. Segurança

### Validar HTTPS em produção

Adicione middleware:

```javascript
// src/Middleware/httpsOnly.js
module.exports = (req, res, next) => {
  if (process.env.NODE_ENV === 'production' && !req.secure) {
    return res.status(400).json({
      success: false,
      message: 'HTTPS required'
    });
  }
  next();
};
```

### Rate Limiting específico

```javascript
const rateLimit = require('express-rate-limit');

const providerApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // 100 requests por 15min
  message: 'Too many requests from this IP'
});

app.use('/api/self-service', providerApiLimiter);
```

---

## 11. Troubleshooting

### Problema: Worker não processa eventos

**Verificar:**
1. Worker está rodando? `pm2 list`
2. Eventos na outbox? `SELECT * FROM event_outbox WHERE status='pending' LIMIT 10;`
3. Logs do worker: `pm2 logs provider-dispatch-worker`

**Soluções:**
```bash
# Reiniciar worker
pm2 restart provider-dispatch-worker

# Limpar eventos travados (CUIDADO!)
UPDATE event_outbox
SET status = 'failed',
    error_message = 'Manually marked as failed'
WHERE status = 'pending'
  AND created_at < NOW() - INTERVAL 1 HOUR;
```

### Problema: Auth config corrompida

**Sintomas:** Erro ao descriptografar `auth_config`

**Causa:** `PROVIDER_ENCRYPTION_KEY` mudou após criação

**Solução:**
```sql
-- Desativa integração afetada
UPDATE provider_integrations
SET active = false
WHERE id = 'uuid-da-integracao';
```

Cliente precisa recriar a integração.

### Problema: Rate limit excedido

**Sintomas:** Provider retorna 429 (Too Many Requests)

**Solução:**
```sql
-- Ajusta rate_limit da integração
UPDATE provider_integrations
SET rate_limit = 30
WHERE id = 'uuid-da-integracao';
```

---

## 12. Upgrade (Rollout)

### Passo 1: Deploy código
```bash
git pull origin master
npm install
```

### Passo 2: Migrations
```bash
npx sequelize-cli db:migrate
```

### Passo 3: Restart serviços
```bash
pm2 restart sistema-cap-api
pm2 restart provider-dispatch-worker
```

### Passo 4: Validar
```bash
curl https://api.sistemacap.com/health/providers
```

---

## 13. Rollback

Se algo der errado:

```bash
# 1. Revert código
git checkout <commit-anterior>

# 2. Rollback migrations
npx sequelize-cli db:migrate:undo

# 3. Restart
pm2 restart all
```

---

## Checklist de Deploy

- [ ] `.env` configurado com `PROVIDER_ENCRYPTION_KEY`
- [ ] Migrations executadas
- [ ] Rotas registradas em `src/app.js`
- [ ] Associações carregadas
- [ ] Worker configurado no PM2
- [ ] Nginx configurado (se aplicável)
- [ ] Health check funcionando
- [ ] Logs sendo monitorados
- [ ] Backup configurado
- [ ] Rate limiting aplicado
- [ ] Documentação atualizada

---

## Suporte

Para problemas:
1. Verifique logs: `pm2 logs`
2. Consulte tabela `provider_dispatch_logs`
3. Ative `DB_LOGGING=true` para debug SQL
