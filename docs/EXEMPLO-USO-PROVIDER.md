# Exemplo de Uso - Provider Self-Service

Fluxo completo de uso do sistema de integração dinâmica.

## 1. Cliente cadastra nova integração

```bash
POST /api/self-service/providers
Content-Type: application/json
Authorization: Bearer {token}

{
  "name": "API Imobiliária XYZ - Leads",
  "endpoint": "https://api.imobiliaria-xyz.com/v1/leads",
  "method": "POST",
  "auth_type": "bearer",
  "auth_config": {
    "token": "abc123def456ghi789"
  },
  "rate_limit": 120,
  "timeout_ms": 8000,
  "payload_template": {
    "lead": {
      "nome": "{{lead.name}}",
      "email": "{{lead.email}}",
      "telefone": "{{lead.phone}}",
      "documento": "{{lead.cpf}}"
    },
    "origem": "Sistema CAP",
    "timestamp": "{{event.created_at}}"
  },
  "rules": {
    "transform": {
      "lead.telefone": ["digits_only"],
      "lead.documento": ["digits_only"],
      "lead.nome": ["trim"]
    },
    "defaults": {
      "origem": "Sistema CAP"
    },
    "required": ["lead.email", "lead.telefone"]
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Integration created successfully",
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "API Imobiliária XYZ - Leads",
    "active": false
  }
}
```

---

## 2. Cliente testa a integração

```bash
POST /api/self-service/providers/550e8400-e29b-41d4-a716-446655440000/test
Content-Type: application/json
Authorization: Bearer {token}

{
  "test_payload": {
    "lead": {
      "nome": "João Teste",
      "email": "joao.teste@example.com",
      "telefone": "11987654321",
      "documento": "12345678900"
    },
    "origem": "Sistema CAP",
    "timestamp": "2026-02-04T15:00:00Z"
  }
}
```

**Response (sucesso):**
```json
{
  "success": true,
  "message": "Connection successful",
  "data": {
    "status": 201,
    "response": {
      "id": "lead-9876",
      "message": "Lead criado com sucesso"
    }
  }
}
```

> ✅ Integração agora está `active: true`

---

## 3. Sistema captura lead real

Quando um lead é capturado no sistema:

```javascript
// src/Service/CaptureService.js
const Lead = require('../Model/Lead');
const EventOutbox = require('../Model/EventOutbox');

async function captureLead(data) {
  const lead = await Lead.create({
    name: "Maria Silva",
    email: "maria@example.com",
    phone: "(11) 98765-4321",
    cpf: "123.456.789-00",
    brand_id: "brand-uuid"
  });

  // Publica evento
  await EventOutbox.create({
    type: 'lead.captured',
    payload: {
      lead_id: lead.id,
      brand_id: lead.brand_id,
      lead: {
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        cpf: lead.cpf
      }
    }
  });

  return lead;
}
```

---

## 4. Worker processa evento

```javascript
// Worker que roda a cada 1 minuto
const ProviderDispatchEngine = require('./Engine/ProviderDispatchEngine');

setInterval(async () => {
  const processed = await ProviderDispatchEngine.processOutboxQueue();
  console.log(`Processed ${processed} events`);
}, 60000);
```

**Fluxo interno:**
1. Worker busca eventos `pending` da outbox
2. Para cada evento:
   - Busca providers ativos da marca
   - Para cada provider:
     - Busca fórmula ativa
     - Constrói payload via FormulaEngine
     - Envia via HttpExecutor
     - Salva log

---

## 5. Request enviado ao provider externo

O sistema envia automaticamente:

```bash
POST https://api.imobiliaria-xyz.com/v1/leads
Content-Type: application/json
Authorization: Bearer abc123def456ghi789
User-Agent: SistemaCAP-Provider/1.0

{
  "lead": {
    "nome": "Maria Silva",
    "email": "maria@example.com",
    "telefone": "11987654321",
    "documento": "12345678900"
  },
  "origem": "Sistema CAP",
  "timestamp": "2026-02-04T15:30:00Z"
}
```

**Transformações aplicadas:**
- `lead.telefone`: `(11) 98765-4321` → `11987654321` (digits_only)
- `lead.documento`: `123.456.789-00` → `12345678900` (digits_only)
- `lead.nome`: ` Maria Silva ` → `Maria Silva` (trim)

---

## 6. Cliente consulta logs

```bash
GET /api/self-service/providers/550e8400-e29b-41d4-a716-446655440000/logs?status=success&limit=10
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "log-uuid",
      "provider_id": "550e8400-e29b-41d4-a716-446655440000",
      "formula_version": 1,
      "entity_id": "lead-uuid",
      "entity_type": "lead",
      "status": "success",
      "request_payload": {
        "lead": {
          "nome": "Maria Silva",
          "email": "maria@example.com",
          "telefone": "11987654321",
          "documento": "12345678900"
        },
        "origem": "Sistema CAP",
        "timestamp": "2026-02-04T15:30:00Z"
      },
      "response_code": 201,
      "response_body": "{\"id\":\"lead-9877\",\"message\":\"Lead criado com sucesso\"}",
      "attempts": 1,
      "executed_at": "2026-02-04T15:30:15Z"
    }
  ]
}
```

---

## 7. Cliente consulta estatísticas

```bash
GET /api/self-service/providers/550e8400-e29b-41d4-a716-446655440000/stats?days=7
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "success": 1523,
    "failed": 12,
    "dead": 2,
    "total": 1537,
    "success_rate": "99.09"
  }
}
```

---

## 8. Cliente edita fórmula (nova versão)

Cliente decide adicionar campo "cidade" ao payload:

```bash
POST /api/self-service/providers/550e8400-e29b-41d4-a716-446655440000/formulas
Content-Type: application/json
Authorization: Bearer {token}

{
  "payload_template": {
    "lead": {
      "nome": "{{lead.name}}",
      "email": "{{lead.email}}",
      "telefone": "{{lead.phone}}",
      "documento": "{{lead.cpf}}",
      "cidade": "{{lead.city}}"
    },
    "origem": "Sistema CAP",
    "timestamp": "{{event.created_at}}"
  },
  "rules": {
    "transform": {
      "lead.telefone": ["digits_only"],
      "lead.documento": ["digits_only"],
      "lead.nome": ["trim"],
      "lead.cidade": ["trim", "uppercase"]
    },
    "defaults": {
      "origem": "Sistema CAP",
      "lead.cidade": "NÃO INFORMADO"
    },
    "required": ["lead.email", "lead.telefone"]
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Formula version created successfully",
  "data": {
    "id": "formula-uuid",
    "version": 2,
    "active": true
  }
}
```

> ✅ Versão 1 agora está `active: false`
> ✅ Versão 2 agora está `active: true`
> ✅ Próximos leads usarão versão 2

---

## 9. Rollback (se necessário)

Cliente percebe problema na v2 e faz rollback:

```bash
POST /api/self-service/providers/550e8400-e29b-41d4-a716-446655440000/formulas/1/rollback
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "message": "Formula rolled back successfully",
  "data": {
    "id": "formula-uuid",
    "version": 1,
    "active": true
  }
}
```

> ✅ Voltou para versão 1
> ✅ Próximos leads usarão versão 1 novamente

---

## 10. Cliente desativa integração

```bash
DELETE /api/self-service/providers/550e8400-e29b-41d4-a716-446655440000
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "message": "Integration deleted successfully"
}
```

> ✅ Integração agora está `active: false`
> ✅ Não receberá mais leads

---

## Cenários de Erro

### Erro 1: Endpoint inválido

```json
{
  "endpoint": "http://api.example.com"
}
```

**Response:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "endpoint",
      "message": "Endpoint must use HTTPS"
    }
  ]
}
```

### Erro 2: Transform inválido

```json
{
  "rules": {
    "transform": {
      "lead.name": ["eval", "exec"]
    }
  }
}
```

**Response:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "rules",
      "message": "Transform not allowed: eval"
    }
  ]
}
```

### Erro 3: Payload muito grande

```json
{
  "payload_template": {
    // JSON com mais de 100KB
  }
}
```

**Response:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "payload_template",
      "message": "payload_template too large (max 100KB)"
    }
  ]
}
```

---

## Resumo do Fluxo

```
┌─────────────────┐
│ Cliente cria    │
│ integração      │
└────────┬────────┘
         │
         v
┌─────────────────┐
│ Cliente testa   │
│ conexão         │
└────────┬────────┘
         │
         v (success)
┌─────────────────┐
│ Integração      │
│ ativa           │
└────────┬────────┘
         │
         v
┌─────────────────┐
│ Lead capturado  │
│ → EventOutbox   │
└────────┬────────┘
         │
         v
┌─────────────────┐
│ Worker processa │
│ evento          │
└────────┬────────┘
         │
         v
┌─────────────────┐
│ DispatchEngine  │
│ busca providers │
└────────┬────────┘
         │
         v
┌─────────────────┐
│ FormulaEngine   │
│ constrói payload│
└────────┬────────┘
         │
         v
┌─────────────────┐
│ HttpExecutor    │
│ envia request   │
└────────┬────────┘
         │
         v
┌─────────────────┐
│ Log registrado  │
│ Cliente vê logs │
└─────────────────┘
```
