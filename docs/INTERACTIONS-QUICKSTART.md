# Sistema de Interações - Guia Rápido

## Setup Inicial

### 1. Rodar Migration

```bash
npx sequelize-cli db:migrate
```

Isso criará a tabela `interactions` no banco de dados.

### 2. Verificar Servidor

O servidor deve estar rodando com as seguintes mensagens:

```
✅ [InteractionEngine] Bull processors registered
✅ [interactions] Bull Queue initialized
✅ [interactions] MySQL worker started (interval: 5000ms)
✅ [interactions] DLQ initialized: interactions:dlq
🚀 Sistema CAP V2 - Backend rodando na porta 3000
```

---

## Casos de Uso Comuns

### 1. Registrar uma Ligação

```bash
POST /api/v1/interactions
Content-Type: application/json
Authorization: Bearer <seu-token>

{
  "client_id": 1,
  "type": "call",
  "direction": "outbound",
  "subject": "Follow-up de proposta",
  "description": "Cliente solicitou mais informações sobre preços",
  "outcome": "success",
  "duration": 600,
  "completed_at": "2026-02-04T14:30:00Z",
  "next_followup_at": "2026-02-11T10:00:00Z"
}
```

### 2. Enviar Email

```bash
POST /api/v1/interactions

{
  "client_id": 1,
  "type": "email",
  "direction": "outbound",
  "subject": "Proposta comercial enviada",
  "description": "Enviado PDF com proposta detalhada",
  "outcome": "success",
  "metadata": {
    "email_subject": "Proposta Plano Premium",
    "attachments": ["proposta_v2.pdf"]
  }
}
```

### 3. Agendar Reunião

```bash
POST /api/v1/interactions

{
  "client_id": 1,
  "type": "meeting",
  "direction": "outbound",
  "subject": "Reunião de apresentação",
  "description": "Demonstração do produto",
  "scheduled_at": "2026-02-15T14:00:00Z",
  "next_followup_at": "2026-02-15T14:00:00Z",
  "metadata": {
    "location": "Zoom",
    "meeting_link": "https://zoom.us/j/123456789"
  }
}
```

### 4. Mudar Status do Cliente

```bash
POST /api/v1/interactions/change-status

{
  "client_id": 1,
  "new_status": "qualified",
  "notes": "Cliente tem orçamento aprovado e interesse confirmado"
}
```

**Isso automaticamente cria uma interação de tipo `status_change`**

### 5. Ver Histórico do Cliente

```bash
GET /api/v1/interactions/client/1/journey
```

Retorna toda a jornada do cliente em ordem cronológica.

### 6. Listar Follow-ups Pendentes

```bash
GET /api/v1/interactions/followups
```

Retorna todas as interações com `next_followup_at` vencido ou próximo.

---

## Filtros Úteis

### Por Cliente
```
GET /api/v1/interactions?client_id=1
```

### Por Tipo
```
GET /api/v1/interactions?type=call
GET /api/v1/interactions?type=email
GET /api/v1/interactions?type=meeting
```

### Por Período
```
GET /api/v1/interactions?start_date=2026-02-01&end_date=2026-02-28
```

### Apenas Privadas
```
GET /api/v1/interactions?is_private=true
```

### Combinando Filtros
```
GET /api/v1/interactions?client_id=1&type=call&outcome=success
```

---

## Tipos de Interação

| Tipo | Uso |
|------|-----|
| `call` | Ligações telefônicas |
| `email` | Emails enviados/recebidos |
| `whatsapp` | Mensagens WhatsApp |
| `meeting` | Reuniões/videoconferências |
| `note` | Notas/observações internas |
| `status_change` | Mudanças de status (automático) |
| `system` | Eventos do sistema (automático) |

---

## Resultados Possíveis (outcome)

- `success` - Sucesso
- `no_answer` - Sem resposta
- `scheduled` - Agendado
- `failed` - Falhou
- `pending` - Pendente

---

## Direções (direction)

- `inbound` - Entrada (cliente ligou/escreveu)
- `outbound` - Saída (você ligou/escreveu)
- `internal` - Interno (notas da equipe)

---

## Controle de Privacidade

### Interação Pública (padrão)
```json
{
  "is_private": false
}
```
- Agentes: Veem se for sua ou pública
- Gerentes: Veem
- Admins: Veem

### Interação Privada
```json
{
  "is_private": true
}
```
- Apenas o criador e admins podem ver

---

## Fluxo de Status

```
lead
  ↓
contacted (primeiro contato)
  ↓
qualified (qualificado)
  ↓
proposal (proposta enviada)
  ↓
negotiation (negociação)
  ↓
won (ganho) → active (ativo) → at_risk (em risco) → churned (perdido)
  ↓
lost (perdido)
```

**⚠️ Transições inválidas retornam erro 400**

---

## Metadata (JSON Personalizado)

Você pode adicionar campos customizados:

```json
{
  "metadata": {
    "recording_url": "https://...",
    "tags": ["urgente", "upgrade"],
    "sentiment": "positive",
    "next_steps": ["enviar proposta", "agendar demo"],
    "custom_field": "qualquer valor"
  }
}
```

---

## Paginação

Padrão: 20 itens por página

```
GET /api/v1/interactions?page=1&limit=50
```

Resposta inclui:
```json
{
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 150,
    "totalPages": 3
  }
}
```

---

## Erros Comuns

### 400 - Bad Request
- Dados inválidos
- Transição de status não permitida
- Campos obrigatórios faltando

### 401 - Unauthorized
- Token JWT inválido ou expirado
- Faça login novamente

### 403 - Forbidden
- Tentando acessar interação privada de outro usuário
- Tentando editar interação que não criou

### 404 - Not Found
- Cliente não existe
- Interação não existe
- ID inválido

---

## Integração com Frontend

### React/Vue/Angular

```javascript
// Serviço de API
const API_BASE = 'http://localhost:3000/api/v1';

const getAuthHeaders = () => ({
  'Authorization': `Bearer ${localStorage.getItem('token')}`,
  'Content-Type': 'application/json'
});

// Criar interação
export const createInteraction = async (data) => {
  const response = await fetch(`${API_BASE}/interactions`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data)
  });
  return response.json();
};

// Listar interações
export const getInteractions = async (filters = {}) => {
  const params = new URLSearchParams(filters);
  const response = await fetch(`${API_BASE}/interactions?${params}`, {
    headers: getAuthHeaders()
  });
  return response.json();
};

// Jornada do cliente
export const getClientJourney = async (clientId) => {
  const response = await fetch(`${API_BASE}/interactions/client/${clientId}/journey`, {
    headers: getAuthHeaders()
  });
  return response.json();
};

// Mudar status
export const changeClientStatus = async (clientId, newStatus, notes) => {
  const response = await fetch(`${API_BASE}/interactions/change-status`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ client_id: clientId, new_status: newStatus, notes })
  });
  return response.json();
};
```

---

## Menu do Frontend

Adicione ao menu:

```json
{
  "label": "Interações",
  "icon": "MessageCircle",
  "items": [
    {
      "label": "Nova Interação",
      "path": "/interactions/new",
      "roles": ["agent", "manager", "admin"]
    },
    {
      "label": "Minhas Interações",
      "path": "/interactions/my",
      "roles": ["agent", "manager", "admin"]
    },
    {
      "label": "Follow-ups",
      "path": "/interactions/followups",
      "roles": ["agent", "manager", "admin"],
      "badge": "pendingCount"
    },
    {
      "label": "Todas Interações",
      "path": "/interactions/all",
      "roles": ["manager", "admin"]
    }
  ]
}
```

---

## Testando com Postman/Insomnia

1. Importe a collection (se disponível)
2. Configure variável de ambiente:
   - `BASE_URL`: `http://localhost:3000/api/v1`
   - `TOKEN`: Seu token JWT

3. Teste endpoints na ordem:
   - Login → Criar Interação → Listar → Ver Jornada

---

## Monitoramento

### Health Check
```bash
GET /api/v1/interactions/health
```

Retorna status do Redis, MySQL e filas de jobs.

### Logs

O sistema loga automaticamente:
- Criação de interações
- Mudanças de status
- Follow-ups agendados
- Erros de processamento

Busque por:
```
[InteractionEngine]
[interactions]
```

---

## Próximos Passos

1. ✅ Sistema básico de interações
2. 🔄 Notificações por email/push
3. 🔄 Integração com calendário
4. 🔄 Dashboard de métricas
5. 🔄 Relatórios de atividade
6. 🔄 Exportação de dados

---

## Suporte

- **Documentação completa**: `docs/INTERACTIONS-API.md`
- **Arquitetura**: `docs/ESTRUTURA-RECOMENDADA.md`
- **Menu**: `docs/MENU-INTEGRATION.md`

---

## Exemplos Práticos Completos

### Exemplo 1: Fluxo Completo de Vendas

```javascript
// 1. Lead entra no sistema
const client = await createClient({ name: "João Silva", ... });

// 2. Primeiro contato
await createInteraction({
  client_id: client.id,
  type: "call",
  subject: "Primeiro contato",
  outcome: "success",
  next_followup_at: "2026-02-05T10:00:00Z"
});

// 3. Qualificar lead
await changeClientStatus(client.id, "contacted", "Cliente respondeu positivamente");
await changeClientStatus(client.id, "qualified", "Tem orçamento e interesse");

// 4. Enviar proposta
await createInteraction({
  client_id: client.id,
  type: "email",
  subject: "Proposta enviada",
  description: "Enviada proposta comercial",
  outcome: "success"
});

await changeClientStatus(client.id, "proposal", "Proposta enviada");

// 5. Reunião de negociação
await createInteraction({
  client_id: client.id,
  type: "meeting",
  subject: "Reunião de negociação",
  scheduled_at: "2026-02-10T14:00:00Z",
  outcome: "success"
});

await changeClientStatus(client.id, "negotiation", "Em negociação de valores");

// 6. Fechamento
await changeClientStatus(client.id, "won", "Cliente assinou contrato!");
```

### Exemplo 2: Follow-up Automático

```javascript
// Criar interação com follow-up
await createInteraction({
  client_id: 1,
  type: "call",
  subject: "Ligação de prospecção",
  outcome: "no_answer",
  next_followup_at: "2026-02-05T15:00:00Z" // Sistema agenda automaticamente
});

// Sistema automaticamente:
// - Adiciona job na fila
// - Agenda lembrete para o agente
// - Notifica no horário correto
```

---

**Pronto para usar! 🚀**

Para mais detalhes, consulte a documentação completa em `INTERACTIONS-API.md`.
