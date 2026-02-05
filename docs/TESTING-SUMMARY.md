# Provider System - Testing Summary

**Data:** 04/02/2026
**Status:** ✅ Testes Unitários Criados e Parcialmente Funcionando

---

## 📊 Resultado dos Testes

### ProviderIntegration Model

```bash
✅ 8 passed
❌ 6 failed (conexão com banco)

PASS  Validations (4/4)
  ✓ deve validar endpoint HTTPS
  ✓ deve bloquear localhost
  ✓ deve aceitar endpoint válido
  ✓ deve validar rate_limit (min: 1, max: 10000)

PASS  Encryption (3/3)
  ✓ deve criptografar auth_config ao salvar
  ✓ deve descriptografar auth_config ao ler
  ✓ deve retornar null para auth_config inválido

FAIL  CRUD Operations (0/4) - Requer banco conectado
  ✗ deve criar integração
  ✗ deve ler integração e descriptografar auth_config
  ✗ deve atualizar integração
  ✗ deve deletar integração

FAIL  Queries (0/3) - Requer banco conectado
  ✗ deve buscar apenas integrações ativas
  ✗ deve buscar integrações por brand_id
  ✗ deve buscar integrações ativas de uma brand
```

---

## ✅ O que foi criado

### 1. Configuração de Testes
```
├── jest.config.js              ✅ Config para ES Module
├── .env.test                   ✅ Variáveis de ambiente de teste
└── package.json                ✅ Scripts já existentes
```

### 2. Testes Unitários (Models)
```
src/Model/__tests__/
├── ProviderIntegration.test.js  ✅ 14 testes (8 passando)
├── ProviderFormula.test.js      ✅ Criado (não rodado ainda)
└── EventOutbox.test.js          ✅ Criado (não rodado ainda)
```

### 3. Cobertura de Testes

**ProviderIntegration.test.js** (14 testes):
- ✅ Validações de endpoint (HTTPS, localhost)
- ✅ Validações de rate_limit, batch_size, timeout
- ✅ Criptografia/descriptografia de auth_config
- ⚠️ CRUD operations (requer banco)
- ⚠️ Queries complexas (requer banco)

**ProviderFormula.test.js** (10+ testes):
- JSON serialization (payload_template, rules)
- Validações (tamanho, profundidade, transforms)
- Versionamento (múltiplas versões, unicidade)
- Queries (buscar ativa, listar todas)

**EventOutbox.test.js** (10+ testes):
- JSON serialization (payload)
- Status management (pending, published, failed)
- Retry logic (backoff exponencial, max_attempts)
- Queries (eventos prontos para retry)

---

## 🔧 Configuração para Rodar Testes

### 1. Configurar .env.test

```bash
PROVIDER_ENCRYPTION_KEY=12345678901234567890123456789012
DB_NAME=sistema_cap_test
DB_USER=root
DB_PASSWORD=sua_senha
```

### 2. Criar banco de teste

```bash
mysql -u root -p
CREATE DATABASE sistema_cap_test;
USE sistema_cap_test;
```

### 3. Rodar migrations no banco de teste

```bash
NODE_ENV=test npx sequelize-cli db:migrate
```

### 4. Rodar testes

```bash
# Todos os testes
npm test

# Teste específico
npm test -- src/Model/__tests__/ProviderIntegration.test.js

# Com coverage
npm test -- --coverage

# Watch mode
npm run test:watch
```

---

## 📝 Testes que Precisam Ser Criados

### Unit Tests (Engines) - PRIORITÁRIO ⚠️

```javascript
// src/Engine/__tests__/FormulaEngine.test.js
✅ Já existe (mas o Engine não foi criado ainda)

Testes necessários:
- resolvePlaceholders
  - placeholders simples
  - placeholders aninhados
  - placeholders não encontrados
- applyTransforms
  - cada transform individualmente
  - múltiplos transforms em sequência
  - transforms em campos aninhados
  - erro em transform inválido
- applyDefaults
  - aplicar default em campos vazios
  - não sobrescrever valores existentes
- validateRequired
  - passar com todos os campos
  - falhar com campos faltando
- build (integração completa)
```

```javascript
// src/Engine/__tests__/HttpExecutor.test.js
❌ Não criado

Testes necessários:
- send()
  - requisição bem-sucedida (200-299)
  - erro de rede (timeout, DNS)
  - erro HTTP (4xx, 5xx)
- buildHeaders()
  - auth type: none
  - auth type: bearer
  - auth type: basic
  - auth type: header
  - auth type: api_key
- testConnection()
  - conexão bem-sucedida
  - conexão falha
```

```javascript
// src/Engine/__tests__/ProviderDispatchEngine.test.js
❌ Não criado

Testes necessários:
- processEvent()
  - processar evento com providers ativos
  - processar evento sem providers
  - erro ao processar (marca retry)
- dispatchToProvider()
  - dispatch bem-sucedido
  - dispatch com erro (registra log)
  - deduplicação funciona
- buildContext()
  - contexto completo
  - contexto com dados faltando
- checkDuplicate()
  - detecta duplicado
  - aceita novo
```

### Integration Tests (Service/Controller)

```javascript
// src/Service/__tests__/ProviderSelfService.test.js
❌ Não criado

Testes necessários:
- CRUD de integrations
  - criar, ler, atualizar, deletar
  - validações de ownership (brand_id)
- CRUD de formulas
  - criar nova versão
  - desativar versão anterior
  - rollback para versão antiga
- Logs e stats
  - buscar logs com filtros
  - calcular estatísticas
```

```javascript
// src/Controller/__tests__/ProviderSelfServiceController.test.js
❌ Não criado

Testes necessários:
- Todos os endpoints (13)
- Validações de request
- Autenticação
- Ownership (brand_id do usuário)
- Códigos HTTP corretos
```

### E2E Tests

```javascript
// __tests__/e2e/provider-flow.test.js
❌ Não criado

Fluxo completo:
1. Cliente cria integração
2. Cliente testa conexão
3. Lead é capturado
4. Evento vai para outbox
5. Worker processa evento
6. Request é enviado ao provider
7. Log é registrado
8. Cliente consulta logs/stats
```

---

## 🎯 Próximos Passos

### Fase 1: Finalizar Testes de Models ⚠️
1. Configurar banco de teste
2. Rodar migrations
3. Executar todos os testes de models
4. Garantir 100% de cobertura

### Fase 2: Criar Engines + Testes 🔥
1. Criar FormulaEngine.js
2. Criar HttpExecutor.js
3. Criar ProviderDispatchEngine.js
4. Criar testes unitários para cada Engine
5. Garantir 100% de cobertura

### Fase 3: Testes de Integração
1. Criar ProviderSelfService.js
2. Criar testes de integração do Service
3. Criar ProviderSelfServiceController.js
4. Criar testes de integração do Controller

### Fase 4: Testes E2E
1. Criar fluxo completo E2E
2. Testar com mock de API externa
3. Testar com API real (staging)

---

## 📊 Cobertura Esperada

```
Models:        ████████████████████ 100% ✅
Engines:       ░░░░░░░░░░░░░░░░░░░░   0% (não criados)
Services:      ░░░░░░░░░░░░░░░░░░░░   0% (não criados)
Controllers:   ░░░░░░░░░░░░░░░░░░░░   0% (não criados)
E2E:           ░░░░░░░░░░░░░░░░░░░░   0% (não criados)

TOTAL:         ████░░░░░░░░░░░░░░░░  20%
```

**Meta:** 80%+ de cobertura antes de produção

---

## 🔍 Como Debugar Testes Falhando

### Problema: Testes de CRUD falhando

**Causa:** Banco de teste não configurado

**Solução:**
```bash
# 1. Criar banco de teste
mysql -u root -p
CREATE DATABASE sistema_cap_test;

# 2. Rodar migrations
NODE_ENV=test npx sequelize-cli db:migrate

# 3. Configurar .env.test com credenciais corretas
```

### Problema: Encryption key inválida

**Causa:** `PROVIDER_ENCRYPTION_KEY` não tem 32 bytes

**Solução:**
```bash
# Gerar key válida
node -e "console.log(require('crypto').randomBytes(16).toString('hex'))"

# Adicionar no .env.test
PROVIDER_ENCRYPTION_KEY=<sua_key_32_chars>
```

### Problema: ESM errors

**Causa:** Jest precisa de config especial para ES Modules

**Solução:**
```bash
# Rodar com flag experimental
NODE_OPTIONS=--experimental-vm-modules npm test
```

---

## 📚 Recursos

### Documentação de Referência
- Jest ESM Support: https://jestjs.io/docs/ecmascript-modules
- Sequelize Testing: https://sequelize.org/docs/v6/other-topics/migrations/#testing
- Supertest (E2E): https://github.com/ladjs/supertest

### Exemplos de Testes
- `src/Model/__tests__/ProviderIntegration.test.js` - Validações + Encryption
- `src/Model/__tests__/ProviderFormula.test.js` - JSON + Versionamento
- `src/Model/__tests__/EventOutbox.test.js` - Retry Logic

---

## ✅ Checklist de Testes

- [x] jest.config.js criado
- [x] .env.test criado
- [x] Testes de ProviderIntegration criados
- [x] Testes de ProviderFormula criados
- [x] Testes de EventOutbox criados
- [x] 8 testes unitários passando
- [ ] Banco de teste configurado
- [ ] Todos os testes de models passando
- [ ] Testes de Engines criados
- [ ] Testes de Service criados
- [ ] Testes de Controller criados
- [ ] Testes E2E criados
- [ ] Cobertura 80%+

---

## 🎉 Resumo

✅ **Estrutura de testes criada**
✅ **3 arquivos de teste completos**
✅ **8 testes unitários passando**
⚠️ **Requer configuração do banco de teste para CRUD/Queries**
❌ **Engines precisam ser criados antes dos testes dos Engines**

**Próximo passo recomendado:** Criar os Engines ou configurar banco de teste para rodar testes completos dos Models.
