# Sistema de Interações - API Documentation

## Visão Geral

O Sistema de Interações permite registrar e acompanhar todas as interações com clientes (chamadas, emails, WhatsApp, reuniões, notas) com controle de privacidade, follow-ups automáticos e histórico completo da jornada do cliente.

## Arquitetura

### Stack Tecnológica
- **Engine Pattern**: `InteractionEngine` estende `BaseEngine` para processamento assíncrono
- **Dual-Queue System**: Bull (Redis) + MySQL fallback para resiliência
- **Repository Pattern**: Acesso a dados com controle de privacidade
- **Service Pattern**: Lógica de negócio e validações
- **Sequelize ORM**: Modelagem e persistência

### Componentes

```
src/
├── Engine/
│   └── InteractionEngine.js       # Processamento assíncrono de jobs
├── Model/
│   └── InteractionModel.js        # Modelo Sequelize
├── Repositories/
│   └── InteractionRepository.js   # Acesso a dados com privacidade
├── Service/
│   └── InteractionService.js      # Lógica de negócio
├── Controller/
│   └── InteractionController.js   # Endpoints REST
└── Router/
    └── interaction.routes.js      # Definição de rotas
```

---

## Modelo de Dados

### Tabela: `interactions`

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `id` | INTEGER | ID único (PK, auto-increment) |
| `client_id` | INTEGER | FK para `clients` (obrigatório) |
| `user_id` | INTEGER | FK para `users` - quem criou (obrigatório) |
| `type` | ENUM | Tipo: `call`, `email`, `whatsapp`, `meeting`, `note`, `status_change`, `system` |
| `direction` | ENUM | Direção: `inbound`, `outbound`, `internal` |
| `subject` | STRING(255) | Assunto/título (obrigatório) |
| `description` | TEXT | Descrição detalhada |
| `outcome` | STRING(100) | Resultado: `success`, `no_answer`, `scheduled`, `failed`, `pending` |
| `duration` | INTEGER | Duração em segundos (para chamadas/reuniões) |
| `scheduled_at` | DATETIME | Data/hora agendada |
| `completed_at` | DATETIME | Data/hora de conclusão |
| `next_followup_at` | DATETIME | Próximo follow-up |
| `old_status` | STRING(50) | Status anterior (mudanças de status) |
| `new_status` | STRING(50) | Novo status (mudanças de status) |
| `metadata` | JSON | Dados adicionais personalizados |
| `is_private` | BOOLEAN | Se é privada (padrão: false) |
| `created_at` | DATETIME | Data de criação |
| `updated_at` | DATETIME | Data de atualização |
| `deleted_at` | DATETIME | Data de exclusão lógica (paranoid) |

### Relacionamentos

```javascript
Interaction.belongsTo(Client, { foreignKey: 'client_id', as: 'client' });
Interaction.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

Client.hasMany(Interaction, { foreignKey: 'client_id', as: 'interactions' });
User.hasMany(Interaction, { foreignKey: 'user_id', as: 'interactions' });
```

---

## API Endpoints

### Base URL
```
http://localhost:3000/api/v1
```

### Autenticação
Todas as rotas requerem autenticação via JWT no header:
```
Authorization: Bearer <token>
```

---

### 1. Criar Interação

**Endpoint:** `POST /interactions`

**Descrição:** Cria uma nova interação com um cliente.

**Request Body:**
```json
{
  "client_id": 123,
  "type": "call",
  "direction": "outbound",
  "subject": "Ligação de follow-up",
  "description": "Cliente interessado em upgrade do plano",
  "outcome": "success",
  "duration": 600,
  "scheduled_at": null,
  "completed_at": "2026-02-04T14:30:00Z",
  "next_followup_at": "2026-02-11T10:00:00Z",
  "is_private": false,
  "metadata": {
    "recording_url": "https://...",
    "tags": ["upgrade", "urgent"]
  }
}
```

**Validações:**
- `client_id`: obrigatório, numérico
- `type`: obrigatório, enum válido
- `subject`: obrigatório, mínimo 3 caracteres
- `is_private`: booleano (padrão: false)

**Response:** `201 Created`
```json
{
  "success": true,
  "message": "Interação criada com sucesso",
  "data": {
    "id": 456,
    "client_id": 123,
    "user_id": 10,
    "type": "call",
    "subject": "Ligação de follow-up",
    "created_at": "2026-02-04T14:30:00Z"
  }
}
```

**Erros:**
- `400`: Cliente não encontrado
- `401`: Não autenticado
- `500`: Erro interno

---

### 2. Listar Interações

**Endpoint:** `GET /interactions`

**Descrição:** Lista interações com filtros e paginação. Aplica controle de privacidade automaticamente.

**Query Parameters:**
- `client_id` (number): Filtrar por cliente
- `type` (string): Filtrar por tipo (`call`, `email`, etc)
- `outcome` (string): Filtrar por resultado
- `is_private` (boolean): Filtrar por privacidade
- `start_date` (ISO date): Data inicial
- `end_date` (ISO date): Data final
- `page` (number): Página (padrão: 1)
- `limit` (number): Itens por página (padrão: 20, max: 100)

**Exemplo:**
```
GET /interactions?client_id=123&type=call&page=1&limit=10
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "interactions": [
      {
        "id": 456,
        "client_id": 123,
        "user_id": 10,
        "type": "call",
        "subject": "Ligação de follow-up",
        "outcome": "success",
        "duration": 600,
        "is_private": false,
        "created_at": "2026-02-04T14:30:00Z",
        "client": {
          "id": 123,
          "name": "João Silva",
          "status": "contacted"
        },
        "user": {
          "id": 10,
          "name": "Maria Santos",
          "email": "maria@example.com"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 45,
      "totalPages": 5
    }
  }
}
```

**Controle de Privacidade:**
- **Agent**: Vê apenas suas interações + interações públicas
- **Manager**: Vê interações públicas de toda a equipe
- **Admin**: Vê todas as interações (incluindo privadas)

---

### 3. Obter Interação por ID

**Endpoint:** `GET /interactions/:id`

**Descrição:** Obtém detalhes de uma interação específica.

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "id": 456,
    "client_id": 123,
    "user_id": 10,
    "type": "call",
    "direction": "outbound",
    "subject": "Ligação de follow-up",
    "description": "Cliente interessado em upgrade do plano",
    "outcome": "success",
    "duration": 600,
    "next_followup_at": "2026-02-11T10:00:00Z",
    "metadata": {
      "recording_url": "https://...",
      "tags": ["upgrade", "urgent"]
    },
    "created_at": "2026-02-04T14:30:00Z"
  }
}
```

**Erros:**
- `404`: Interação não encontrada
- `403`: Sem permissão para visualizar

---

### 4. Atualizar Interação

**Endpoint:** `PUT /interactions/:id`

**Descrição:** Atualiza uma interação existente. Apenas o criador pode atualizar.

**Request Body:**
```json
{
  "subject": "Ligação de follow-up - Atualizado",
  "description": "Cliente confirmou interesse no upgrade",
  "outcome": "success",
  "completed_at": "2026-02-04T15:00:00Z",
  "metadata": {
    "tags": ["upgrade", "urgent", "confirmed"]
  }
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Interação atualizada com sucesso",
  "data": {
    "id": 456,
    "subject": "Ligação de follow-up - Atualizado",
    "updated_at": "2026-02-04T15:10:00Z"
  }
}
```

**Erros:**
- `404`: Interação não encontrada
- `403`: Sem permissão (não é o criador)

---

### 5. Deletar Interação

**Endpoint:** `DELETE /interactions/:id`

**Descrição:** Exclui (soft delete) uma interação. Apenas o criador pode deletar.

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Interação deletada com sucesso"
}
```

**Erros:**
- `404`: Interação não encontrada
- `403`: Sem permissão

---

### 6. Mudar Status do Cliente

**Endpoint:** `POST /interactions/change-status`

**Descrição:** Muda o status do cliente e cria automaticamente uma interação de `status_change`.

**Request Body:**
```json
{
  "client_id": 123,
  "new_status": "qualified",
  "notes": "Cliente demonstrou forte interesse e orçamento aprovado"
}
```

**Validações de Transição:**
```javascript
const validTransitions = {
  lead: ['contacted', 'qualified', 'discarded'],
  contacted: ['qualified', 'discarded'],
  qualified: ['proposal', 'discarded'],
  proposal: ['negotiation', 'discarded'],
  negotiation: ['won', 'lost'],
  won: ['active'],
  active: ['at_risk', 'churned'],
  at_risk: ['active', 'churned']
};
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Status alterado com sucesso",
  "data": {
    "client": {
      "id": 123,
      "name": "João Silva",
      "status": "qualified"
    },
    "interaction": {
      "id": 789,
      "type": "status_change",
      "old_status": "contacted",
      "new_status": "qualified"
    }
  }
}
```

**Erros:**
- `400`: Transição de status inválida
- `404`: Cliente não encontrado

---

### 7. Listar Follow-ups Pendentes

**Endpoint:** `GET /interactions/followups`

**Descrição:** Lista interações com follow-ups pendentes (não completadas e data de follow-up <= hoje).

**Query Parameters:**
- `page` (number)
- `limit` (number)

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "followups": [
      {
        "id": 456,
        "client_id": 123,
        "type": "call",
        "subject": "Retornar ligação",
        "next_followup_at": "2026-02-04T10:00:00Z",
        "client": {
          "id": 123,
          "name": "João Silva",
          "status": "contacted"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 12,
      "totalPages": 1
    }
  }
}
```

---

### 8. Obter Jornada do Cliente

**Endpoint:** `GET /interactions/client/:clientId/journey`

**Descrição:** Retorna o histórico completo de interações de um cliente em ordem cronológica.

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "client": {
      "id": 123,
      "name": "João Silva",
      "status": "qualified",
      "created_at": "2026-01-15T10:00:00Z"
    },
    "journey": [
      {
        "id": 1,
        "type": "system",
        "subject": "Lead criado",
        "created_at": "2026-01-15T10:00:00Z"
      },
      {
        "id": 2,
        "type": "status_change",
        "subject": "Status alterado",
        "old_status": "lead",
        "new_status": "contacted",
        "created_at": "2026-01-16T09:30:00Z",
        "user": {
          "id": 10,
          "name": "Maria Santos"
        }
      },
      {
        "id": 3,
        "type": "call",
        "subject": "Primeira ligação",
        "outcome": "success",
        "duration": 450,
        "created_at": "2026-01-16T09:35:00Z"
      }
    ],
    "stats": {
      "total_interactions": 3,
      "calls": 1,
      "emails": 0,
      "meetings": 0,
      "total_duration": 450
    }
  }
}
```

---

## InteractionEngine - Processamento Assíncrono

### Job Types

#### 1. `create-interaction`
Processa criação de interação assíncrona com notificações.

**Payload:**
```javascript
{
  jobType: 'create-interaction',
  interactionData: { ... },
  notifyManager: true
}
```

**Processamento:**
- Busca contexto do cliente
- Envia notificações se necessário
- Agenda follow-up automático

#### 2. `notify-status-change`
Notifica gerentes sobre mudanças importantes de status.

**Payload:**
```javascript
{
  jobType: 'notify-status-change',
  clientId: 123,
  oldStatus: 'contacted',
  newStatus: 'qualified',
  userId: 10
}
```

**Status Importantes:** `qualified`, `proposal`, `won`, `lost`

#### 3. `schedule-followup`
Agenda lembretes de follow-up.

**Payload:**
```javascript
{
  jobType: 'schedule-followup',
  clientId: 123,
  followupDate: '2026-02-11T10:00:00Z',
  description: 'Follow-up agendado'
}
```

#### 4. `send-reminder`
Envia lembretes de tarefas pendentes.

**Payload:**
```javascript
{
  jobType: 'send-reminder',
  clientId: 123,
  description: 'Lembrete de follow-up'
}
```

### Uso Programático

```javascript
import interactionEngine from './src/Engine/InteractionEngine.js';

// Criar interação assíncrona
await interactionEngine.createInteraction(
  {
    client_id: 123,
    user_id: 10,
    type: 'call',
    subject: 'Follow-up',
    // ...
  },
  {
    notifyManager: true,
    priority: 3
  }
);

// Adicionar job customizado
await interactionEngine.addJob(
  'custom-job-type',
  { /* payload */ },
  { priority: 2, delay: 5000 }
);

// Health check
const health = await interactionEngine.getHealth();
console.log(health);
```

---

## Controle de Privacidade

### Regras de Acesso

```javascript
// Agent (role: agent)
- Vê suas próprias interações (user_id = agent.id)
- Vê interações públicas (is_private = false)

// Manager (role: manager)
- Vê interações públicas de sua equipe
- Não vê interações privadas de outros

// Admin (role: admin)
- Vê TODAS as interações (incluindo privadas)
```

### Implementação no Repository

```javascript
// src/Repositories/InteractionRepository.js
async findAll({ userId, userRole, filters, pagination }) {
  const where = { ...filters };

  // Aplicar filtro de privacidade
  if (userRole === 'agent') {
    where[Op.or] = [
      { user_id: userId },           // Minhas interações
      { is_private: false }          // Públicas
    ];
  } else if (userRole === 'manager') {
    where[Op.or] = [{ is_private: false }]; // Apenas públicas
  }
  // Admin não tem restrição

  return await Interaction.findAndCountAll({ where, ...pagination });
}
```

---

## Validações de Transição de Status

### Fluxo Válido

```
lead → contacted → qualified → proposal → negotiation → won → active
  ↓        ↓           ↓           ↓                      ↓
discarded discarded  discarded  discarded              at_risk → churned
                                    ↓
                                  lost
```

### Implementação

```javascript
// src/Service/InteractionService.js
const validTransitions = {
  lead: ['contacted', 'qualified', 'discarded'],
  contacted: ['qualified', 'discarded'],
  qualified: ['proposal', 'discarded'],
  proposal: ['negotiation', 'discarded'],
  negotiation: ['won', 'lost'],
  won: ['active'],
  active: ['at_risk', 'churned'],
  at_risk: ['active', 'churned'],
  // Estados finais
  lost: [],
  churned: [],
  discarded: []
};

async changeClientStatus(clientId, newStatus, userId, notes) {
  const client = await Client.findByPk(clientId);

  const allowedTransitions = validTransitions[client.status] || [];
  if (!allowedTransitions.includes(newStatus)) {
    throw new BadRequestError(
      `Transição de '${client.status}' para '${newStatus}' não é permitida`
    );
  }

  // Atualizar status e criar interação
  // ...
}
```

---

## Exemplos de Uso

### 1. Registrar Ligação com Follow-up

```bash
curl -X POST http://localhost:3000/api/v1/interactions \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": 123,
    "type": "call",
    "direction": "outbound",
    "subject": "Apresentação de produto",
    "description": "Cliente demonstrou interesse no plano premium",
    "outcome": "success",
    "duration": 900,
    "completed_at": "2026-02-04T14:30:00Z",
    "next_followup_at": "2026-02-11T10:00:00Z",
    "is_private": false
  }'
```

### 2. Listar Follow-ups do Dia

```bash
curl -X GET "http://localhost:3000/api/v1/interactions/followups?limit=50" \
  -H "Authorization: Bearer <token>"
```

### 3. Qualificar Lead

```bash
curl -X POST http://localhost:3000/api/v1/interactions/change-status \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": 123,
    "new_status": "qualified",
    "notes": "Lead validado, tem orçamento e interesse confirmado"
  }'
```

### 4. Ver Jornada Completa do Cliente

```bash
curl -X GET http://localhost:3000/api/v1/interactions/client/123/journey \
  -H "Authorization: Bearer <token>"
```

---

## Integração com Frontend

### Exemplo: Componente de Timeline

```javascript
// Buscar jornada do cliente
const response = await fetch(
  `http://localhost:3000/api/v1/interactions/client/${clientId}/journey`,
  {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  }
);

const { data } = await response.json();

// Renderizar timeline
data.journey.forEach(interaction => {
  renderTimelineItem({
    type: interaction.type,
    icon: getIconForType(interaction.type),
    title: interaction.subject,
    description: interaction.description,
    user: interaction.user?.name,
    date: interaction.created_at
  });
});
```

### Exemplo: Widget de Follow-ups Pendentes

```javascript
// Buscar follow-ups
const response = await fetch(
  'http://localhost:3000/api/v1/interactions/followups?limit=10',
  {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  }
);

const { data } = await response.json();

// Renderizar lista
data.followups.forEach(followup => {
  renderFollowupCard({
    client: followup.client.name,
    subject: followup.subject,
    dueDate: followup.next_followup_at,
    isOverdue: new Date(followup.next_followup_at) < new Date()
  });
});
```

---

## Troubleshooting

### Erro: "Interação não encontrada"
**Causa:** ID inválido ou sem permissão de acesso
**Solução:** Verificar se o ID existe e se o usuário tem permissão

### Erro: "Transição de status não permitida"
**Causa:** Tentativa de transição inválida no fluxo
**Solução:** Verificar diagrama de transições válidas

### Erro: "Cliente não encontrado"
**Causa:** client_id inválido
**Solução:** Verificar se o cliente existe antes de criar interação

### Redis indisponível
**Comportamento:** Sistema usa MySQL como fallback automaticamente
**Log:** `[interactions] Redis unavailable. Using MySQL fallback.`
**Ação:** Sistema continua funcionando normalmente

---

## Performance e Otimizações

### Índices de Banco

```sql
CREATE INDEX idx_interactions_client_id ON interactions(client_id);
CREATE INDEX idx_interactions_user_id ON interactions(user_id);
CREATE INDEX idx_interactions_type ON interactions(type);
CREATE INDEX idx_interactions_created_at ON interactions(created_at);
CREATE INDEX idx_interactions_next_followup ON interactions(next_followup_at);
CREATE INDEX idx_interactions_is_private ON interactions(is_private);
```

### Cache (Redis disponível)

Jobs são processados via Bull Queue com:
- Concorrência: 3-5 workers por job type
- Retry: 3 tentativas com backoff exponencial
- Timeout: 20 segundos por job
- Prioridade: 1-5 (5 = mais urgente)

### Paginação

- Padrão: 20 itens por página
- Máximo: 100 itens por página
- Uso: `?page=1&limit=50`

---

## Segurança

### Autenticação
- JWT obrigatório em todas as rotas
- Token no header: `Authorization: Bearer <token>`

### Autorização
- Validação de permissões por role (agent/manager/admin)
- Verificação de ownership para update/delete
- Filtros automáticos de privacidade

### Validação de Input
- Sanitização de todos os inputs
- Validação de tipos e formatos
- Proteção contra SQL injection (Sequelize ORM)

### Soft Delete
- Exclusões são lógicas (paranoid mode)
- Dados nunca são removidos fisicamente
- Possibilidade de auditoria completa

---

## Logs e Monitoramento

### Logs do Engine

```
[InteractionEngine] Creating interaction for client 123
[interactions] Job 456 added to Bull (create-interaction)
[InteractionEngine] Interaction created successfully for client 123
[interactions] MySQL job 789 completed
```

### Health Check

```javascript
GET /api/v1/interactions/health

{
  "queue": "interactions",
  "redis": {
    "available": true,
    "stats": {
      "waiting": 5,
      "active": 2,
      "completed": 1234,
      "failed": 12,
      "delayed": 0
    }
  },
  "mysql": {
    "available": true,
    "stats": [
      { "status": "pending", "count": 3 },
      { "status": "completed", "count": 567 },
      { "status": "failed", "count": 2 }
    ]
  }
}
```

---

## Conclusão

O Sistema de Interações fornece uma solução completa e robusta para gerenciamento de interações com clientes, com:

✅ Controle de privacidade granular
✅ Processamento assíncrono resiliente
✅ Validações de fluxo de negócio
✅ Follow-ups automatizados
✅ Histórico completo da jornada do cliente
✅ Fallback automático MySQL quando Redis falha
✅ API REST completa e documentada

Para mais informações, consulte:
- `README.md` - Visão geral do projeto
- `ESTRUTURA-RECOMENDADA.md` - Arquitetura geral
- `MENU-INTEGRATION.md` - Integração com menu do frontend
