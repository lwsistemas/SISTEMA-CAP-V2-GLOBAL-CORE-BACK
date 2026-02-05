# 🚀 Sistema CAP V2 - Guia de Integração Frontend

## 📋 Índice
- [Visão Geral](#-visão-geral)
- [Arquitetura do Sistema](#-arquitetura-do-sistema)
- [Fluxo de Distribuição de Leads](#-fluxo-de-distribuição-de-leads)
- [APIs Disponíveis](#-apis-disponíveis)
- [Integração Frontend - Passo a Passo](#-integração-frontend---passo-a-passo)
- [WebSocket para Notificações em Tempo Real](#-websocket-para-notificações-em-tempo-real)
- [Estados e Fluxos](#-estados-e-fluxos)
- [Exemplos de Código](#-exemplos-de-código)

---

## 🎯 Visão Geral

O **Sistema CAP V2** é uma plataforma completa de gestão de leads e atendimento com:

### ✨ Funcionalidades Implementadas

1. **Sistema de Autenticação Completo**
   - Login/Logout
   - First Access (primeiro acesso com código de verificação)
   - JWT + Refresh Token
   - RBAC (Role-Based Access Control)

2. **Gestão de Usuários e Hierarquia**
   - Admin, Manager, Agent
   - Times de atendimento
   - Perfis de agente

3. **Sistema de Clientes (CRM)**
   - Cadastro de leads via API pública
   - Gestão completa de clientes
   - Journey tracking (rastreamento de jornada)
   - Interações e histórico

4. **Distribuição Automática de Leads** ⭐
   - Regras configuráveis de distribuição
   - Métodos: round_robin, least_busy, random
   - Verificação de disponibilidade via Redis
   - Notificações automáticas

5. **Status de Agentes em Tempo Real (Redis)**
   - Status: available, busy, away, offline
   - Heartbeat system (agente online)
   - Controle de chamadas ativas
   - Sistema de TTL (expira após 10 min sem heartbeat)

---

## 🏗️ Arquitetura do Sistema

```
┌─────────────────────────────────────────────────────────────┐
│                        FRONTEND                              │
│  (React/Vue/Angular - A SER DESENVOLVIDO)                   │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ HTTPS/WSS
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                     API REST + WebSocket                     │
│                   (Node.js + Express)                        │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │    Auth      │  │   Clients    │  │   Agents     │     │
│  │  Middleware  │  │   Service    │  │   Status     │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│                                                              │
│  ┌──────────────────────────────────────────────────┐       │
│  │     Lead Distribution Service                    │       │
│  │  (Regras + Seleção de Agente + Notificações)    │       │
│  └──────────────────────────────────────────────────┘       │
└─────────────────────────────────────────────────────────────┘
                    │                    │
                    │                    │
                    ▼                    ▼
            ┌──────────────┐     ┌──────────────┐
            │    MySQL     │     │    Redis     │
            │  (Dados)     │     │  (Status)    │
            └──────────────┘     └──────────────┘
```

---

## 🔄 Fluxo de Distribuição de Leads

### 1️⃣ **Lead Chega (API Pública)**
```
POST /api/v1/clients/public/register
{
  "name": "João Silva",
  "email": "joao@example.com",
  "phone": "11999999999",
  "source": "website",
  "campaign": "2024-Q1"
}
```

### 2️⃣ **Sistema Processa (Backend - Automático)**
1. ✅ Valida dados
2. ✅ Cria cliente no banco (status: `lead`)
3. ✅ Busca regra de distribuição aplicável (por `source`, `campaign`, etc)
4. ✅ Verifica se `auto_assign = true`
5. ✅ Busca agentes do time configurado
6. ✅ **Filtra apenas agentes com status `available` no Redis**
7. ✅ Seleciona agente usando método configurado (round_robin/least_busy/random)
8. ✅ Atribui lead ao agente (`assigned_agent_id`)
9. ✅ Registra no journey
10. ✅ Envia notificações (agente + gerente)

### 3️⃣ **Agente Recebe (Frontend)**
- Notificação em tempo real (WebSocket)
- Lead aparece na lista de leads atribuídos
- Pode iniciar atendimento

---

## 📡 APIs Disponíveis

### 🔐 **Autenticação**

#### Login
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@sistema-cap.com",
  "password": "Admin@123"
}

RESPONSE:
{
  "statusCode": 200,
  "data": {
    "user": {
      "id": 1,
      "full_name": "Administrador",
      "email": "admin@sistema-cap.com",
      "role": "admin"
    },
    "tokens": {
      "accessToken": "eyJhbGc...",
      "refreshToken": "eyJhbGc..."
    }
  }
}
```

#### Get Me (Dados do Usuário Logado)
```http
GET /api/v1/auth/me
Authorization: Bearer {accessToken}

RESPONSE:
{
  "statusCode": 200,
  "data": {
    "id": 1,
    "full_name": "Administrador",
    "email": "admin@sistema-cap.com",
    "role": "admin",
    "permissions": ["users.read", "users.create", ...]
  }
}
```

#### First Access
```http
POST /api/v1/auth/first-access
Content-Type: application/json

{
  "email": "agente@example.com"
}

RESPONSE: Email enviado com código de 6 dígitos
```

```http
POST /api/v1/auth/first-access/verify
Content-Type: application/json

{
  "email": "agente@example.com",
  "code": "123456",
  "password": "SenhaNova@123"
}

RESPONSE: Login automático
```

---

### 👤 **Status de Agentes (Redis)**

#### Definir Status
```http
POST /api/v1/agents/status
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "status": "available",
  "metadata": {
    "workstation": "WS-01"
  }
}

STATUS: available | busy | away | offline
```

#### Heartbeat (Manter Online)
```http
POST /api/v1/agents/status/heartbeat
Authorization: Bearer {accessToken}

# Chamar a cada 60 segundos para manter agente online
```

#### Obter Meu Status
```http
GET /api/v1/agents/status/me
Authorization: Bearer {accessToken}

RESPONSE:
{
  "statusCode": 200,
  "data": {
    "agent_id": "10",
    "status": "available",
    "last_activity": "2026-02-03T23:19:45.000Z",
    "current_call_id": null
  }
}
```

#### Iniciar Chamada
```http
POST /api/v1/agents/call/start
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "callId": "call_12345",
  "clientId": 41
}

# Muda status para "busy" automaticamente
```

#### Finalizar Chamada
```http
POST /api/v1/agents/call/end
Authorization: Bearer {accessToken}

# Muda status de volta para "available"
```

---

### 👥 **Clientes (Leads)**

#### Listar Meus Leads
```http
GET /api/v1/clients?status=lead&assigned_to_me=true
Authorization: Bearer {accessToken}

RESPONSE:
{
  "statusCode": 200,
  "data": {
    "clients": [
      {
        "id": 41,
        "full_name": "Ana Costa",
        "email": "ana.costa@example.com",
        "phone": "11955555555",
        "status": "lead",
        "source": "website",
        "campaign": "2024-Q1",
        "assigned_agent_id": 10,
        "created_at": "2026-02-03T23:19:47.000Z"
      }
    ],
    "pagination": { ... }
  }
}
```

#### Obter Detalhes do Lead
```http
GET /api/v1/clients/41
Authorization: Bearer {accessToken}

RESPONSE: Cliente completo + journey + últimas interações
```

#### Atualizar Status do Lead
```http
PATCH /api/v1/clients/41/status
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "status": "prospect"
}

STATUS: lead → prospect → negotiation → customer
```

#### Adicionar Interação
```http
POST /api/v1/clients/41/interactions
Authorization: Bearer {accessToken}
Content-Type: application/json

{
  "interaction_type": "call",
  "direction": "outbound",
  "subject": "Primeira ligação",
  "description": "Cliente demonstrou interesse no produto X",
  "outcome": "interested",
  "sentiment": "positive",
  "duration_minutes": 15,
  "follow_up_required": true,
  "follow_up_date": "2026-02-05T10:00:00"
}
```

---

### 📊 **Estatísticas (Admin/Manager)**

#### Agentes Online
```http
GET /api/v1/agents/status/online
Authorization: Bearer {accessToken}

RESPONSE:
{
  "statusCode": 200,
  "data": {
    "online_count": 5,
    "agents": [
      {
        "agent_id": "10",
        "full_name": "Rafael Lima",
        "status": "available",
        "last_activity": "2026-02-03T23:19:45.000Z"
      }
    ]
  }
}
```

#### Agentes Disponíveis
```http
GET /api/v1/agents/status/available
Authorization: Bearer {accessToken}
```

#### Estatísticas Gerais
```http
GET /api/v1/agents/status/stats
Authorization: Bearer {accessToken}

RESPONSE:
{
  "statusCode": 200,
  "data": {
    "total_online": 8,
    "available": 3,
    "busy": 4,
    "away": 1,
    "by_status": {
      "available": ["10", "15", "20"],
      "busy": ["11", "12", "13", "14"]
    }
  }
}
```

---

## 🎨 Integração Frontend - Passo a Passo

### **1. Tela de Login**

```javascript
// LoginPage.jsx
import { useState } from 'react';
import axios from 'axios';

const API_URL = 'http://localhost:3000/api/v1';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        email,
        password
      });

      const { accessToken, refreshToken } = response.data.data.tokens;
      const user = response.data.data.user;

      // Salvar no localStorage
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(user));

      // Redirecionar para dashboard
      window.location.href = '/dashboard';
    } catch (error) {
      alert('Erro ao fazer login: ' + error.response?.data?.message);
    }
  };

  return (
    <form onSubmit={handleLogin}>
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <input
        type="password"
        placeholder="Senha"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <button type="submit">Entrar</button>
    </form>
  );
}
```

---

### **2. Configurar Axios com Interceptor (JWT)**

```javascript
// services/api.js
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3000/api/v1'
});

// Adicionar token em todas as requisições
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Renovar token se expirar
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const response = await axios.post(
          'http://localhost:3000/api/v1/auth/refresh',
          { refreshToken }
        );

        const { accessToken } = response.data.data;
        localStorage.setItem('accessToken', accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (err) {
        // Logout se refresh falhar
        localStorage.clear();
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

export default api;
```

---

### **3. Dashboard do Agente**

```javascript
// pages/AgentDashboard.jsx
import { useEffect, useState } from 'react';
import api from '../services/api';

function AgentDashboard() {
  const [status, setStatus] = useState('offline');
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  // Carregar dados ao montar componente
  useEffect(() => {
    loadMyLeads();
    loadMyStatus();
  }, []);

  // Heartbeat: manter agente online
  useEffect(() => {
    if (status === 'available' || status === 'busy' || status === 'away') {
      const interval = setInterval(async () => {
        try {
          await api.post('/agents/status/heartbeat');
          console.log('❤️ Heartbeat enviado');
        } catch (error) {
          console.error('Erro no heartbeat:', error);
        }
      }, 60000); // A cada 60 segundos

      return () => clearInterval(interval);
    }
  }, [status]);

  const loadMyLeads = async () => {
    try {
      const response = await api.get('/clients', {
        params: {
          status: 'lead',
          assigned_to_me: true
        }
      });
      setLeads(response.data.data.clients);
    } catch (error) {
      console.error('Erro ao carregar leads:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMyStatus = async () => {
    try {
      const response = await api.get('/agents/status/me');
      setStatus(response.data.data.status);
    } catch (error) {
      console.error('Erro ao carregar status:', error);
    }
  };

  const changeStatus = async (newStatus) => {
    try {
      await api.post('/agents/status', { status: newStatus });
      setStatus(newStatus);
      alert(`Status alterado para: ${newStatus}`);
    } catch (error) {
      alert('Erro ao alterar status');
    }
  };

  const startCall = async (lead) => {
    try {
      await api.post('/agents/call/start', {
        callId: `call_${Date.now()}`,
        clientId: lead.id
      });
      setStatus('busy');
      alert(`Ligando para ${lead.full_name}...`);
    } catch (error) {
      alert('Erro ao iniciar chamada');
    }
  };

  const endCall = async () => {
    try {
      await api.post('/agents/call/end');
      setStatus('available');
      alert('Chamada finalizada');
    } catch (error) {
      alert('Erro ao finalizar chamada');
    }
  };

  return (
    <div>
      <h1>Dashboard do Agente</h1>

      {/* Status Control */}
      <div className="status-control">
        <h2>Meu Status: <span className={`status-${status}`}>{status}</span></h2>
        <button onClick={() => changeStatus('available')}>Disponível</button>
        <button onClick={() => changeStatus('away')}>Ausente</button>
        <button onClick={() => changeStatus('offline')}>Offline</button>

        {status === 'busy' && (
          <button onClick={endCall}>Finalizar Chamada</button>
        )}
      </div>

      {/* Leads List */}
      <div className="leads-list">
        <h2>Meus Leads ({leads.length})</h2>

        {loading ? (
          <p>Carregando...</p>
        ) : leads.length === 0 ? (
          <p>Nenhum lead atribuído</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>Email</th>
                <th>Telefone</th>
                <th>Origem</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead.id}>
                  <td>{lead.full_name}</td>
                  <td>{lead.email}</td>
                  <td>{lead.phone}</td>
                  <td>{lead.source}</td>
                  <td>
                    <button onClick={() => startCall(lead)}>
                      📞 Ligar
                    </button>
                    <button onClick={() => window.location.href = `/leads/${lead.id}`}>
                      👁️ Ver Detalhes
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default AgentDashboard;
```

---

### **4. Dashboard do Manager**

```javascript
// pages/ManagerDashboard.jsx
import { useEffect, useState } from 'react';
import api from '../services/api';

function ManagerDashboard() {
  const [stats, setStats] = useState(null);
  const [onlineAgents, setOnlineAgents] = useState([]);

  useEffect(() => {
    loadStats();
    loadOnlineAgents();

    // Atualizar a cada 30 segundos
    const interval = setInterval(() => {
      loadStats();
      loadOnlineAgents();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const loadStats = async () => {
    try {
      const response = await api.get('/agents/status/stats');
      setStats(response.data.data);
    } catch (error) {
      console.error('Erro ao carregar estatísticas:', error);
    }
  };

  const loadOnlineAgents = async () => {
    try {
      const response = await api.get('/agents/status/online');
      setOnlineAgents(response.data.data.agents);
    } catch (error) {
      console.error('Erro ao carregar agentes online:', error);
    }
  };

  return (
    <div>
      <h1>Dashboard do Gerente</h1>

      {/* Statistics */}
      {stats && (
        <div className="stats-cards">
          <div className="card">
            <h3>Online</h3>
            <p className="big-number">{stats.total_online}</p>
          </div>
          <div className="card">
            <h3>Disponíveis</h3>
            <p className="big-number green">{stats.available}</p>
          </div>
          <div className="card">
            <h3>Em Atendimento</h3>
            <p className="big-number yellow">{stats.busy}</p>
          </div>
          <div className="card">
            <h3>Ausentes</h3>
            <p className="big-number orange">{stats.away}</p>
          </div>
        </div>
      )}

      {/* Online Agents List */}
      <div className="agents-list">
        <h2>Agentes Online ({onlineAgents.length})</h2>
        <table>
          <thead>
            <tr>
              <th>Agente</th>
              <th>Status</th>
              <th>Última Atividade</th>
              <th>Chamada Atual</th>
            </tr>
          </thead>
          <tbody>
            {onlineAgents.map((agent) => (
              <tr key={agent.agent_id}>
                <td>{agent.full_name}</td>
                <td>
                  <span className={`badge status-${agent.status}`}>
                    {agent.status}
                  </span>
                </td>
                <td>{new Date(agent.last_activity).toLocaleString()}</td>
                <td>{agent.current_call_id || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ManagerDashboard;
```

---

## 🔌 WebSocket para Notificações em Tempo Real

### **Backend (A IMPLEMENTAR - PRÓXIMA FASE)**

O Redis já está publicando eventos. Falta criar o servidor WebSocket:

```javascript
// EXEMPLO FUTURO - NÃO IMPLEMENTADO AINDA
import { Server } from 'socket.io';

const io = new Server(httpServer, {
  cors: { origin: '*' }
});

// Autenticar conexão
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  // Validar JWT...
  next();
});

// Escutar eventos do Redis
redisSubscriber.subscribe('agent:status:change');
redisSubscriber.subscribe('lead:assigned');

redisSubscriber.on('message', (channel, message) => {
  const data = JSON.parse(message);

  if (channel === 'lead:assigned') {
    // Notificar agente específico
    io.to(`agent-${data.agent_id}`).emit('new_lead', data);
  }

  if (channel === 'agent:status:change') {
    // Notificar todos os managers
    io.to('managers').emit('agent_status_changed', data);
  }
});
```

### **Frontend**

```javascript
// services/socket.js
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000', {
  auth: {
    token: localStorage.getItem('accessToken')
  }
});

// Conectar quando usuário fizer login
export const connectSocket = () => {
  socket.connect();

  socket.on('connect', () => {
    console.log('✅ WebSocket conectado');
  });

  socket.on('new_lead', (lead) => {
    // Mostrar notificação
    showNotification(`Novo lead atribuído: ${lead.name}`);

    // Atualizar lista de leads
    refreshLeadsList();
  });

  socket.on('agent_status_changed', (data) => {
    // Atualizar dashboard em tempo real
    updateAgentStatus(data.agent_id, data.status);
  });
};

export const disconnectSocket = () => {
  socket.disconnect();
};
```

---

## 📊 Estados e Fluxos

### **Status do Cliente (Lead)**
```
lead → prospect → negotiation → customer → active → at_risk → inactive → churned
```

### **Status do Agente (Redis)**
```
offline → available → busy → away → offline
```

### **Fluxo Completo de Atendimento**
```
1. Lead chega via API pública
2. Sistema distribui automaticamente
3. Agente recebe notificação
4. Agente marca status "busy" e inicia chamada
5. Agente registra interação
6. Agente altera status do lead (lead → prospect)
7. Agente finaliza chamada (status volta para "available")
8. Sistema pode atribuir novo lead automaticamente
```

---

## 🎯 Checklist para Desenvolvimento Frontend

### **Fase 1: Autenticação** ✅
- [ ] Tela de login
- [ ] Tela de first access
- [ ] Proteção de rotas (private routes)
- [ ] Refresh token automático
- [ ] Logout

### **Fase 2: Dashboard Agente** ✅
- [ ] Controle de status (available/away/offline)
- [ ] Lista de leads atribuídos
- [ ] Botão para iniciar chamada
- [ ] Heartbeat automático (60s)
- [ ] Detalhes do lead
- [ ] Adicionar interações

### **Fase 3: Dashboard Manager** ✅
- [ ] Estatísticas em tempo real
- [ ] Lista de agentes online
- [ ] Monitoramento de status
- [ ] Lista de leads sem atribuição

### **Fase 4: WebSocket** 🔄 (Futuro)
- [ ] Implementar servidor WebSocket no backend
- [ ] Conectar cliente WebSocket no frontend
- [ ] Notificações em tempo real
- [ ] Atualização automática de dashboards

### **Fase 5: VoIP Integration** 🔮 (Futuro)
- [ ] Integrar API de VoIP (Twilio/Plivo)
- [ ] Soft phone no navegador
- [ ] Gravação de chamadas
- [ ] Histórico de chamadas

---

## 🚀 Como Começar

### **1. Certifique-se que o backend está rodando**
```bash
cd D:\Projetos WEB\SISTEMA-CAP-V2-GLOBAL-CORE-BACK
npm run dev
```

### **2. Acesse a documentação da API**
```
http://localhost:3000/api-docs
```

### **3. Teste os endpoints via Postman**
Importe a collection: `postman-collection-redis-tests.json`

### **4. Crie o projeto frontend**
```bash
# React
npx create-react-app sistema-cap-frontend
cd sistema-cap-frontend
npm install axios socket.io-client react-router-dom

# ou Vue
npm create vue@latest sistema-cap-frontend
cd sistema-cap-frontend
npm install axios socket.io-client vue-router

# ou Angular
ng new sistema-cap-frontend
cd sistema-cap-frontend
npm install axios socket.io-client
```

### **5. Configure as variáveis de ambiente**
```javascript
// .env
REACT_APP_API_URL=http://localhost:3000/api/v1
REACT_APP_WS_URL=http://localhost:3000
```

### **6. Implemente seguindo os exemplos acima!**

---

## 📞 Suporte

- **Documentação da API**: http://localhost:3000/api-docs
- **Arquivo de testes**: `TESTES-REDIS-AGENT-STATUS.md`
- **Postman Collection**: `postman-collection-redis-tests.json`

---

## 🎉 Próximos Passos Recomendados

1. ✅ **Implementar tela de login** (mais simples)
2. ✅ **Implementar dashboard do agente** (core do sistema)
3. ✅ **Adicionar controle de status** (Redis integration)
4. ✅ **Implementar dashboard do manager** (monitoramento)
5. 🔄 **Adicionar WebSocket** (notificações em tempo real)
6. 🔮 **Integrar VoIP** (chamadas automáticas)

**Boa sorte com o desenvolvimento do frontend! 🚀**
