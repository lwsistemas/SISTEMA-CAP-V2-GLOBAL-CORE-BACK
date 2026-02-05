# Provider Engine Layer

Camada de execução para o sistema de integrações dinâmicas.

## Componentes

### FormulaEngine
Motor de transformação de dados baseado em templates.

**Responsabilidades:**
- Resolver placeholders (`{{lead.name}}` → valor real)
- Aplicar transformações (lowercase, digits_only, etc)
- Aplicar defaults para campos vazios
- Validar campos obrigatórios

**Segurança:**
- ❌ Sem `eval()` ou código dinâmico
- ✅ Apenas transforms whitelist
- ✅ Validação de profundidade de objetos
- ✅ Limite de tamanho de payload

**Exemplo de uso:**
```javascript
const FormulaEngine = require('./FormulaEngine');

const payload = FormulaEngine.build({
  template: {
    customer: {
      name: "{{lead.name}}",
      document: "{{lead.cpf}}"
    }
  },
  rules: {
    transform: {
      "customer.document": ["digits_only"]
    },
    defaults: {
      "customer.name": "Unknown"
    },
    required: ["customer.document"]
  },
  context: {
    lead: {
      name: "João Silva",
      cpf: "123.456.789-00"
    }
  }
});

// Resultado:
// {
//   customer: {
//     name: "João Silva",
//     document: "12345678900"
//   }
// }
```

### HttpExecutor
Executor de requisições HTTP com suporte a múltiplos tipos de autenticação.

**Responsabilidades:**
- Enviar requisições HTTP para providers
- Construir headers de autenticação
- Gerenciar timeouts
- Retornar resposta normalizada

**Tipos de autenticação suportados:**
- `none`: Sem autenticação
- `bearer`: Bearer Token
- `basic`: Basic Auth (username:password)
- `header`: Header customizado
- `api_key`: API Key em header

**Exemplo de uso:**
```javascript
const HttpExecutor = require('./HttpExecutor');

const result = await HttpExecutor.send({
  provider: providerInstance,
  payload: { customer: { name: "João" } }
});

// result:
// {
//   success: true,
//   status: 200,
//   data: {...},
//   headers: {...}
// }
```

### ProviderDispatchEngine
Orquestrador de eventos e disparos para providers.

**Responsabilidades:**
- Processar eventos da outbox
- Buscar providers ativos para a marca
- Buscar fórmula ativa do provider
- Executar FormulaEngine + HttpExecutor
- Registrar logs de dispatch
- Implementar deduplicação por hash

**Fluxo de execução:**
1. Evento chega na outbox (`lead.captured`)
2. Engine busca providers ativos da marca
3. Para cada provider:
   - Busca fórmula ativa
   - Constrói payload via FormulaEngine
   - Envia via HttpExecutor
   - Registra log de sucesso/erro
4. Marca evento como `published`

**Worker de processamento:**
```javascript
const ProviderDispatchEngine = require('./ProviderDispatchEngine');

// Processar fila de eventos pendentes
setInterval(async () => {
  const processed = await ProviderDispatchEngine.processOutboxQueue();
  console.log(`Processed ${processed} events`);
}, 60000); // A cada 1 minuto
```

## Segurança

### Validações de Entrada
- Endpoint HTTPS obrigatório
- Localhost bloqueado
- Payload limitado a 100KB
- Profundidade máxima de 10 níveis

### Transforms Whitelist
Apenas os seguintes transforms são permitidos:
- `lowercase`, `uppercase`, `trim`
- `digits_only`, `remove_spaces`, `truncate`
- `to_boolean`, `to_number`, `to_string`

**Qualquer outro transform resulta em erro imediato.**

### Criptografia
- `auth_config` criptografado com AES-256-CBC
- Key armazenada em variável de ambiente
- IV único por registro

## Observabilidade

### Logs de Dispatch
Todos os dispatches são registrados em `provider_dispatch_logs`:
- Request payload enviado
- Response recebido
- Status (success/failed/dead)
- Hash para deduplicação
- Versão da fórmula utilizada

### Deduplicação
Hash gerado a partir de:
- `provider_id`
- `entity_id`
- `payload` (JSON stringified)

Se hash já existe com status `success`, não reenvia.

## Retry & Dead Letter

### Retry Automático
- Eventos falhos são reprocessados
- Backoff exponencial: 1min, 2min, 4min, 8min, 16min
- Máximo de 5 tentativas

### Dead Letter
Após 5 tentativas:
- Status vira `failed`
- Não tenta mais automaticamente
- Cliente pode ver erro nos logs
