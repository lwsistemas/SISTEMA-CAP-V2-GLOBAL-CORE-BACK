# Refatoração: LeadDistribution

## 🎯 Problema Identificado

O **LeadDistributionService** estava fazendo papel de **Engine** (motor de regras), violando o princípio de separação de responsabilidades.

```
❌ ANTES: Service fazia TUDO
- Lógica de negócio (algoritmos)
- Acesso ao banco
- Orquestração
- Notificações
```

---

## ✅ Solução: Separar em Camadas

### **Engine** (Lógica Pura)
```javascript
// src/Engine/LeadDistributionEngine.js
// ✅ Funções puras
// ✅ Sem dependências externas
// ✅ Testável isoladamente
// ✅ Reutilizável

- findMatchingRule(rules, leadData)      // Matching de regras
- ruleMatchesLead(rule, leadData)       // Validação de match
- filterAvailableAgents(agents, ids)    // Filtro de disponibilidade
- selectAgent(agents, method, data)     // Algoritmo de seleção
- selectRoundRobin(agents, counts)      // Round Robin
- selectLeastBusy(agents, activity)     // Least Busy
- selectRandom(agents)                  // Random
- calculateDistributionStats()          // Estatísticas
- canReceiveMore(agent, leads, max)    // Validação de capacidade
- prioritizeAgents(agents, criteria)    // Priorização
```

### **Service** (Orquestração)
```javascript
// src/Service/LeadDistributionService.js
// ✅ Coordena fluxo
// ✅ Busca dados no banco
// ✅ Chama Engine para lógica
// ✅ Persiste resultado
// ✅ Envia notificações

- distributeLeadToAgent(leadData, clientId)
- fetchActiveRules()
- fetchTeamAgents(teamId)
- collectAgentData(agents, method)
- getLeadCounts(agentIds)
- getActivityCounts(agentIds)
- assignAgentToLead(clientId, agentId, rule)
- sendNotifications(rule, clientId, agent)
- triggerAutoCall(clientId, agent)
- getDistributionStats(teamId)
```

---

## 📊 Comparação

### ❌ ANTES (Service monolítico):
```javascript
// src/Service/LeadDistributionService.js (315 linhas)

class LeadDistributionService {
  async distributeLeadToAgent(leadData, clientId) {
    const rules = await models.LeadDistributionRule.findAll(...);

    // ❌ Lógica de matching DENTRO do Service
    for (const rule of rules) {
      if (rule.matchesLead(leadData)) {
        // ...
      }
    }

    // ❌ Algoritmo DENTRO do Service
    const agents = await models.User.findAll(...);
    switch (method) {
      case 'round_robin':
        // ❌ Lógica de Round Robin aqui
        const agentCounts = await Promise.all(...);
        agentCounts.sort((a, b) => a.count - b.count);
        return agentCounts[0].agent;
    }
  }
}
```

**Problemas:**
- ❌ Service acoplado aos algoritmos
- ❌ Difícil testar algoritmos isoladamente
- ❌ Não reutilizável em outros contextos
- ❌ Service com responsabilidade demais (315 linhas)

### ✅ DEPOIS (Engine + Service):

```javascript
// src/Engine/LeadDistributionEngine.js (280 linhas)
// ✅ Lógica pura, testável, reutilizável

class LeadDistributionEngine {
  // ✅ Funções puras (dado X, retorna Y)
  findMatchingRule(rules, leadData) {
    for (const rule of rules) {
      if (this.ruleMatchesLead(rule, leadData)) {
        return rule;
      }
    }
    return null;
  }

  selectRoundRobin(agents, leadCounts) {
    const countMap = leadCounts.reduce(...);
    let minAgent = agents[0];
    // ... lógica pura
    return minAgent;
  }
}

// src/Service/LeadDistributionService.js (280 linhas)
// ✅ Orquestração, chamadas ao Engine

class LeadDistributionService {
  async distributeLeadToAgent(leadData, clientId) {
    // 1. Buscar dados
    const rules = await this.fetchActiveRules();

    // 2. Chamar Engine para lógica
    const rule = LeadDistributionEngine.findMatchingRule(rules, leadData);

    // 3. Buscar mais dados
    const agents = await this.fetchTeamAgents(rule.target_team_id);
    const agentData = await this.collectAgentData(agents, method);

    // 4. Chamar Engine para seleção
    const selectedAgent = LeadDistributionEngine.selectAgent(
      agents,
      method,
      agentData
    );

    // 5. Persistir
    await this.assignAgentToLead(clientId, selectedAgent.id, rule);
  }
}
```

**Benefícios:**
- ✅ Engine testável isoladamente
- ✅ Service focado em orquestração
- ✅ Reutilizável em outros módulos
- ✅ Fácil adicionar novos algoritmos

---

## 🧪 Testabilidade

### ❌ ANTES (Service monolítico):
```javascript
// Testar Round Robin requer:
// - Mock do banco (Sequelize)
// - Mock do Redis
// - Criar dados de teste complexos
// - Setup pesado

test('Round Robin distribui igualmente', async () => {
  // ❌ Setup complexo
  const mockDB = setupMockDatabase();
  const mockRedis = setupMockRedis();

  const service = new LeadDistributionService();
  await service.distributeLeadToAgent(...);

  // ❌ Difícil validar APENAS o algoritmo
});
```

### ✅ DEPOIS (Engine isolado):
```javascript
// Testar Round Robin é simples:
// - Sem banco
// - Sem Redis
// - Dados puros

test('Round Robin seleciona agente com menos leads', () => {
  // ✅ Setup simples
  const agents = [
    { id: 1, name: 'João' },
    { id: 2, name: 'Maria' }
  ];

  const leadCounts = [
    { agent_id: 1, count: 5 },
    { agent_id: 2, count: 3 }
  ];

  // ✅ Testa APENAS o algoritmo
  const selected = LeadDistributionEngine.selectRoundRobin(agents, leadCounts);

  expect(selected.id).toBe(2); // Maria tem menos leads
});
```

---

## 📈 Reutilização

### ✅ Agora o Engine pode ser usado em:

```javascript
// 1. Distribuição de Leads (atual)
import LeadDistributionEngine from '../Engine/LeadDistributionEngine.js';
const agent = LeadDistributionEngine.selectAgent(agents, 'round_robin', data);

// 2. Distribuição de Tasks (futuro)
import LeadDistributionEngine from '../Engine/LeadDistributionEngine.js';
const agent = LeadDistributionEngine.selectAgent(agents, 'least_busy', taskData);

// 3. Balanceamento de Carga (futuro)
import LeadDistributionEngine from '../Engine/LeadDistributionEngine.js';
const server = LeadDistributionEngine.selectAgent(servers, 'round_robin', requests);

// 4. CLI/Scripts (ferramentas)
import LeadDistributionEngine from '../Engine/LeadDistributionEngine.js';
const stats = LeadDistributionEngine.calculateDistributionStats(agents, counts);
console.log('Balance score:', stats.balance_score);
```

---

## 🔄 Como Migrar

### Passo 1: Substituir import
```javascript
// ❌ Antes
import LeadDistributionService from './Service/LeadDistributionService.js';

// ✅ Depois
import LeadDistributionService from './Service/LeadDistributionService.REFACTORED.js';
```

### Passo 2: Testar
```bash
npm test -- src/__tests__/LeadDistribution.test.js
```

### Passo 3: Renomear arquivo
```bash
mv src/Service/LeadDistributionService.js src/Service/LeadDistributionService.OLD.js
mv src/Service/LeadDistributionService.REFACTORED.js src/Service/LeadDistributionService.js
```

### Passo 4: Deletar antigo
```bash
rm src/Service/LeadDistributionService.OLD.js
```

---

## 📦 Arquivos Criados

```
src/Engine/
└── LeadDistributionEngine.js        ✅ 280 linhas (lógica pura)

src/Service/
├── LeadDistributionService.js       ⚠️  Antigo (monolítico)
└── LeadDistributionService.REFACTORED.js  ✅ Novo (orquestrador)

docs/
└── REFACTORING-LEAD-DISTRIBUTION.md ✅ Este arquivo
```

---

## ✅ Checklist de Migração

- [x] Engine criado
- [x] Service refatorado
- [x] Documentação criada
- [ ] Testes do Engine criados
- [ ] Testes do Service atualizados
- [ ] Migração testada em DEV
- [ ] Aprovação do tech lead
- [ ] Deploy em staging
- [ ] Validação em produção
- [ ] Deletar arquivo antigo

---

## 🎓 Princípios Aplicados

### 1. **Single Responsibility Principle (SRP)**
- Engine: Apenas algoritmos
- Service: Apenas orquestração

### 2. **Dependency Inversion Principle (DIP)**
- Service depende de Engine (abstração)
- Não o contrário

### 3. **Pure Functions**
- Engine tem funções puras
- Entrada X sempre retorna Y
- Sem side effects

### 4. **Testability**
- Engine testável sem mocks
- Service testável com mocks controlados

### 5. **Reusability**
- Engine reutilizável em múltiplos contextos
- Não acoplado ao domínio de Leads

---

## 💡 Lições Aprendidas

1. **Service != Engine**
   - Service **orquestra**
   - Engine **executa lógica**

2. **Lógica de negócio ≠ Acesso a dados**
   - Separar sempre

3. **Testabilidade indica boa arquitetura**
   - Se precisa de 50 mocks, algo tá errado

4. **Reutilização é um indicador**
   - Se outro módulo não pode usar, tá muito acoplado

---

## 🚀 Próximos Passos

1. **Criar testes do Engine** (prioritário)
2. Refatorar outros Services com lógica similar
3. Criar Repositories para separar acesso ao banco
4. Documentar padrão Engine/Service/Repository

---

**Arquitetura correta = Código sustentável** 🏗️
