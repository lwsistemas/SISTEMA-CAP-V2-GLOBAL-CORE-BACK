# 🧪 GUIA DE TESTES - Redis + Agent Status + Lead Distribution

## 📋 Pré-requisitos

1. ✅ Redis rodando (Docker ou WSL2)
2. ✅ Node.js server rodando (`npm run dev`)
3. ✅ Token JWT de um usuário Agent (role: agent)
4. ✅ Token JWT de um usuário Admin (role: admin)

---

## 🚀 PASSO 1: Verificar Redis Conectado

### Olhar logs do servidor:
```
✅ Redis conectado com sucesso
🔌 Redis PING: PONG
```

Se não aparecer, Redis não está rodando!

---

## 🧑‍💼 PASSO 2: Criar Regra de Distribuição

### SQL (Execute direto no MySQL):
```sql
INSERT INTO lead_distribution_rules (
  rule_name,
  priority,
  source,
  target_team_id,
  distribution_method,
  auto_assign,
  notify_agent,
  notify_manager,
  created_at,
  updated_at
) VALUES (
  'Leads do Site → Time Vendas',
  100,
  'website',
  1,  -- ⚠️ Ajuste para o ID do seu time
  'round_robin',
  true,
  true,
  false,
  NOW(),
  NOW()
);
```

**Verificar:**
```sql
SELECT * FROM lead_distribution_rules;
```

---

## 👤 PASSO 3: Login como AGENTE

### Request:
```http
POST http://localhost:3000/api/v1/auth/login
Content-Type: application/json

{
  "email": "agente@exemplo.com",
  "password": "senha123"
}
```

### Response:
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 5,
      "full_name": "João Agente"
    }
  }
}
```

**⚠️ Copiar o TOKEN - usar nos próximos requests!**

---

## ✅ PASSO 4: Agente Define Status como DISPONÍVEL

### Request:
```http
POST http://localhost:3000/api/v1/agents/status
Authorization: Bearer SEU_TOKEN_AQUI
Content-Type: application/json

{
  "status": "available"
}
```

### Response Esperada:
```json
{
  "success": true,
  "message": "Status alterado para available",
  "data": {
    "agent_id": 5,
    "status": "available",
    "last_activity": "2026-02-04T01:30:00.000Z"
  }
}
```

**✅ Agora agente está DISPONÍVEL no Redis!**

---

## 🔍 PASSO 5: Verificar Status no Redis

### Request:
```http
GET http://localhost:3000/api/v1/agents/status/me
Authorization: Bearer SEU_TOKEN_AGENTE
```

### Response:
```json
{
  "success": true,
  "data": {
    "agent_id": 5,
    "status": "available",
    "current_call_id": null,
    "last_activity": "2026-02-04T01:30:00.000Z",
    "metadata": {}
  }
}
```

---

## 📊 PASSO 6: Admin Lista Agentes Online

### Request:
```http
GET http://localhost:3000/api/v1/agents/status/online
Authorization: Bearer SEU_TOKEN_ADMIN
```

### Response:
```json
{
  "success": true,
  "data": [
    {
      "id": 5,
      "full_name": "João Agente",
      "email": "agente@exemplo.com",
      "agent_code": "AG001",
      "team_id": 1,
      "agent_id": 5,
      "status": "available",
      "last_activity": "2026-02-04T01:30:00.000Z"
    }
  ]
}
```

---

## 🎯 PASSO 7: Cadastrar Lead via API PÚBLICA (SEM TOKEN!)

### Request:
```http
POST http://localhost:3000/api/v1/clients/public/register
Content-Type: application/json

{
  "full_name": "Maria Silva",
  "email": "maria@exemplo.com",
  "phone": "(11) 99999-9999",
  "whatsapp": "(11) 99999-9999",
  "source": "website",
  "client_type": "person",
  "message": "Gostaria de mais informações"
}
```

### Response:
```json
{
  "success": true,
  "message": "Cadastro realizado com sucesso! Entraremos em contato em breve.",
  "data": {
    "id": 123,
    "full_name": "Maria Silva",
    "email": "maria@exemplo.com",
    "status": "lead"
  }
}
```

**🎉 LEAD CRIADO!**

---

## 📋 PASSO 8: Verificar Logs do Servidor

### Logs esperados:
```
[LeadDistribution] Iniciando distribuição para lead 123
[LeadDistribution] Regra encontrada: Leads do Site → Time Vendas (ID: 1)
[LeadDistribution] Time 1: 5 agentes total, 1 disponíveis no Redis
✅ Lead 123 atribuído ao agente 5
[Notification] Agente 5 notificado sobre lead 123
```

**✅ DISTRIBUIÇÃO AUTOMÁTICA FUNCIONOU!**

---

## 🔍 PASSO 9: Verificar Lead Atribuído

### Request:
```http
GET http://localhost:3000/api/v1/clients/123
Authorization: Bearer SEU_TOKEN_AGENTE
```

### Response:
```json
{
  "success": true,
  "data": {
    "id": 123,
    "full_name": "Maria Silva",
    "email": "maria@exemplo.com",
    "status": "lead",
    "assigned_agent_id": 5,  // ✅ ATRIBUÍDO!
    "assigned_agent": {
      "id": 5,
      "full_name": "João Agente"
    }
  }
}
```

**✅ LEAD FOI ATRIBUÍDO AO AGENTE DISPONÍVEL!**

---

## 📞 PASSO 10: Agente Inicia Chamada

### Request:
```http
POST http://localhost:3000/api/v1/agents/call/start
Authorization: Bearer SEU_TOKEN_AGENTE
Content-Type: application/json

{
  "call_id": "call_123456"
}
```

### Response:
```json
{
  "success": true,
  "message": "Chamada iniciada",
  "data": {
    "agent_id": 5,
    "call_id": "call_123456",
    "status": "busy"
  }
}
```

**✅ Status mudou para BUSY → Redis atualizado!**

---

## 🛑 PASSO 11: Verificar que Agente NÃO está mais disponível

### Request:
```http
GET http://localhost:3000/api/v1/agents/status/available
Authorization: Bearer SEU_TOKEN_ADMIN
```

### Response:
```json
{
  "success": true,
  "data": []  // ✅ Lista vazia! Agente está busy
}
```

---

## ✅ PASSO 12: Agente Finaliza Chamada

### Request:
```http
POST http://localhost:3000/api/v1/agents/call/end
Authorization: Bearer SEU_TOKEN_AGENTE
```

### Response:
```json
{
  "success": true,
  "message": "Chamada finalizada",
  "data": {
    "agent_id": 5,
    "status": "available"
  }
}
```

**✅ Volta para AVAILABLE → pode receber novos leads!**

---

## 💓 PASSO 13: Heartbeat (Frontend deve enviar a cada 60s)

### Request:
```http
POST http://localhost:3000/api/v1/agents/status/heartbeat
Authorization: Bearer SEU_TOKEN_AGENTE
```

### Response:
```json
{
  "success": true,
  "data": {
    "agent_id": 5,
    "heartbeat": "ok"
  }
}
```

**⚠️ Se não enviar heartbeat por 10min, agente é considerado OFFLINE automaticamente (TTL expira no Redis)!**

---

## 📊 PASSO 14: Estatísticas Gerais

### Request:
```http
GET http://localhost:3000/api/v1/agents/status/stats
Authorization: Bearer SEU_TOKEN_ADMIN
```

### Response:
```json
{
  "success": true,
  "data": {
    "total_online": 3,
    "total_available": 2,
    "by_status": {
      "available": 2,
      "busy": 1,
      "away": 0
    }
  }
}
```

---

## 🎯 CENÁRIOS DE TESTE

### ✅ Cenário 1: Lead chega e agente está DISPONÍVEL
1. Agente define status = available
2. Lead chega via API pública
3. **RESULTADO:** Lead é atribuído automaticamente ao agente

### ⚠️ Cenário 2: Lead chega mas NENHUM agente disponível
1. Todos agentes estão busy/offline
2. Lead chega via API pública
3. **RESULTADO:** Lead é criado mas NÃO é atribuído (fica na fila)

### 🔄 Cenário 3: Múltiplos agentes disponíveis (Round Robin)
1. Agente A define status = available
2. Agente B define status = available
3. Lead 1 chega → atribuído ao Agente A
4. Lead 2 chega → atribuído ao Agente B
5. Lead 3 chega → atribuído ao Agente A
6. **RESULTADO:** Distribuição igualitária (Round Robin)

---

## 🐛 TROUBLESHOOTING

### ❌ "Redis not connected"
**Solução:** Certifique que Redis está rodando:
```bash
docker ps  # Docker
# ou
sudo service redis-server status  # WSL2
```

### ❌ "Nenhuma regra encontrada"
**Solução:** Criar regra de distribuição (Passo 2)

### ❌ "Nenhum agente disponível"
**Solução:** Agente precisa definir status = available (Passo 4)

### ❌ Lead não foi atribuído
**Solução:**
1. Verificar se regra existe e está ativa
2. Verificar se `source` do lead bate com regra
3. Verificar se agente está no time correto

---

## 📱 INTEGRAÇÃO FRONTEND

### **1. Login do Agente:**
```javascript
const response = await fetch('/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password })
});
const { token } = await response.json();
localStorage.setItem('token', token);
```

### **2. Definir Status Available (ao logar):**
```javascript
await fetch('/api/v1/agents/status', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ status: 'available' })
});
```

### **3. Heartbeat (a cada 60s):**
```javascript
setInterval(async () => {
  await fetch('/api/v1/agents/status/heartbeat', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` }
  });
}, 60000);
```

### **4. Iniciar Chamada:**
```javascript
await fetch('/api/v1/agents/call/start', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({ call_id: 'call_' + Date.now() })
});
```

### **5. Finalizar Chamada:**
```javascript
await fetch('/api/v1/agents/call/end', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${token}` }
});
```

### **6. Dashboard - Ver Agentes Online:**
```javascript
const response = await fetch('/api/v1/agents/status/online', {
  headers: { 'Authorization': `Bearer ${token}` }
});
const { data: onlineAgents } = await response.json();
```

---

## 🎯 PRÓXIMA FASE (WebSocket)

Quando implementarmos WebSocket, o agente vai **receber notificação em tempo real** quando lead for atribuído:

```javascript
socket.on('new_lead_assigned', (lead) => {
  // Mostrar popup/notificação
  alert(`Novo lead: ${lead.full_name}`);
});
```

---

## ✅ CHECKLIST FINAL

- [ ] Redis rodando
- [ ] Servidor Node.js rodando
- [ ] Regra de distribuição criada
- [ ] Agente criado e vinculado a um time
- [ ] Agente logado com token
- [ ] Agente definiu status = available
- [ ] Lead criado via API pública
- [ ] Lead foi atribuído automaticamente
- [ ] Logs mostram distribuição funcionando

**Se TODOS os itens ✅ → SISTEMA FUNCIONANDO 100%!** 🚀
