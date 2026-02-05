# API Self-Service - Documentação

Sistema de auto-atendimento para clientes configurarem suas próprias integrações de API.

## Visão Geral

Permite que clientes B2B cadastrem endpoints de APIs externas, configurem autenticação e mapeiem dados sem necessidade de desenvolvimento manual.

## Autenticação

Todas as rotas requerem autenticação via JWT.

```http
Authorization: Bearer {token}
```

O `brand_id` é extraído do token do usuário.

## Endpoints

### Provider Integrations

#### `GET /api/self-service/providers`
Lista todas as integrações da marca.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "brand_id": "uuid",
      "name": "API Marca A - Leads",
      "endpoint": "https://api.marca-a.com/leads",
      "method": "POST",
      "auth_type": "bearer",
      "rate_limit": 60,
      "batch_size": 1,
      "timeout_ms": 5000,
      "active": true,
      "created_at": "2026-02-04T10:00:00Z",
      "updated_at": "2026-02-04T10:00:00Z"
    }
  ]
}
```

---

#### `POST /api/self-service/providers`
Cria nova integração.

**Request Body:**
```json
{
  "name": "API Marca A - Leads",
  "endpoint": "https://api.marca-a.com/leads",
  "method": "POST",
  "auth_type": "bearer",
  "auth_config": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "rate_limit": 60,
  "batch_size": 1,
  "timeout_ms": 5000,
  "payload_template": {
    "customer": {
      "name": "{{lead.name}}",
      "email": "{{lead.email}}",
      "phone": "{{lead.phone}}"
    }
  },
  "rules": {
    "transform": {
      "customer.phone": ["digits_only"]
    },
    "required": ["customer.email"]
  }
}
```

**Validações:**
- `endpoint` deve ser HTTPS
- `endpoint` não pode ser localhost
- `auth_type`: `none | bearer | basic | header | api_key`
- `method`: `GET | POST | PUT | PATCH | DELETE`
- `rate_limit`: 1-10000
- `batch_size`: 1-100
- `timeout_ms`: 1000-30000
- `payload_template`: máx 100KB, profundidade 10
- `rules.transform`: apenas transforms whitelist

**Response:**
```json
{
  "success": true,
  "message": "Integration created successfully",
  "data": {
    "id": "uuid",
    "name": "API Marca A - Leads",
    "active": false
  }
}
```

> **Nota:** Integração é criada com `active: false` até passar no teste de conexão.

---

#### `PUT /api/self-service/providers/:id`
Atualiza integração existente.

**Request Body:** (campos opcionais)
```json
{
  "name": "Novo Nome",
  "endpoint": "https://api.marca-a.com/v2/leads",
  "auth_config": {
    "token": "novo_token"
  },
  "active": true
}
```

---

#### `DELETE /api/self-service/providers/:id`
Desativa integração (soft delete).

**Response:**
```json
{
  "success": true,
  "message": "Integration deleted successfully"
}
```

---

#### `POST /api/self-service/providers/:id/test`
Testa conexão com o provider.

**Request Body:** (opcional)
```json
{
  "test_payload": {
    "customer": {
      "name": "Test User",
      "email": "test@example.com"
    }
  }
}
```

**Response (sucesso):**
```json
{
  "success": true,
  "message": "Connection successful",
  "data": {
    "status": 200,
    "response": {
      "id": "123",
      "message": "Lead created"
    }
  }
}
```

**Response (erro):**
```json
{
  "success": false,
  "message": "Connection failed: HTTP 401",
  "data": {
    "status": 401,
    "response": {
      "error": "Unauthorized"
    }
  }
}
```

> **Nota:** Se o teste passar, a integração é automaticamente ativada (`active: true`).

---

### Provider Formulas

#### `GET /api/self-service/providers/:id/formulas`
Lista todas as versões de fórmulas.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "provider_id": "uuid",
      "version": 2,
      "payload_template": {...},
      "rules": {...},
      "active": true,
      "created_by": "uuid",
      "created_at": "2026-02-04T12:00:00Z"
    },
    {
      "id": "uuid",
      "provider_id": "uuid",
      "version": 1,
      "payload_template": {...},
      "rules": {...},
      "active": false,
      "created_by": "uuid",
      "created_at": "2026-02-04T10:00:00Z"
    }
  ]
}
```

---

#### `GET /api/self-service/providers/:id/formulas/active`
Retorna apenas a fórmula ativa.

---

#### `POST /api/self-service/providers/:id/formulas`
Cria nova versão de fórmula (desativa a anterior).

**Request Body:**
```json
{
  "payload_template": {
    "customer": {
      "full_name": "{{lead.name}}",
      "email": "{{lead.email}}",
      "document": "{{lead.cpf}}"
    }
  },
  "rules": {
    "transform": {
      "customer.document": ["digits_only"],
      "customer.full_name": ["trim", "uppercase"]
    },
    "defaults": {
      "customer.full_name": "Unknown"
    },
    "required": ["customer.email", "customer.document"]
  }
}
```

**Response:**
```json
{
  "success": true,
  "message": "Formula version created successfully",
  "data": {
    "id": "uuid",
    "version": 3,
    "active": true
  }
}
```

> **Importante:** Sempre cria nova versão. Nunca atualiza versão ativa.

---

#### `POST /api/self-service/providers/:id/formulas/:version/rollback`
Faz rollback para versão específica.

**Response:**
```json
{
  "success": true,
  "message": "Formula rolled back successfully",
  "data": {
    "id": "uuid",
    "version": 2,
    "active": true
  }
}
```

---

### Observabilidade

#### `GET /api/self-service/providers/:id/logs`
Lista logs de dispatch.

**Query Params:**
- `status`: `success | failed | dead`
- `entity_id`: UUID do lead
- `date_from`: ISO date
- `date_to`: ISO date
- `limit`: Número (default: 100, max: 100)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "provider_id": "uuid",
      "formula_version": 2,
      "entity_id": "lead-uuid",
      "entity_type": "lead",
      "status": "success",
      "request_payload": {...},
      "response_code": 200,
      "response_body": "{\"id\":\"123\",\"message\":\"Lead created\"}",
      "attempts": 1,
      "executed_at": "2026-02-04T14:30:00Z"
    }
  ]
}
```

---

#### `GET /api/self-service/providers/:id/stats`
Estatísticas da integração.

**Query Params:**
- `days`: Número (default: 7)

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

## Tipos de Autenticação

### None
```json
{
  "auth_type": "none",
  "auth_config": null
}
```

### Bearer Token
```json
{
  "auth_type": "bearer",
  "auth_config": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

Gera header:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Basic Auth
```json
{
  "auth_type": "basic",
  "auth_config": {
    "username": "user@example.com",
    "password": "secret"
  }
}
```

Gera header:
```
Authorization: Basic dXNlckBleGFtcGxlLmNvbTpzZWNyZXQ=
```

### Custom Header
```json
{
  "auth_type": "header",
  "auth_config": {
    "header_name": "X-API-Key",
    "header_value": "abc123def456"
  }
}
```

Gera header:
```
X-API-Key: abc123def456
```

### API Key
```json
{
  "auth_type": "api_key",
  "auth_config": {
    "key_name": "X-API-Key",
    "key_value": "abc123def456"
  }
}
```

---

## Transforms Disponíveis

| Transform | Descrição | Exemplo |
|-----------|-----------|---------|
| `lowercase` | Converte para minúsculas | "JOÃO" → "joão" |
| `uppercase` | Converte para maiúsculas | "joão" → "JOÃO" |
| `trim` | Remove espaços nas pontas | " joão " → "joão" |
| `digits_only` | Remove tudo exceto dígitos | "123.456.789-00" → "12345678900" |
| `remove_spaces` | Remove todos os espaços | "joão silva" → "joãosilva" |
| `truncate` | Trunca com limite | "texto longo" → "texto" (255 chars) |
| `to_boolean` | Converte para boolean | "true" → true |
| `to_number` | Converte para número | "123" → 123 |
| `to_string` | Converte para string | 123 → "123" |

**Uso:**
```json
{
  "rules": {
    "transform": {
      "customer.name": ["trim", "uppercase"],
      "customer.document": ["digits_only"]
    }
  }
}
```

---

## Placeholders

Use `{{path}}` para referenciar valores do contexto.

**Contexto disponível:**
```javascript
{
  lead: {
    id: "uuid",
    name: "João Silva",
    email: "joao@example.com",
    phone: "(11) 98765-4321",
    cpf: "123.456.789-00"
  },
  event: {
    type: "lead.captured",
    created_at: "2026-02-04T14:30:00Z"
  }
}
```

**Template:**
```json
{
  "customer": {
    "name": "{{lead.name}}",
    "email": "{{lead.email}}"
  },
  "metadata": {
    "source": "{{event.type}}",
    "captured_at": "{{event.created_at}}"
  }
}
```

**Resultado:**
```json
{
  "customer": {
    "name": "João Silva",
    "email": "joao@example.com"
  },
  "metadata": {
    "source": "lead.captured",
    "captured_at": "2026-02-04T14:30:00Z"
  }
}
```

---

## Códigos de Erro

| Código | Mensagem | Descrição |
|--------|----------|-----------|
| 400 | Validation failed | Dados inválidos |
| 401 | Unauthorized | Token inválido/ausente |
| 404 | Integration not found | Integração não existe ou não pertence à marca |
| 500 | Internal server error | Erro no servidor |

**Formato de erro:**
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
