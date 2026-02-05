# 🏗️ ARCHITECTURE CLEAN PATTERN

> **Documento Definitivo de Arquitetura Limpa**
> A partir deste documento, todo código novo deve seguir este padrão.
> Código legado será refatorado oportunisticamente (quando tocar no módulo).

---

## 📋 ÍNDICE

1. [Visão Geral](#visão-geral)
2. [Camadas e Responsabilidades](#camadas-e-responsabilidades)
3. [Fluxo Completo de Requisição](#fluxo-completo-de-requisição)
4. [Padrões por Camada](#padrões-por-camada)
5. [Anti-Patterns (O que NÃO fazer)](#anti-patterns-o-que-não-fazer)
6. [Exemplos Práticos](#exemplos-práticos)
7. [Checklist de Code Review](#checklist-de-code-review)

---

## 🎯 VISÃO GERAL

### Stack de Camadas (Top-Down)

```
┌─────────────────────────────────────┐
│         HTTP REQUEST                │
└─────────────────────────────────────┘
              ↓
┌─────────────────────────────────────┐
│  ROUTER (routes)                    │  ← Define rotas, middlewares, autorização
│  - Rotas                            │
│  - Middlewares (auth, hierarchy)    │
│  - Autorização                      │
└─────────────────────────────────────┘
              ↓
┌─────────────────────────────────────┐
│  CONTROLLER                         │  ← Extrai dados, valida formato, retorna resposta
│  - Extrai req.body/params/query     │
│  - Valida formato básico            │
│  - Chama Service                    │
│  - Retorna ApiResponse              │
└─────────────────────────────────────┘
              ↓
┌─────────────────────────────────────┐
│  SERVICE (Orchestrator)             │  ← Orquestração, lógica de hierarquia, coordenação
│  - Valida regras de negócio         │
│  - Aplica lógica de hierarquia      │
│  - Busca dados (Repository)         │
│  - Chama Engine (lógica pura)       │
│  - Persiste resultados              │
│  - Envia notificações               │
└─────────────────────────────────────┘
       ↓              ↓
┌──────────────┐  ┌──────────────────────────────────┐
│  ENGINE      │  │  REPOSITORY                      │
│  (Pure)      │  │  (Data Access Layer)             │
│              │  │                                  │
│  - Algoritmos│  │  ✅ Queries complexas (joins)    │
│  - Cálculos  │  │  ✅ Aggregations, subqueries     │
│  - Lógica    │  │  ✅ Filtros hierárquicos         │
│  - Funções   │  │  ✅ Cache Redis + MySQL          │
│    puras     │  │  ✅ Múltiplas fontes de dados    │
│  - Zero deps │  │  ❌ SEM lógica de negócio        │
└──────────────┘  └──────────────────────────────────┘
       ↓                    ↓
┌─────────────────────────────────────┐
│  MODEL (Sequelize)                  │  ← Schema, associations, hooks
│  ⚠️ APENAS definição da tabela       │
│  ⚠️ NÃO criar métodos de negócio     │
└─────────────────────────────────────┘
       ↓
┌─────────────────────────────────────┐
│  DATABASE (MySQL)                   │
└─────────────────────────────────────┘
```

### 🎯 **POR QUE USAR REPOSITORY?**

> **DECISÃO ARQUITETURAL**: Este projeto usa Repository Pattern

#### ✅ **Quando Repository FAZ SENTIDO (nosso caso):**

1. **Queries complexas com hierarquia** (agente → manager → admin)
   ```javascript
   // Service passa hierarquia, Repository monta query complexa
   const clients = await ClientRepository.findAll({
     where: buildHierarchyFilters(hierarchyContext),
     include: ['agent', 'team', 'journey']
   });
   ```

2. **Filtros hierárquicos complexos** (privacy, permissões)
   ```javascript
   // InteractionRepository filtra por visibilidade
   if (userRole === 'agent') {
     where[Op.or] = [{ user_id: userId }, { is_private: false }];
   }
   ```

3. **Agregações e joins** (stats, reports, dashboards)
   ```javascript
   // Repository com query agregada
   const stats = await ClientRepository.getStatsByPeriod({
     startDate, endDate, groupBy: 'status'
   });
   ```

4. **Cache Redis + MySQL**
   ```javascript
   // Repository gerencia cache
   async findById(id) {
     const cached = await redis.get(`client:${id}`);
     if (cached) return cached;

     const client = await Client.findByPk(id);
     await redis.set(`client:${id}`, client, 3600);
     return client;
   }
   ```

5. **Separação de responsabilidades**
   - Service: LÓGICA DE NEGÓCIO
   - Repository: ACESSO A DADOS
   - Model: APENAS SCHEMA

#### ❌ **Quando Repository NÃO faz sentido:**
- Projeto pequeno/médio sem hierarquia complexa
- CRUD simples sem filtros complexos
- Apenas 1 tipo de usuário (sem roles)
- Sem necessidade de cache
- **Nestes casos, Service pode acessar Model diretamente**

---

## 📦 CAMADAS E RESPONSABILIDADES

### 1️⃣ **ROUTER** (src/Router/*.routes.js)

**Responsabilidade**: Definir rotas HTTP, aplicar middlewares, autorização.

#### ✅ PODE FAZER:
- Definir rotas HTTP (GET, POST, PUT, DELETE, PATCH)
- Aplicar middlewares (authMiddleware, hierarchyMiddleware)
- Autorização (`authorize('permission')`)
- Documentação Swagger

#### ❌ NÃO PODE FAZER:
- Validar dados de negócio
- Acessar banco de dados
- Conter lógica de negócio
- Chamar Services diretamente (só via Controller)

#### 📝 EXEMPLO:

```javascript
import { Router } from 'express';
import ClientController from '../Controller/ClientController.js';
import { authMiddleware, authorize } from '../Middleware/auth.middleware.js';
import { hierarchyMiddleware } from '../Middleware/hierarchy.middleware.js';

const router = Router();

// Rota pública (sem auth)
router.post('/public/register', ClientController.publicRegister);

// Rotas privadas (com auth + hierarchy)
router.use(authMiddleware);
router.use(hierarchyMiddleware);

router.get('/', authorize('view_clients'), ClientController.getAllClients);
router.post('/', authorize('manage_clients'), ClientController.createClient);
router.get('/:id', authorize('view_clients'), ClientController.getClientById);
router.put('/:id', authorize('manage_clients'), ClientController.updateClient);

export default router;
```

---

### 2️⃣ **CONTROLLER** (src/Controller/*Controller.js)

**Responsabilidade**: Interface entre HTTP e Service. Extrai dados, chama Service, retorna resposta.

#### ✅ PODE FAZER:
- Extrair dados de `req.body`, `req.params`, `req.query`, `req.user`
- Validações **SIMPLES** de formato (campo obrigatório, tipo de dado)
- Chamar Service (orquestrador)
- Retornar `ApiResponse.success()`, `ApiResponse.error()`, etc
- Try/catch para erros não tratados

#### ❌ NÃO PODE FAZER:
- Acessar Repository diretamente
- Chamar Engine diretamente ❌ **ERRO GRAVE**
- Conter lógica de negócio (algoritmos, cálculos)
- Acessar banco de dados
- Lógica de hierarquia/permissões complexas
- Criar loops, condicionais complexas

#### 📝 EXEMPLO CORRETO:

```javascript
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiResponse } from '../dto/ApiResponse.js';
import ClientService from '../Service/ClientService.js';

class ClientController {
  /**
   * ✅ CORRETO: Controller minimalista
   */
  createClient = asyncHandler(async (req, res) => {
    // 1. Extrai dados
    const clientData = {
      ...req.body,
      created_by_user_id: req.user?.id
    };

    // 2. Chama Service (toda lógica está lá)
    const client = await ClientService.createClient(clientData);

    // 3. Retorna resposta
    return ApiResponse.created(res, client, 'Cliente criado com sucesso');
  });

  /**
   * ✅ CORRETO: Validação simples permitida
   */
  updateStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    // Validação SIMPLES de campo obrigatório (OK no Controller)
    if (!status) {
      return ApiResponse.error(res, 'Status é obrigatório', 400);
    }

    const client = await ClientService.updateStatus(id, status, req.user?.id);
    return ApiResponse.success(res, client, 'Status atualizado');
  });
}

export default new ClientController();
```

#### 🚫 EXEMPLO ERRADO:

```javascript
class ClientController {
  /**
   * ❌ ERRADO: Controller chamando Engine diretamente
   */
  publicRegister = asyncHandler(async (req, res) => {
    const client = await ClientService.createClient(req.body);

    // ❌ ERRO: Controller não deve chamar Engine!
    await LeadDistributionEngine.distributeLead(client.id);

    return ApiResponse.created(res, client);
  });

  /**
   * ❌ ERRADO: Lógica de negócio no Controller
   */
  assignAgent = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { agent_id } = req.body;

    // ❌ ERRO: Busca de dados complexa deve estar no Service
    const agent = await models.User.findByPk(agent_id, {
      include: [{ association: 'agent_profile' }]
    });

    if (!agent || !agent.agent_profile) {
      return ApiResponse.error(res, 'Agente não encontrado', 404);
    }

    // ❌ ERRO: Validação de regra de negócio deve estar no Service
    if (agent.agent_profile.max_leads <= agent.current_leads) {
      return ApiResponse.error(res, 'Agente atingiu limite de leads', 400);
    }

    const client = await ClientService.assignAgent(id, agent_id);
    return ApiResponse.success(res, client);
  });
}
```

---

### 3️⃣ **SERVICE** (src/Service/*Service.js)

**Responsabilidade**: Orquestração. Coordena Repository, Engine, notificações, cache.

#### ✅ PODE FAZER:
- Validações de regras de negócio
- Lógica de hierarquia (Admin, Manager, Agent)
- Buscar dados via Repository
- Chamar Engine para lógica pura
- Persistir resultados via Repository
- Enviar notificações
- Integrar com Redis/cache
- Integrar com serviços externos (WhatsApp, Email)
- Criar registros de auditoria/journey
- Orquestrar transações complexas

#### ❌ NÃO PODE FAZER:
- Escrever SQL diretamente (usar Repository)
- Conter algoritmos complexos (usar Engine)
- Acessar `req` ou `res` (isso é do Controller)

#### 📝 EXEMPLO CORRETO:

```javascript
import ClientRepository from '../Repositories/ClientRepository.js';
import LeadDistributionEngine from '../Engine/LeadDistributionEngine.js';
import { NotFoundError, ValidationError } from '../exceptions/ApiError.js';
import { isEmail, isCPF } from '../utils/validators.js';
import { logger } from '../Config/logger.js';
import { models } from '../database/index.js';

export class ClientService {
  /**
   * ✅ CORRETO: Service como orquestrador
   */
  async createClient(clientData) {
    // 1. Validações de regras de negócio
    if (!isEmail(clientData.email)) {
      throw new ValidationError('Email inválido');
    }

    if (clientData.cpf && !isCPF(clientData.cpf)) {
      throw new ValidationError('CPF inválido');
    }

    // 2. Verificar duplicidade (via Repository)
    const existingEmail = await ClientRepository.findByEmail(clientData.email);
    if (existingEmail) {
      throw new ConflictError('Email já cadastrado');
    }

    // 3. Criar cliente (via Repository)
    const client = await ClientRepository.create(clientData);

    // 4. Criar registro inicial no journey
    await models.ClientJourney.create({
      client_id: client.id,
      stage: 'lead',
      status: 'in_progress',
      title: 'Cliente criado no sistema',
      started_at: new Date()
    });

    // 5. Log
    logger.info(`[ClientService] Cliente criado: ${client.id}`);

    return client;
  }

  /**
   * ✅ CORRETO: Service com lógica de hierarquia
   */
  async getAllClients(filters, hierarchyContext) {
    // Aplica lógica de hierarquia (regra de negócio)
    const enhancedFilters = this._applyHierarchyFilters(filters, hierarchyContext);

    // Busca via Repository
    return ClientRepository.findAll(enhancedFilters);
  }

  /**
   * ✅ CORRETO: Service orquestrando Engine
   */
  async distributeLead(leadData, clientId, context) {
    // 1. Busca dados necessários
    const rules = await DistributionRuleRepository.findActive();
    const agents = await AgentRepository.findAvailable();

    // 2. Chama Engine para lógica pura (seleção de agente)
    const selectedAgent = LeadDistributionEngine.selectAgent(
      agents,
      rules,
      leadData
    );

    // 3. Persiste resultado
    await ClientRepository.assignAgent(clientId, selectedAgent.id);

    // 4. Cria registro de auditoria
    await models.DistributionLog.create({
      client_id: clientId,
      agent_id: selectedAgent.id,
      rule_id: rule.id,
      context
    });

    // 5. Envia notificação
    await NotificationService.notifyAgentNewLead(selectedAgent.id, clientId);

    logger.info(`[ClientService] Lead ${clientId} distribuído para agente ${selectedAgent.id}`);

    return selectedAgent;
  }

  // ==================== HELPER METHODS ====================

  /**
   * ✅ CORRETO: Lógica de hierarquia no Service (não no Repository)
   */
  _applyHierarchyFilters(filters, hierarchyContext) {
    if (hierarchyContext?.level === 'agent') {
      return {
        ...filters,
        assigned_agent_id: hierarchyContext.userId
      };
    }

    if (hierarchyContext?.level === 'manager') {
      return {
        ...filters,
        team_ids: hierarchyContext.teamIds
      };
    }

    // Admin vê tudo
    return filters;
  }
}

export default new ClientService();
```

#### 🚫 EXEMPLO ERRADO:

```javascript
export class ClientService {
  /**
   * ❌ ERRADO: Algoritmo complexo dentro do Service
   */
  async distributeLeadRoundRobin(leadData) {
    const agents = await AgentRepository.findAvailable();

    // ❌ ERRO: Esta lógica deveria estar em LeadDistributionEngine
    const agentCounts = await Promise.all(
      agents.map(async (agent) => {
        const count = await models.Client.count({
          where: { assigned_agent_id: agent.id }
        });
        return { agent, count };
      })
    );

    agentCounts.sort((a, b) => a.count - b.count);
    const selectedAgent = agentCounts[0].agent;

    await ClientRepository.assignAgent(leadData.client_id, selectedAgent.id);
    return selectedAgent;
  }
}
```

---

### 4️⃣ **ENGINE** (src/Engine/*Engine.js)

**Responsabilidade**: Lógica de negócio pura. Algoritmos, cálculos, transformações.

#### ✅ PODE FAZER:
- Algoritmos complexos (Round Robin, Least Busy, etc)
- Cálculos (score, rating, pricing)
- Transformações de dados
- Validações de regras complexas
- Matching/seleção (qual agente, qual regra)
- Funções puras (mesma entrada = mesma saída)
- Lógica testável em isolamento

#### ❌ NÃO PODE FAZER:
- Acessar banco de dados
- Fazer chamadas HTTP
- Usar Redis/cache
- Importar Repository
- Importar Service
- Ter side effects
- Usar `logger` (exceto para debug interno)

#### 📝 EXEMPLO CORRETO:

```javascript
/**
 * LeadDistributionEngine
 *
 * ✅ CORRETO: Pure functions, zero dependencies, testável em isolamento
 */
class LeadDistributionEngine {
  /**
   * Seleciona agente usando Round Robin
   * @param {Array} agents - Lista de agentes disponíveis
   * @param {Array} leadCounts - [{agent_id: 1, count: 5}, ...]
   * @returns {Object} Agente selecionado
   */
  selectRoundRobin(agents, leadCounts) {
    if (agents.length === 0) {
      throw new Error('Nenhum agente disponível');
    }

    if (leadCounts.length === 0) {
      return agents[0];
    }

    // Monta mapa de contagens
    const countMap = leadCounts.reduce((map, item) => {
      map[item.agent_id] = item.count;
      return map;
    }, {});

    // Encontra agente com menor contagem
    let minAgent = agents[0];
    let minCount = countMap[minAgent.id] || 0;

    for (const agent of agents) {
      const count = countMap[agent.id] || 0;
      if (count < minCount) {
        minCount = count;
        minAgent = agent;
      }
    }

    return minAgent;
  }

  /**
   * Encontra regra de distribuição que combina com o lead
   * @param {Array} rules - Regras ativas
   * @param {Object} leadData - Dados do lead
   * @returns {Object} Regra encontrada
   */
  findMatchingRule(rules, leadData) {
    for (const rule of rules) {
      if (this._ruleMatches(rule, leadData)) {
        return rule;
      }
    }
    return null;
  }

  /**
   * Verifica se regra combina com lead
   * @private
   */
  _ruleMatches(rule, leadData) {
    // Source
    if (rule.source && rule.source !== leadData.source) {
      return false;
    }

    // Segment
    if (rule.segment && rule.segment !== leadData.segment) {
      return false;
    }

    // Score mínimo
    if (rule.min_score && leadData.score < rule.min_score) {
      return false;
    }

    return true;
  }

  /**
   * Calcula score do lead
   * @param {Object} leadData
   * @returns {Number} Score (0-100)
   */
  calculateLeadScore(leadData) {
    let score = 0;

    // Telefone completo: +10
    if (leadData.phone) score += 10;

    // Email corporativo: +20
    if (leadData.email && !leadData.email.includes('@gmail.com')) {
      score += 20;
    }

    // Empresa: +15
    if (leadData.company_name) score += 15;

    // Mensagem detalhada: +10
    if (leadData.message && leadData.message.length > 50) {
      score += 10;
    }

    // Source premium: +20
    const premiumSources = ['linkedin', 'referral', 'partner'];
    if (premiumSources.includes(leadData.source)) {
      score += 20;
    }

    return Math.min(score, 100);
  }

  /**
   * Prioriza agentes baseado em critérios
   */
  prioritizeAgents(agents, criteria) {
    const scored = agents.map(agent => ({
      agent,
      score: this._calculateAgentScore(agent, criteria)
    }));

    scored.sort((a, b) => b.score - a.score);
    return scored.map(s => s.agent);
  }

  _calculateAgentScore(agent, criteria) {
    let score = 0;

    if (criteria.preferExperienced && agent.years_experience > 2) {
      score += 30;
    }

    if (criteria.preferAvailable && agent.current_leads < agent.max_leads * 0.7) {
      score += 20;
    }

    if (criteria.preferHighRating && agent.rating >= 4.5) {
      score += 25;
    }

    return score;
  }
}

export default new LeadDistributionEngine();
```

#### 🚫 EXEMPLO ERRADO:

```javascript
class LeadDistributionEngine {
  /**
   * ❌ ERRADO: Engine acessando banco de dados
   */
  async selectRoundRobin(teamId) {
    // ❌ ERRO: Engine não deve acessar BD
    const agents = await models.User.findAll({
      where: { team_id: teamId, is_active: true }
    });

    const agentCounts = await Promise.all(
      agents.map(async (agent) => {
        // ❌ ERRO: Engine não deve fazer queries
        const count = await models.Client.count({
          where: { assigned_agent_id: agent.id }
        });
        return { agent, count };
      })
    );

    return agentCounts[0].agent;
  }

  /**
   * ❌ ERRADO: Engine com side effects
   */
  distributeAndNotify(leadData) {
    const agent = this.selectAgent(leadData);

    // ❌ ERRO: Engine não deve enviar notificações
    NotificationService.send(agent.id, 'Novo lead atribuído');

    // ❌ ERRO: Engine não deve fazer logging
    logger.info(`Lead distribuído para ${agent.id}`);

    return agent;
  }
}
```

---

### 5️⃣ **REPOSITORY** (src/Repositories/*Repository.js)

**Responsabilidade**: Acesso a dados. Queries complexas, filtros hierárquicos, cache.

> **IMPORTANTE**: Repository existe para **ISOLAR QUERIES COMPLEXAS** do Service.
> Service não deve saber **COMO** os dados são buscados, apenas **O QUE** buscar.

#### ✅ PODE FAZER:
- **CRUD puro** (Create, Read, Update, Delete)
- **Queries complexas** (joins, subqueries, aggregations)
- **Filtros hierárquicos** (recebe contexto do Service e aplica filtros)
- **Includes, joins, order by, group by**
- **Cache Redis** (get/set cache antes de consultar MySQL)
- **Múltiplas fontes** (MySQL + Redis + MongoDB)
- Retornar dados brutos do banco

#### ❌ NÃO PODE FAZER:
- Lógica de negócio (validação de CPF, regras de status)
- Algoritmos complexos (usar Engine)
- Validações complexas (exceto NotFoundError)
- Cálculos, transformações (usar Engine)
- Enviar notificações
- Chamar outros Services

#### 📝 EXEMPLO CORRETO:

```javascript
import { Op } from 'sequelize';
import Client from '../Model/ClientModel.js';
import { NotFoundError } from '../exceptions/ApiError.js';

export class ClientRepository {
  /**
   * ✅ CORRETO: Repository recebe where pronto
   */
  async findAll({ page = 1, limit = 10, where = {}, order = [['created_at', 'DESC']] }) {
    const offset = (page - 1) * limit;

    const { rows, count } = await Client.findAndCountAll({
      where, // Where vem pronto do Service
      limit,
      offset,
      order,
      include: [
        {
          association: 'assigned_agent',
          attributes: ['id', 'full_name', 'email'],
          required: false
        }
      ]
    });

    return {
      clients: rows,
      total: count,
      page,
      limit,
      totalPages: Math.ceil(count / limit)
    };
  }

  /**
   * ✅ CORRETO: Query pura
   */
  async findById(id) {
    const client = await Client.findByPk(id, {
      include: [
        { association: 'assigned_agent' },
        { association: 'score' },
        { association: 'journey', limit: 10, order: [['created_at', 'DESC']] }
      ]
    });

    if (!client) {
      throw new NotFoundError('Cliente não encontrado');
    }

    return client;
  }

  /**
   * ✅ CORRETO: Busca simples
   */
  async findByEmail(email) {
    return Client.findOne({ where: { email } });
  }

  async findByCPF(cpf) {
    return Client.findOne({ where: { cpf } });
  }

  /**
   * ✅ CORRETO: Create puro
   */
  async create(clientData) {
    return Client.create(clientData);
  }

  /**
   * ✅ CORRETO: Update puro
   */
  async update(id, clientData) {
    const client = await this.findById(id);
    return client.update(clientData);
  }

  /**
   * ✅ CORRETO: Delete puro
   */
  async delete(id) {
    const client = await this.findById(id);
    return client.destroy();
  }

  /**
   * ✅ CORRETO: Count com where simples
   */
  async countByStatus(status, where = {}) {
    return Client.count({
      where: { ...where, status }
    });
  }

  /**
   * ✅ CORRETO: Busca com where recebido
   */
  async findAvailableAgents(where = {}) {
    return models.User.findAll({
      where,
      include: [
        {
          association: 'agent_profile',
          required: true
        }
      ]
    });
  }
}

export default new ClientRepository();
```

#### 🚫 EXEMPLO ERRADO:

```javascript
export class ClientRepository {
  /**
   * ❌ ERRADO: Lógica de hierarquia no Repository
   */
  async findAll({ page, limit, filters, hierarchyContext }) {
    const where = {};

    // ❌ ERRO: Repository decidindo permissões
    if (hierarchyContext?.level === 'agent') {
      where.assigned_agent_id = hierarchyContext.userId;
    } else if (hierarchyContext?.level === 'manager') {
      // ❌ ERRO: Repository fazendo query para descobrir agentes do time
      const agentIds = await models.User.findAll({
        include: [{
          association: 'agent_profile',
          where: { team_id: { [Op.in]: hierarchyContext.teamIds } }
        }]
      });
      where.assigned_agent_id = { [Op.in]: agentIds.map(u => u.id) };
    }

    // ❌ ERRO: Lógica de busca complexa
    if (filters.search) {
      where[Op.or] = [
        { full_name: { [Op.like]: `%${filters.search}%` } },
        { email: { [Op.like]: `%${filters.search}%` } }
      ];
    }

    return Client.findAll({ where, limit, offset: (page - 1) * limit });
  }

  /**
   * ❌ ERRADO: Validação de regra de negócio no Repository
   */
  async assignAgent(clientId, agentId) {
    // ❌ ERRO: Validação deveria estar no Service
    const agent = await models.User.findByPk(agentId);
    if (!agent.agent_profile) {
      throw new ValidationError('Usuário não é um agente');
    }

    // ❌ ERRO: Lógica de capacidade deveria estar no Service
    if (agent.current_leads >= agent.max_leads) {
      throw new ValidationError('Agente atingiu limite de leads');
    }

    const client = await Client.findByPk(clientId);
    return client.update({ assigned_agent_id: agentId });
  }

  /**
   * ❌ ERRADO: Cálculo/transformação no Repository
   */
  async getStats() {
    const clients = await Client.findAll();

    // ❌ ERRO: Processamento de dados deveria estar no Service ou Engine
    const stats = {
      total: clients.length,
      avgScore: clients.reduce((sum, c) => sum + c.score, 0) / clients.length,
      byStatus: {}
    };

    clients.forEach(c => {
      stats.byStatus[c.status] = (stats.byStatus[c.status] || 0) + 1;
    });

    return stats;
  }
}
```

---

## 🔄 FLUXO COMPLETO DE REQUISIÇÃO

### Exemplo: Criar Lead e Distribuir Automaticamente

```
┌─────────────────────────────────────────────────────────┐
│ 1. CLIENT HTTP REQUEST                                  │
│    POST /api/v1/clients/public/register                 │
│    Body: { full_name, email, phone, source, message }   │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ 2. ROUTER (clients.routes.js)                          │
│    router.post('/public/register',                     │
│                ClientController.publicRegister)         │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ 3. CONTROLLER (ClientController.js)                    │
│                                                          │
│    publicRegister = asyncHandler(async (req, res) => {  │
│      // Extrai dados                                    │
│      const leadData = {                                 │
│        ...req.body,                                     │
│        status: 'lead'                                   │
│      };                                                 │
│                                                          │
│      // Chama Service                                   │
│      const client = await ClientService                 │
│        .createAndDistribute(leadData);                  │
│                                                          │
│      // Retorna resposta                                │
│      return ApiResponse.created(res, client);           │
│    });                                                  │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ 4. SERVICE (ClientService.js) - ORQUESTRADOR           │
│                                                          │
│    async createAndDistribute(leadData) {                │
│      // 4.1. Valida dados                               │
│      if (!isEmail(leadData.email)) {                    │
│        throw new ValidationError('Email inválido');     │
│      }                                                  │
│                                                          │
│      // 4.2. Verifica duplicidade (via Repository)     │
│      const existing = await ClientRepository            │
│        .findByEmail(leadData.email);                    │
│      if (existing) {                                    │
│        throw new ConflictError('Email já cadastrado');  │
│      }                                                  │
│                                                          │
│      // 4.3. Cria cliente (via Repository)             │
│      const client = await ClientRepository              │
│        .create(leadData);                               │
│                                                          │
│      // 4.4. Busca regras e agentes (via Repository)   │
│      const rules = await DistributionRuleRepository     │
│        .findActive();                                   │
│      const agents = await AgentRepository               │
│        .findAvailable();                                │
│                                                          │
│      // 4.5. Chama Engine para selecionar agente       │
│      const rule = LeadDistributionEngine                │
│        .findMatchingRule(rules, leadData);              │
│      const selectedAgent = LeadDistributionEngine       │
│        .selectAgent(agents, rule.method, leadData);     │
│                                                          │
│      // 4.6. Atribui agente (via Repository)           │
│      await ClientRepository.assignAgent(                │
│        client.id,                                       │
│        selectedAgent.id                                 │
│      );                                                 │
│                                                          │
│      // 4.7. Cria registro de auditoria                │
│      await DistributionLogRepository.create({...});     │
│                                                          │
│      // 4.8. Envia notificações                         │
│      await NotificationService.notifyAgentNewLead(...); │
│                                                          │
│      // 4.9. Log                                        │
│      logger.info(`Lead ${client.id} criado`);           │
│                                                          │
│      return client;                                     │
│    }                                                    │
└─────────────────────────────────────────────────────────┘
         ↓                           ↓
┌──────────────────────┐   ┌──────────────────────────────┐
│ 5A. ENGINE           │   │ 5B. REPOSITORY               │
│ (LeadDistribution)   │   │ (ClientRepository)           │
│                      │   │                              │
│ findMatchingRule()   │   │ findByEmail()                │
│ ├─ Loop rules        │   │ └─ SELECT * FROM clients     │
│ ├─ Check conditions  │   │     WHERE email = ?          │
│ └─ Return rule       │   │                              │
│                      │   │ create()                     │
│ selectAgent()        │   │ └─ INSERT INTO clients       │
│ ├─ Round Robin algo  │   │                              │
│ ├─ Find min count    │   │ assignAgent()                │
│ └─ Return agent      │   │ └─ UPDATE clients            │
│                      │   │     SET assigned_agent = ?   │
└──────────────────────┘   └──────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ 6. MODEL (ClientModel.js) - Sequelize                  │
│    define('Client', { ... })                            │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│ 7. DATABASE (PostgreSQL)                                │
│    INSERT INTO clients (...) VALUES (...)               │
│    UPDATE clients SET assigned_agent_id = 5 WHERE id=10 │
└─────────────────────────────────────────────────────────┘
```

---

## ❌ ANTI-PATTERNS (O QUE NÃO FAZER)

### 🚫 1. Controller Chamando Engine Diretamente

```javascript
// ❌ ERRADO
class ClientController {
  publicRegister = asyncHandler(async (req, res) => {
    const client = await ClientService.createClient(req.body);

    // ❌ Controller não deve chamar Engine!
    await LeadDistributionEngine.distributeLead(client.id);

    return ApiResponse.created(res, client);
  });
}

// ✅ CORRETO
class ClientController {
  publicRegister = asyncHandler(async (req, res) => {
    // Service faz tudo
    const client = await ClientService.createAndDistribute(req.body);
    return ApiResponse.created(res, client);
  });
}
```

### 🚫 2. Repository com Lógica de Hierarquia

```javascript
// ❌ ERRADO
class ClientRepository {
  async findAll({ filters, hierarchyContext }) {
    const where = {};

    // ❌ Repository decidindo permissões!
    if (hierarchyContext.level === 'agent') {
      where.assigned_agent_id = hierarchyContext.userId;
    }

    return Client.findAll({ where });
  }
}

// ✅ CORRETO
class ClientRepository {
  async findAll({ where, limit, offset }) {
    // Repository só faz query, where vem pronto
    return Client.findAll({ where, limit, offset });
  }
}

class ClientService {
  async getAllClients(filters, hierarchyContext) {
    // Service monta o where baseado em hierarquia
    const where = this._buildWhereFromHierarchy(hierarchyContext);
    return ClientRepository.findAll({ where, ...filters });
  }
}
```

### 🚫 3. Service com Algoritmo Complexo

```javascript
// ❌ ERRADO
class ClientService {
  async distributeRoundRobin(leadData) {
    const agents = await AgentRepository.findAvailable();

    // ❌ Algoritmo no Service!
    const agentCounts = await Promise.all(
      agents.map(async (agent) => {
        const count = await ClientRepository.countByAgent(agent.id);
        return { agent, count };
      })
    );

    agentCounts.sort((a, b) => a.count - b.count);
    return agentCounts[0].agent;
  }
}

// ✅ CORRETO
class ClientService {
  async distributeRoundRobin(leadData) {
    // 1. Busca dados
    const agents = await AgentRepository.findAvailable();
    const leadCounts = await ClientRepository.getLeadCountsByAgents(
      agents.map(a => a.id)
    );

    // 2. Chama Engine para algoritmo
    const selectedAgent = LeadDistributionEngine.selectRoundRobin(
      agents,
      leadCounts
    );

    // 3. Persiste
    await ClientRepository.assignAgent(leadData.client_id, selectedAgent.id);

    return selectedAgent;
  }
}
```

### 🚫 4. Engine com Side Effects

```javascript
// ❌ ERRADO
class LeadDistributionEngine {
  async selectAndNotify(leadData) {
    // ❌ Engine fazendo queries!
    const agents = await models.User.findAll({...});

    const selected = agents[0];

    // ❌ Engine enviando notificação!
    await NotificationService.send(selected.id, 'Novo lead');

    // ❌ Engine fazendo log!
    logger.info(`Lead distribuído`);

    return selected;
  }
}

// ✅ CORRETO
class LeadDistributionEngine {
  // Função pura: recebe dados, retorna resultado
  selectRoundRobin(agents, leadCounts) {
    if (agents.length === 0) return null;

    const countMap = leadCounts.reduce((map, item) => {
      map[item.agent_id] = item.count;
      return map;
    }, {});

    let minAgent = agents[0];
    let minCount = countMap[minAgent.id] || 0;

    for (const agent of agents) {
      const count = countMap[agent.id] || 0;
      if (count < minCount) {
        minCount = count;
        minAgent = agent;
      }
    }

    return minAgent;
  }
}
```

---

## 📚 EXEMPLOS PRÁTICOS

### Exemplo 1: Rejeitar Lead (Agente Rejeita Atribuição)

```javascript
// ============================================================
// ROUTER (clients.routes.js)
// ============================================================
router.post('/:id/reject',
  authMiddleware,
  authorize('manage_own_leads'),
  ClientController.rejectLead
);

// ============================================================
// CONTROLLER (ClientController.js)
// ============================================================
class ClientController {
  rejectLead = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;
    const agentId = req.user.id;

    // Chama Service para orquestração completa
    const result = await ClientService.rejectLead(id, agentId, reason);

    return ApiResponse.success(res, result, 'Lead rejeitado');
  });
}

// ============================================================
// SERVICE (ClientService.js)
// ============================================================
class ClientService {
  async rejectLead(clientId, agentId, reason) {
    // 1. Busca cliente
    const client = await ClientRepository.findById(clientId);

    // 2. Valida permissão
    if (client.assigned_agent_id !== agentId) {
      throw new ForbiddenError('Este lead não está atribuído a você');
    }

    if (client.status !== 'lead') {
      throw new BadRequestError('Este cliente não é mais um lead');
    }

    // 3. Remove atribuição
    await ClientRepository.assignAgent(clientId, null);

    // 4. Cria registro de rejeição
    await models.ClientInteraction.create({
      client_id: clientId,
      agent_id: agentId,
      interaction_type: 'note',
      description: `Lead rejeitado: ${reason}`,
      outcome: 'rejected'
    });

    // 5. Busca dados para redistribuição
    const rules = await DistributionRuleRepository.findActive();
    const agents = await AgentRepository.findAvailableExcept(agentId);

    // 6. Chama Engine para selecionar novo agente
    const newAgent = LeadDistributionEngine.selectAgent(
      agents,
      rules,
      client
    );

    // 7. Atribui novo agente
    if (newAgent) {
      await ClientRepository.assignAgent(clientId, newAgent.id);

      // 8. Notifica novo agente
      await NotificationService.notifyAgentNewLead(newAgent.id, clientId);
    }

    // 9. Log
    logger.info(`[ClientService] Lead ${clientId} rejeitado por ${agentId}, redistribuído para ${newAgent?.id}`);

    return {
      client_id: clientId,
      rejected_by: agentId,
      new_agent_id: newAgent?.id || null,
      reason
    };
  }
}

// ============================================================
// ENGINE (LeadDistributionEngine.js)
// ============================================================
class LeadDistributionEngine {
  // Função pura: recebe agentes e regras, retorna seleção
  selectAgent(agents, rules, leadData) {
    // 1. Encontra regra que combina
    const rule = this.findMatchingRule(rules, leadData);

    if (!rule) {
      return agents[0]; // Fallback: primeiro agente
    }

    // 2. Seleciona baseado no método da regra
    switch (rule.method) {
      case 'round_robin':
        return this.selectRoundRobin(agents, rule.leadCounts);
      case 'least_busy':
        return this.selectLeastBusy(agents, rule.lastActivities);
      case 'random':
        return this.selectRandom(agents);
      default:
        return agents[0];
    }
  }

  findMatchingRule(rules, leadData) {
    for (const rule of rules) {
      if (this._ruleMatches(rule, leadData)) {
        return rule;
      }
    }
    return null;
  }

  _ruleMatches(rule, leadData) {
    if (rule.source && rule.source !== leadData.source) return false;
    if (rule.segment && rule.segment !== leadData.segment) return false;
    return true;
  }

  selectRoundRobin(agents, leadCounts) {
    const countMap = leadCounts.reduce((map, item) => {
      map[item.agent_id] = item.count;
      return map;
    }, {});

    let minAgent = agents[0];
    let minCount = countMap[minAgent.id] || 0;

    for (const agent of agents) {
      const count = countMap[agent.id] || 0;
      if (count < minCount) {
        minCount = count;
        minAgent = agent;
      }
    }

    return minAgent;
  }
}

// ============================================================
// REPOSITORY (ClientRepository.js)
// ============================================================
class ClientRepository {
  async findById(id) {
    const client = await Client.findByPk(id);
    if (!client) {
      throw new NotFoundError('Cliente não encontrado');
    }
    return client;
  }

  async assignAgent(clientId, agentId) {
    const client = await this.findById(clientId);
    return client.update({ assigned_agent_id: agentId });
  }
}
```

---

## ✅ CHECKLIST DE CODE REVIEW

### Para Revisar Pull Requests:

#### 🔍 **ROUTER**
- [ ] Rotas estão declaradas corretamente?
- [ ] Middlewares de auth/hierarchy aplicados?
- [ ] Autorização (`authorize()`) está correta?
- [ ] Não tem lógica de negócio?

#### 🔍 **CONTROLLER**
- [ ] Apenas extrai dados de `req`?
- [ ] Apenas chama Service (não Repository/Engine)?
- [ ] Retorna ApiResponse padronizado?
- [ ] Validações são apenas de formato básico?
- [ ] Não tem loops, algoritmos complexos?

#### 🔍 **SERVICE**
- [ ] É o orquestrador principal?
- [ ] Valida regras de negócio?
- [ ] Chama Repository para dados?
- [ ] Chama Engine para lógica pura?
- [ ] Faz logging adequado?
- [ ] Não tem algoritmos complexos (mover para Engine)?

#### 🔍 **ENGINE**
- [ ] Funções são puras (sem side effects)?
- [ ] Não acessa banco de dados?
- [ ] Não importa Repository/Service?
- [ ] Não faz HTTP requests?
- [ ] Não usa logger (exceto debug)?
- [ ] É testável em isolamento?

#### 🔍 **REPOSITORY**
- [ ] Apenas queries SQL/Sequelize?
- [ ] Recebe `where` pronto (não constrói baseado em roles)?
- [ ] Não tem lógica de hierarquia?
- [ ] Não tem validações de negócio?
- [ ] Não tem cálculos/transformações?

---

## 📖 RESUMO RÁPIDO

| Camada | Responsabilidade | Pode | Não Pode |
|--------|------------------|------|----------|
| **Router** | Rotas + Auth | Rotas, middlewares, autorização | Lógica de negócio, acesso BD |
| **Controller** | HTTP Interface | Extrair req, validar formato, chamar Service | Chamar Engine/Repository, lógica complexa |
| **Service** | Orquestrador | Validar regras, chamar Engine/Repository, notificar | Algoritmos complexos, queries SQL |
| **Engine** | Lógica Pura | Algoritmos, cálculos, funções puras | Acessar BD, HTTP, side effects |
| **Repository** | Data Access | Queries SQL, CRUD puro | Lógica hierarquia, validações, cálculos |

---

## 🚀 PRÓXIMOS PASSOS

1. **Novos Domínios**: Seguir este padrão 100% (ex: Provider System)
2. **Código Legado**: Refatorar quando tocar no módulo
3. **Code Review**: Usar checklist acima
4. **Testes**: Engine deve ter 100% cobertura (funções puras)
5. **Documentação**: Cada módulo deve referenciar este doc

---

**Data de Criação**: 2026-02-04
**Autor**: Sistema CAP V2
**Status**: ✅ DOCUMENTO DEFINITIVO - Padrão oficial do projeto
