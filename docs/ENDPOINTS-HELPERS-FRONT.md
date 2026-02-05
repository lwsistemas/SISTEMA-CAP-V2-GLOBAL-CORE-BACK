# 🔧 Endpoints Auxiliares para Frontend

Data: 03/02/2026

## 📋 Endpoints Helpers

### **1. Listar Times (Dropdown)**
```http
GET /api/v1/helpers/teams/dropdown
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Time Vendas SP",
      "status": "active"
    },
    {
      "id": 2,
      "name": "Time Vendas RJ",
      "status": "active"
    }
  ]
}
```

**Uso no Front:**
```jsx
// Agents.page.jsx ou Teams.page.jsx
const [teams, setTeams] = useState([])

useEffect(() => {
  fetch('/api/v1/helpers/teams/dropdown', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  .then(r => r.json())
  .then(data => setTeams(data.data))
}, [])

// No form:
<select value={formData.team_id} onChange={...}>
  <option value="">Selecione um time</option>
  {teams.map(team => (
    <option key={team.id} value={team.id}>{team.name}</option>
  ))}
</select>
```

---

### **2. Listar Managers (Dropdown)**
```http
GET /api/v1/helpers/managers/dropdown
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 3,
      "full_name": "Maria Santos",
      "email": "manager@demo.com"
    },
    {
      "id": 7,
      "full_name": "Carlos Ferreira",
      "email": "carlos.manager@demo.com"
    }
  ]
}
```

**Uso no Front:**
```jsx
// Teams.page.jsx - ao criar/editar time
const [managers, setManagers] = useState([])

useEffect(() => {
  fetch('/api/v1/helpers/managers/dropdown', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  .then(r => r.json())
  .then(data => setManagers(data.data))
}, [])

// No form:
<select value={formData.manager_id} onChange={...}>
  <option value="">Selecione um manager</option>
  {managers.map(manager => (
    <option key={manager.id} value={manager.id}>
      {manager.full_name} ({manager.email})
    </option>
  ))}
</select>
```

---

### **3. Listar Usuários Disponíveis para Role**
```http
GET /api/v1/helpers/users/available?role=manager
GET /api/v1/helpers/users/available?role=agent
Authorization: Bearer {token}
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 5,
      "full_name": "João Silva",
      "email": "joao@email.com"
    },
    {
      "id": 8,
      "full_name": "Ana Costa",
      "email": "ana@email.com"
    }
  ]
}
```

**Uso no Front:**
```jsx
// Managers.page.jsx - ao promover usuário a manager
const [availableUsers, setAvailableUsers] = useState([])

useEffect(() => {
  fetch('/api/v1/helpers/users/available?role=manager', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  .then(r => r.json())
  .then(data => setAvailableUsers(data.data))
}, [])

// No form:
<select value={formData.userId} onChange={...}>
  <option value="">Selecione um usuário</option>
  {availableUsers.map(user => (
    <option key={user.id} value={user.id}>
      {user.full_name} ({user.email})
    </option>
  ))}
</select>
```

---

## 🎯 Ajustes Recomendados no Frontend

### **Agents.page.jsx:**

**ANTES (linha 342-349):**
```jsx
<label>Time ID</label>
<input
  type="number"
  value={formData.team_id}
  onChange={(e) => setFormData({ ...formData, team_id: e.target.value })}
/>
```

**DEPOIS:**
```jsx
const [teams, setTeams] = useState([])

useEffect(() => {
  // Carregar times
  fetch('/api/v1/helpers/teams/dropdown', {
    headers: { 'Authorization': `Bearer ${localStorage.getItem('auth_token')}` }
  })
  .then(r => r.json())
  .then(data => setTeams(data.data || []))
}, [])

// No JSX:
<label>Time</label>
<select
  value={formData.team_id}
  onChange={(e) => setFormData({ ...formData, team_id: e.target.value })}
  className="..."
>
  <option value="">Sem time</option>
  {teams.map(team => (
    <option key={team.id} value={team.id}>{team.name}</option>
  ))}
</select>
```

---

### **Agents.page.jsx - Exibir nome do time na tabela:**

**ANTES (linha 240):**
```jsx
<td>{agent.team_id || '-'}</td>
```

**DEPOIS:**
```jsx
<td>{agent.team?.name || 'Sem time'}</td>
```

> **Nota:** O backend JÁ retorna `agent.team` com `{ id, name, status }` no GET `/api/v1/agents`

---

### **Managers.page.jsx:**

**Adicionar campo para vincular times:**

```jsx
const [teams, setTeams] = useState([])
const [formData, setFormData] = useState({
  full_name: '',
  email: '',
  phone: '',
  cpf: '',
  status: 'active',
  teams: [] // Array de team IDs
})

// No form (antes do botão Salvar):
<div>
  <label className={`block text-sm font-medium mb-1 ${theme === 'dark' ? 'text-slate-300' : 'text-gray-700'}`}>
    Times
  </label>
  <select
    multiple
    value={formData.teams}
    onChange={(e) => {
      const selected = Array.from(e.target.selectedOptions, option => parseInt(option.value))
      setFormData({ ...formData, teams: selected })
    }}
    className={`w-full px-3 py-2 rounded-lg border ${theme === 'dark' ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-gray-300 text-gray-900'}`}
    size="4"
  >
    {teams.map(team => (
      <option key={team.id} value={team.id}>{team.name}</option>
    ))}
  </select>
  <p className="text-xs text-slate-400 mt-1">Segure Ctrl/Cmd para selecionar múltiplos</p>
</div>
```

---

## ✅ Checklist Frontend

- [ ] **Agents.page.jsx:** Trocar input `team_id` por SELECT com `/helpers/teams/dropdown`
- [ ] **Agents.page.jsx:** Exibir `agent.team.name` na tabela ao invés de `agent.team_id`
- [ ] **Managers.page.jsx:** Adicionar campo múltiplo para vincular times
- [ ] **Teams.page.jsx:** Usar `/helpers/managers/dropdown` no campo `manager_id`

---

## 🚀 Próximos Passos (Opcional)

1. Criar endpoint para vincular/desvincular Manager de Times
2. Criar endpoint para mover Agent entre Times
3. Adicionar validação: Manager não pode ser excluído se tiver times ativos
4. Adicionar validação: Agent não pode ter status inativo se tiver clientes ativos

---

**Última atualização:** 03/02/2026 21:00 BRT
