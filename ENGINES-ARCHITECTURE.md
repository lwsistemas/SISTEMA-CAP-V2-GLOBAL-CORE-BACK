# 🏗️ Arquitetura de Engines - Sistema CAP V2

## 📋 Índice

- [Visão Geral](#visão-geral)
- [BaseEngine](#baseengine)
- [LeadDistributionEngine](#leaddistributionengine)
- [Mecanismos de Segurança](#mecanismos-de-segurança)
- [Fallback Strategy](#fallback-strategy)
- [Health Check](#health-check)
- [Deployment](#deployment)

---

## 🎯 Visão Geral

O sistema de Engines fornece **processamento assíncrono e resiliente** de jobs usando **Bull (Redis)** como fila principal e **MySQL** como fallback quando Redis cai.

### Arquitetura

```
┌──────────────────────────────────────────────────────────────┐
│                    CONTROLLER LAYER                           │
│  ┌───────────────────────────────────────────────────────┐   │
│  │  POST /api/v1/clients/public/register                  │   │
│  │  → Cria lead no MySQL                                  │   │
│  │  → Adiciona job na Engine                              │   │
│  │  → Retorna 201 IMEDIATAMENTE (não espera processing)   │   │
│  └───────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                      ENGINE LAYER                             │
│  ┌───────────────────────────────────────────────────────┐   │
│  │  LeadDistributionEngine.distributeLead()              │   │
│  │  ├─ Tenta Bull (Redis)                ✅ FAST         │   │
│  │  └─ Fallback MySQL se Redis cair      ✅ SAFE         │   │
│  └───────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────┘
                            │
              ┌─────────────┴─────────────┐
              ▼                           ▼
   ┌──────────────────┐       ┌──────────────────┐
   │   BULL QUEUE     │       │  MYSQL FALLBACK  │
   │   (Redis)        │       │  (job_queue)     │
   │                  │       │                  │
   │  ⚡ Fast         │       │  🛡️ Failsafe    │
   │  🔄 Retry 3x     │       │  🔄 Polling      │
   │  📊 Monitoring   │       │  💾 Persistent   │
   └────────┬─────────┘       └────────┬─────────┘
            │                          │
            ▼                          ▼
   ┌────────────────────────────────────────┐
   │      WORKER PROCESSES                   │
   │  - Bull workers (5 concurrent)          │
   │  - MySQL worker (polling 3s)            │
   │  - Job processors                       │
   └────────────────────────────────────────┘
                    │
                    ▼
   ┌────────────────────────────────────────┐
   │     BUSINESS LOGIC                      │
   │  LeadDistributionService                │
   │  - Busca regras                         │
   │  - Seleciona agente                     │
   │  - Atribui lead                         │
   │  - Dispara notificações                 │
   └────────────────────────────────────────┘
```

---

## 🔧 BaseEngine

Classe abstrata que fornece toda a infraestrutura para Engines especializadas.

### Recursos

✅ **Dual Queue System**: Bull (Redis) + MySQL fallback
✅ **Retry Strategy**: 3 tentativas com backoff exponencial
✅ **Dead Letter Queue (DLQ)**: Jobs que falharam definitivamente
✅ **Job Timeout**: Previne travamento (60s default)
✅ **Idempotência**: Mesmo job executado 2x = mesmo resultado
✅ **Health Check**: Monitora status das filas
✅ **Logs Detalhados**: Auditoria completa

### Uso

```javascript
import BaseEngine from './BaseEngine.js';

class MyCustomEngine extends BaseEngine {
  constructor() {
    super('my-queue', {
      defaultJobOptions: {
        attempts: 3,
        timeout: 30000,
        priority: 1,
      },
      enableDLQ: true,
      enableFallback: true,
    });
  }

  // OBRIGATÓRIO: Definir processadores Bull
  setupBullProcessors() {
    this.bullQueue.process('my-job-type', async (job) => {
      return await this.processMyJob(job);
    });
  }

  // OBRIGATÓRIO: Router de jobs
  async processJob(job) {
    const { jobType } = job.data;

    switch (jobType) {
      case 'my-job-type':
        return await this.processMyJob(job);
      default:
        throw new Error(`Unknown job type: ${jobType}`);
    }
  }

  // Lógica de negócio
  async processMyJob(job) {
    const { payload } = job.data;
    // ... implementar lógica
    return { success: true };
  }
}

export default new MyCustomEngine();
```

### Métodos Principais

#### `addJob(jobType, payload, options)`

Adiciona job na fila (com fallback automático)

```javascript
await myEngine.addJob('my-job-type',
  { userId: 123, data: {...} },
  {
    priority: 1,      // Alta prioridade
    attempts: 3,      // 3 tentativas
    timeout: 30000,   // 30 segundos
    delay: 5000,      // Atrasar 5s (opcional)
  }
);
```

#### `getHealth()`

Retorna status da fila

```javascript
const health = await myEngine.getHealth();
// {
//   queue: 'my-queue',
//   redis: { available: true, stats: {...} },
//   mysql: { available: true, stats: {...} }
// }
```

#### `cleanOldJobs(days)`

Limpa jobs completados antigos

```javascript
await myEngine.cleanOldJobs(7); // Remove jobs de 7+ dias
```

---

## 📨 LeadDistributionEngine

Engine especializada em distribuição de leads.

### Jobs Disponíveis

| Job Type | Descrição | Prioridade |
|----------|-----------|------------|
| `distribute-lead` | Distribui novo lead | 1 (alta) |
| `redistribute-lead` | Redistribui lead rejeitado | 1 (alta) |
| `notify-agent` | Notifica agente | 2 (média) |
| `send-welcome-email` | Email boas-vindas | 3 (baixa) |

### Fluxo de Distribuição

```
┌─────────────────────┐
│ 1. Lead Criado      │  POST /api/v1/clients/public/register
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ 2. Add Job na Fila  │  LeadDistributionEngine.distributeLead()
└──────────┬──────────┘
           │
           ▼
┌─────────────────────┐
│ 3. Worker Processa  │  Assíncrono (Bull ou MySQL)
└──────────┬──────────┘
           │
           ▼
┌─────────────────────────────────────┐
│ 4. LeadDistributionService          │
│    ├─ Busca regra aplicável         │
│    ├─ Busca agentes disponíveis     │
│    ├─ Seleciona melhor agente       │
│    ├─ Atribui lead                  │
│    └─ Cria registro no journey      │
└──────────┬──────────────────────────┘
           │
           ▼
┌─────────────────────────────────────┐
│ 5. Dispara Jobs Secundários         │
│    ├─ notify-agent (notificar)      │
│    └─ send-welcome-email (email)    │
└─────────────────────────────────────┘
```

### Exemplos de Uso

#### Distribuir Novo Lead

```javascript
import LeadDistributionEngine from '../Engine/LeadDistributionEngine.js';

// No controller
const client = await ClientService.createClient(leadData);

await LeadDistributionEngine.distributeLead(
  leadData,
  client.id,
  {
    userId: req.user?.id,
    ip: req.ip,
    source: 'public_api',
  }
);

// Responde IMEDIATAMENTE ao cliente
return ApiResponse.created(res, client, 'Lead cadastrado!');
```

#### Redistribuir Lead Rejeitado

```javascript
await LeadDistributionEngine.redistributeLead(
  clientId,
  previousAgentId,
  'Perfil não compatível',
  {
    userId: agentId,
    ip: req.ip,
  }
);
```

---

## 🛡️ Mecanismos de Segurança

### 1. Retry Strategy (Backoff Exponencial)

```javascript
{
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 2000  // 2s, 4s, 8s
  }
}
```

**Cenário:**
- Tentativa 1: Falha → espera 2s
- Tentativa 2: Falha → espera 4s
- Tentativa 3: Falha → move para DLQ

### 2. Dead Letter Queue (DLQ)

Jobs que falharam após todas as tentativas vão para DLQ:

```javascript
queue_name: 'lead-distribution:dlq'
status: 'dead'
```

**Consultar DLQ:**

```sql
SELECT * FROM job_queue
WHERE queue_name LIKE '%:dlq'
AND status = 'dead'
ORDER BY failed_at DESC;
```

### 3. Job Timeout

Previne jobs travados:

```javascript
{
  timeout: 60000  // 60 segundos
}
```

Se job não completar em 60s, é marcado como `stalled` e retriado.

### 4. Idempotência

Mesmo job executado múltiplas vezes = mesmo resultado:

```javascript
async processDistributeLead(job) {
  const client = await models.Client.findByPk(clientId);

  // ✅ Verifica se já foi processado
  if (client.assigned_agent_id) {
    logger.warn('Lead já atribuído. Skipping.');
    return { success: false, reason: 'already_assigned' };
  }

  // Processa normalmente...
}
```

### 5. Transaction Rollback

Em caso de erro, desfaz tudo:

```javascript
const transaction = await sequelize.transaction();

try {
  await models.Client.update({...}, { transaction });
  await models.ClientJourney.create({...}, { transaction });

  await transaction.commit();
} catch (error) {
  await transaction.rollback();
  throw error;
}
```

---

## 🔄 Fallback Strategy

### Cenário: Redis Cai

```
┌────────────────────────────────────────────────────┐
│ FASE 1: REDIS HEALTHY                               │
├────────────────────────────────────────────────────┤
│ Controller → LeadDistributionEngine.addJob()       │
│         ↓                                          │
│   ✅ Bull Queue (Redis)                            │
│         ↓                                          │
│   🚀 Processamento rápido (< 1s)                   │
└────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────┐
│ FASE 2: REDIS DOWN ❌                              │
├────────────────────────────────────────────────────┤
│ Controller → LeadDistributionEngine.addJob()       │
│         ↓                                          │
│   ❌ Bull Queue falha (Redis unavailable)         │
│         ↓                                          │
│   🔄 FALLBACK: MySQL (job_queue)                   │
│         ↓                                          │
│   ⚠️ Processamento mais lento (polling 3s)        │
│         ↓                                          │
│   ✅ Job NÃO SE PERDE                              │
└────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────┐
│ FASE 3: REDIS VOLTA ✅                             │
├────────────────────────────────────────────────────┤
│ Sistema detecta Redis online                       │
│         ↓                                          │
│   ✅ Volta a usar Bull Queue                       │
│         ↓                                          │
│   🚀 Processamento rápido novamente                │
│         ↓                                          │
│   MySQL worker continua processando backlog        │
└────────────────────────────────────────────────────┘
```

### Código do Fallback

```javascript
// BaseEngine.js - addJob()
async addJob(jobType, payload, options = {}) {
  // 1️⃣ TENTAR Bull (Redis)
  if (await this.canUseBull()) {
    try {
      const job = await this.bullQueue.add(jobType, jobData, options);
      return { success: true, method: 'bull', jobId: job.id };
    } catch (error) {
      // Falhou, Redis pode estar down
      logger.error('Bull failed. Trying MySQL fallback...');
    }
  }

  // 2️⃣ FALLBACK MySQL
  if (this.options.enableFallback) {
    return await this.addJobToMysql(jobType, jobData, options);
  }

  throw new Error('Redis unavailable and fallback is disabled');
}
```

---

## 🩺 Health Check

### Endpoints Disponíveis

| Endpoint | Descrição | Uso |
|----------|-----------|-----|
| `GET /health` | Health check completo | Monitoramento geral |
| `GET /health/simple` | Check básico (MySQL) | Load balancers |
| `GET /health/ready` | Readiness probe | Kubernetes readiness |
| `GET /health/live` | Liveness probe | Kubernetes liveness |
| `GET /health/queues` | Stats das filas | Monitoramento de jobs |

### Exemplo de Response

```json
{
  "status": "healthy",
  "timestamp": "2026-02-04T04:30:00.000Z",
  "responseTime": 45,
  "services": {
    "mysql": {
      "status": "healthy",
      "latency": 12,
      "database": "sistema_cap_dev"
    },
    "redis": {
      "status": "healthy",
      "latency": 3,
      "response": "PONG"
    },
    "queues": {
      "status": "healthy",
      "queues": {
        "leadDistribution": {
          "queue": "lead-distribution",
          "redis": {
            "available": true,
            "stats": {
              "waiting": 5,
              "active": 2,
              "completed": 1234,
              "failed": 12
            }
          },
          "mysql": {
            "available": true,
            "stats": [
              { "status": "pending", "count": 3 },
              { "status": "completed", "count": 567 }
            ]
          }
        }
      }
    }
  },
  "metadata": {
    "nodeEnv": "development",
    "uptime": 86400,
    "memoryUsage": {...}
  }
}
```

### Monitoramento Externo

#### Kubernetes

```yaml
# deployment.yaml
livenessProbe:
  httpGet:
    path: /health/live
    port: 3000
  initialDelaySeconds: 30
  periodSeconds: 10

readinessProbe:
  httpGet:
    path: /health/ready
    port: 3000
  initialDelaySeconds: 10
  periodSeconds: 5
```

#### AWS ELB / ALB

```
Health Check Path: /health/simple
Interval: 30 seconds
Timeout: 5 seconds
Healthy Threshold: 2
Unhealthy Threshold: 3
```

---

## 🚀 Deployment

### 1. Executar Migration

```bash
npx sequelize-cli db:migrate
```

Isso cria a tabela `job_queue`.

### 2. Configurar Variáveis de Ambiente

```env
# Redis (Principal)
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=

# MySQL (Fallback)
DB_HOST=localhost
DB_PORT=3306
DB_NAME=sistema_cap_dev
DB_USER=root
DB_PASSWORD=
```

### 3. Iniciar Aplicação

```bash
npm run dev
```

**O que acontece:**

1. ✅ BaseEngine inicializa Bull Queue
2. ✅ MySQL worker inicia (polling 3s)
3. ✅ Health check disponível em `/health`
4. ✅ Sistema pronto para receber jobs

### 4. Testar Sistema

#### Criar Lead via API

```bash
curl -X POST http://localhost:3000/api/v1/clients/public/register \
  -H "Content-Type: application/json" \
  -d '{
    "client_type": "person",
    "full_name": "João Silva",
    "email": "joao@example.com",
    "phone": "(11) 99999-9999",
    "source": "website"
  }'
```

**Response (imediata):**

```json
{
  "statusCode": 201,
  "message": "Cadastro realizado com sucesso!",
  "data": {
    "id": 44,
    "full_name": "João Silva",
    "email": "joao@example.com",
    "status": "lead"
  }
}
```

**Nos logs (assíncrono):**

```
[LeadDistributionEngine] Job 123 added to Bull (distribute-lead)
[LeadDistributionEngine] Processing job 123 (distribute-lead)
[LeadDistribution] Iniciando distribuição para lead 44
[LeadDistribution] Regra encontrada: Distribuição Padrão (ID: 1)
[LeadDistribution] Time 1: 5 agentes total, 3 disponíveis no Redis
[LeadDistribution] Lead 44 atribuído ao agente 7 (Maria Santos)
[LeadDistributionEngine] Job 123 completed
```

#### Verificar Health

```bash
curl http://localhost:3000/health
```

#### Verificar Filas

```bash
curl http://localhost:3000/health/queues
```

### 5. Simular Falha do Redis

```bash
# Parar Redis
sudo systemctl stop redis

# Criar novo lead
curl -X POST http://localhost:3000/api/v1/clients/public/register \
  -H "Content-Type: application/json" \
  -d '{...}'
```

**Logs:**

```
[LeadDistributionEngine] Failed to add job to Bull: Redis unavailable
[LeadDistributionEngine] Redis unavailable. Using MySQL fallback.
[LeadDistributionEngine] Job 1 added to MySQL (distribute-lead)
[LeadDistributionEngine] MySQL worker started (interval: 3000ms)
[LeadDistributionEngine] Processing MySQL job 1
[LeadDistribution] Lead 45 atribuído ao agente 8
[LeadDistributionEngine] MySQL job 1 completed
```

✅ **Lead não se perdeu!**

### 6. Redis Volta

```bash
# Iniciar Redis
sudo systemctl start redis
```

**Logs:**

```
[Redis] Reconnecting...
[Redis] Connected successfully
[LeadDistributionEngine] Redis reconnected
```

Sistema volta a usar Bull automaticamente.

---

## 📊 Monitoramento de Produção

### Métricas Importantes

| Métrica | Alerta | Ação |
|---------|--------|------|
| `waiting` jobs > 100 | ⚠️ Warning | Escalar workers |
| `failed` jobs > 50 | 🔴 Critical | Investigar erros |
| Redis latency > 100ms | ⚠️ Warning | Verificar Redis |
| MySQL latency > 500ms | ⚠️ Warning | Otimizar queries |
| DLQ count > 10 | 🔴 Critical | Revisar jobs falhados |

### Dashboards Recomendados

- **Grafana**: Visualizar métricas em tempo real
- **Bull Board**: UI para gerenciar filas Bull
- **Sentry**: Capturar erros de jobs

### Logs

Todos os jobs são logados com:
- ✅ Job ID
- ✅ Job type
- ✅ Payload
- ✅ Tempo de execução
- ✅ Resultado ou erro

```bash
# Filtrar logs de distribuição
grep "LeadDistribution" logs/app-$(date +%Y-%m-%d).log

# Ver jobs falhados
grep "failed" logs/app-$(date +%Y-%m-%d).log
```

---

## 🎓 Best Practices

### ✅ DO

1. **Sempre use Engines para jobs assíncronos**
   - Distribuição de leads
   - Envio de emails
   - Processamento em lote
   - Relatórios

2. **Configure timeouts adequados**
   ```javascript
   timeout: 30000  // Jobs rápidos
   timeout: 300000 // Jobs pesados (5 min)
   ```

3. **Use prioridades**
   ```javascript
   priority: 1  // Crítico (distribuição)
   priority: 2  // Importante (notificações)
   priority: 3  // Normal (emails)
   ```

4. **Implemente idempotência**
   - Verifique se job já foi processado
   - Use unique constraints no banco

5. **Log tudo**
   - Início do job
   - Cada step importante
   - Resultado final
   - Erros detalhados

### ❌ DON'T

1. **Nunca processe jobs síncronos na requisição HTTP**
   ```javascript
   // ❌ RUIM
   await LeadDistributionService.distributeLeadToAgent(...)

   // ✅ BOM
   await LeadDistributionEngine.distributeLead(...)
   ```

2. **Não ignore erros de jobs**
   - Configure DLQ
   - Monitore jobs falhados
   - Investigue e corrija

3. **Não crie jobs muito pesados**
   - Se job demora > 5 min, divida em sub-jobs
   - Use batch processing

4. **Não confie apenas no Redis**
   - Sempre habilite fallback MySQL
   - Tenha plano de contingência

---

## 📚 Referências

- **Bull**: https://github.com/OptimalBits/bull
- **Bull Board** (UI): https://github.com/felixmosh/bull-board
- **Redis**: https://redis.io/docs/
- **Sequelize**: https://sequelize.org/docs/

---

**Sistema CAP V2 - Engines Architecture** 🚀
Documentação criada em: 2026-02-04
