# Provider Integration System - Resumo

Sistema completo de auto-atendimento para integrações dinâmicas de API.

## 📁 Arquivos Criados

### Database (Migrations)
```
src/database/migrations/
├── 20260204000001-create-provider-integrations.js
├── 20260204000002-create-provider-formulas.js
├── 20260204000003-create-event-outbox.js
└── 20260204000004-create-provider-dispatch-logs.js
```

### Models (Sequelize)
```
src/Model/
├── ProviderIntegration.js      # Integrações (endpoint, auth, etc)
├── ProviderFormula.js           # Fórmulas versionadas
├── EventOutbox.js               # Fila de eventos
├── ProviderDispatchLog.js       # Logs de envio
└── associations.js              # Relacionamentos
```

### Engine (Core Logic)
```
src/Engine/
├── FormulaEngine.js             # Transformação de dados
├── HttpExecutor.js              # Envio de requisições
├── ProviderDispatchEngine.js    # Orquestração
├── README.md                    # Documentação técnica
└── __tests__/
    └── FormulaEngine.test.js    # Testes unitários
```

### API Layer
```
src/Service/
└── ProviderSelfService.js       # Lógica de negócio

src/Controller/
└── ProviderSelfServiceController.js  # Handlers de rotas

src/Router/
└── providerSelfService.routes.js     # Definição de rotas

src/validators/
└── providerValidator.js              # Validações
```

### Workers
```
src/workers/
└── providerDispatchWorker.js    # Worker para processar eventos
```

### Documentation
```
docs/
├── API-SELF-SERVICE.md          # Documentação da API
├── EXEMPLO-USO-PROVIDER.md      # Exemplos práticos
├── DEPLOYMENT-PROVIDER.md       # Guia de deploy
└── PROVIDER-SYSTEM-SUMMARY.md   # Este arquivo
```

### Configuration
```
.env.example                     # Variáveis de ambiente (atualizado)
```

---

## 🗄️ Schema de Banco

### provider_integrations
Armazena configurações de integrações externas.

**Campos principais:**
- `brand_id`: Marca dona da integração
- `endpoint`: URL de destino (HTTPS obrigatório)
- `auth_type`: Tipo de autenticação
- `auth_config`: Credenciais (criptografadas)
- `rate_limit`: Requisições por minuto
- `active`: Status da integração

### provider_formulas
Fórmulas versionadas para transformação de dados.

**Campos principais:**
- `provider_id`: Integração associada
- `version`: Número da versão (auto-incremento)
- `payload_template`: Template JSON com placeholders
- `rules`: Regras de transformação e validação
- `active`: Apenas uma versão ativa por vez

### event_outbox
Fila de eventos para garantir entrega.

**Campos principais:**
- `type`: Tipo do evento (ex: `lead.captured`)
- `payload`: Dados do evento
- `status`: `pending | published | failed`
- `attempts`: Contador de tentativas
- `next_retry_at`: Próximo retry (backoff exponencial)

### provider_dispatch_logs
Observabilidade completa de cada envio.

**Campos principais:**
- `provider_id`: Integração utilizada
- `formula_version`: Versão da fórmula
- `entity_id`: ID do lead/entidade
- `status`: `success | failed | dead`
- `request_payload`: Dados enviados
- `response_code`: Status HTTP
- `response_body`: Resposta da API
- `request_hash`: Hash para deduplicação

---

## 🔄 Fluxo de Dados

```
┌──────────────────────────────────────────────────────────┐
│ 1. Cliente cadastra integração via UI                   │
│    POST /api/self-service/providers                      │
└────────────────────┬─────────────────────────────────────┘
                     │
                     v
┌──────────────────────────────────────────────────────────┐
│ 2. Sistema valida e salva                               │
│    - Endpoint HTTPS                                      │
│    - Auth config criptografado                           │
│    - Cria fórmula v1                                     │
└────────────────────┬─────────────────────────────────────┘
                     │
                     v
┌──────────────────────────────────────────────────────────┐
│ 3. Cliente testa conexão                                │
│    POST /api/self-service/providers/:id/test             │
│    → Se sucesso: active = true                           │
└────────────────────┬─────────────────────────────────────┘
                     │
                     v
┌──────────────────────────────────────────────────────────┐
│ 4. Lead capturado no sistema                            │
│    CaptureService.captureLead()                          │
│    → Cria registro em event_outbox                       │
└────────────────────┬─────────────────────────────────────┘
                     │
                     v
┌──────────────────────────────────────────────────────────┐
│ 5. Worker processa evento                               │
│    ProviderDispatchEngine.processOutboxQueue()           │
│    - Busca providers ativos da marca                     │
│    - Para cada provider:                                 │
└────────────────────┬─────────────────────────────────────┘
                     │
                     v
┌──────────────────────────────────────────────────────────┐
│ 6. FormulaEngine constrói payload                       │
│    - Resolve placeholders {{lead.name}}                  │
│    - Aplica transforms (digits_only, trim, etc)          │
│    - Aplica defaults                                     │
│    - Valida required                                     │
└────────────────────┬─────────────────────────────────────┘
                     │
                     v
┌──────────────────────────────────────────────────────────┐
│ 7. HttpExecutor envia requisição                        │
│    - Constrói headers de auth                            │
│    - Timeout configurável                                │
│    - Retorna resposta normalizada                        │
└────────────────────┬─────────────────────────────────────┘
                     │
                     v
┌──────────────────────────────────────────────────────────┐
│ 8. Log registrado                                       │
│    ProviderDispatchLog.create()                          │
│    - Request payload                                     │
│    - Response                                            │
│    - Status                                              │
└────────────────────┬─────────────────────────────────────┘
                     │
                     v
┌──────────────────────────────────────────────────────────┐
│ 9. Cliente visualiza logs/stats                         │
│    GET /api/self-service/providers/:id/logs              │
│    GET /api/self-service/providers/:id/stats             │
└──────────────────────────────────────────────────────────┘
```

---

## 🔐 Segurança

### ✅ Validações Implementadas

1. **Endpoint:**
   - HTTPS obrigatório
   - Localhost bloqueado
   - Validação de URL

2. **Payload:**
   - Tamanho máximo: 100KB
   - Profundidade máxima: 10 níveis
   - JSON schema validado

3. **Transforms:**
   - Whitelist hardcoded
   - Sem `eval()` ou código dinâmico
   - Erro imediato em transforms inválidos

4. **Auth Config:**
   - Criptografia AES-256-CBC
   - IV único por registro
   - Key em variável de ambiente

5. **Rate Limiting:**
   - Por provider
   - Configurável pelo cliente
   - Range: 1-10000 req/min

---

## 🚀 Endpoints Principais

### Provider Management
- `GET /api/self-service/providers` - Lista integrações
- `POST /api/self-service/providers` - Cria integração
- `PUT /api/self-service/providers/:id` - Atualiza
- `DELETE /api/self-service/providers/:id` - Desativa
- `POST /api/self-service/providers/:id/test` - Testa conexão

### Formula Management
- `GET /api/self-service/providers/:id/formulas` - Lista versões
- `GET /api/self-service/providers/:id/formulas/active` - Versão ativa
- `POST /api/self-service/providers/:id/formulas` - Nova versão
- `POST /api/self-service/providers/:id/formulas/:version/rollback` - Rollback

### Observability
- `GET /api/self-service/providers/:id/logs` - Logs de dispatch
- `GET /api/self-service/providers/:id/stats` - Estatísticas

---

## 🛠️ Transforms Disponíveis

| Transform | Exemplo |
|-----------|---------|
| `lowercase` | "JOÃO" → "joão" |
| `uppercase` | "joão" → "JOÃO" |
| `trim` | " joão " → "joão" |
| `digits_only` | "123.456.789-00" → "12345678900" |
| `remove_spaces` | "joão silva" → "joãosilva" |
| `truncate` | Limita tamanho (255 default) |
| `to_boolean` | "true" → true |
| `to_number` | "123" → 123 |
| `to_string` | 123 → "123" |

---

## 📊 Observabilidade

### Logs de Dispatch
Cada envio registra:
- ✅ Request payload completo
- ✅ Response HTTP (status + body)
- ✅ Versão da fórmula utilizada
- ✅ Tentativas realizadas
- ✅ Hash para deduplicação

### Estatísticas
- Total de envios
- Taxa de sucesso
- Falhas recentes
- Leads "dead letter"

### Monitoring Queries
```sql
-- Taxa de sucesso últimas 24h
SELECT
  pi.name,
  COUNT(CASE WHEN pdl.status = 'success' THEN 1 END) as success,
  COUNT(CASE WHEN pdl.status = 'failed' THEN 1 END) as failed,
  COUNT(*) as total
FROM provider_dispatch_logs pdl
JOIN provider_integrations pi ON pi.id = pdl.provider_id
WHERE pdl.executed_at >= NOW() - INTERVAL 24 HOUR
GROUP BY pi.id;
```

---

## 🔄 Versionamento de Fórmulas

### Regras
1. **Nunca atualiza versão ativa**
2. **Sempre cria nova versão**
3. **Apenas uma versão ativa por provider**
4. **Rollback disponível para qualquer versão**

### Fluxo
```
v1 (active: true)
   ↓ Cliente edita
v2 (active: true) ← v1 (active: false)
   ↓ Cliente edita novamente
v3 (active: true) ← v2 (active: false) ← v1 (active: false)
   ↓ Cliente faz rollback para v2
v3 (active: false) ← v2 (active: true) ← v1 (active: false)
```

---

## ⚙️ Configuração Rápida

### 1. Variáveis de Ambiente
```bash
PROVIDER_ENCRYPTION_KEY=your-32-char-key-here
PROVIDER_WORKER_INTERVAL_MS=60000
PROVIDER_MAX_RETRY_ATTEMPTS=5
```

### 2. Migrations
```bash
npx sequelize-cli db:migrate
```

### 3. Registrar Rotas
```javascript
// src/app.js
const providerRoutes = require('./Router/providerSelfService.routes');
app.use('/api/self-service', providerRoutes);

// Carregar associações
require('./Model/associations');
```

### 4. Iniciar Worker
```bash
node src/workers/providerDispatchWorker.js
```

---

## 📚 Documentação Adicional

- **[API-SELF-SERVICE.md](./API-SELF-SERVICE.md)**: Documentação completa da API
- **[EXEMPLO-USO-PROVIDER.md](./EXEMPLO-USO-PROVIDER.md)**: Exemplos práticos de uso
- **[DEPLOYMENT-PROVIDER.md](./DEPLOYMENT-PROVIDER.md)**: Guia de deploy em produção
- **[src/Engine/README.md](../src/Engine/README.md)**: Documentação técnica dos Engines

---

## 🎯 Próximos Passos

1. **Implementar autenticação** nas rotas (middleware JWT)
2. **Configurar PM2** para o worker em produção
3. **Adicionar testes** para Controllers e Services
4. **Implementar UI** para o cliente final
5. **Configurar monitoramento** (Grafana/Prometheus)
6. **Adicionar webhooks** para notificar cliente de falhas

---

## ✅ Checklist de Implementação

- [x] Migrations criadas
- [x] Models com validações
- [x] Engine layer (Formula, Http, Dispatch)
- [x] Service layer
- [x] Controller layer
- [x] Routes definidas
- [x] Validators implementados
- [x] Worker criado
- [x] Documentação completa
- [x] Exemplos de uso
- [x] Testes unitários (FormulaEngine)
- [x] Guia de deployment
- [ ] Autenticação/autorização
- [ ] Testes de integração
- [ ] UI/Frontend
- [ ] Monitoramento

---

## 🤝 Contribuindo

Ao adicionar novos transforms:
1. Adicionar em `ALLOWED_TRANSFORMS` (FormulaEngine.js)
2. Adicionar em `ALLOWED_TRANSFORMS` (providerValidator.js)
3. Adicionar testes em `FormulaEngine.test.js`
4. Atualizar documentação em `API-SELF-SERVICE.md`

---

## 📝 Licença

Propriedade de Sistema CAP V2 - Todos os direitos reservados.
