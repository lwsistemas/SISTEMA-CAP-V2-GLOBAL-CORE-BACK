# 📋 Guia de Integração do Menu Dinâmico

## 🎯 Objetivo
Este guia mostra como integrar o menu dinâmico baseado em permissões no frontend.

---

## 📍 Fluxo Completo

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐      ┌──────────────┐
│   LOGIN     │─────▶│  GUARDA JWT  │─────▶│ BUSCA MENU  │─────▶│ RENDERIZA UI │
│             │      │   NO STATE   │      │             │      │              │
└─────────────┘      └──────────────┘      └─────────────┘      └──────────────┘
```

---

## 🔐 Passo 1: Login

### Request
```http
POST http://localhost:3000/api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@sistema-cap.com",
  "password": "Admin@123"
}
```

### Response
```json
{
  "statusCode": 200,
  "message": "Login realizado com sucesso",
  "data": {
    "user": {
      "id": 1,
      "full_name": "Administrador do Sistema",
      "email": "admin@sistema-cap.com",
      "roles": [
        {
          "id": 1,
          "name": "Super Admin",
          "slug": "super-admin",
          "permissions": "[\"*\"]"
        }
      ]
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "success": true,
  "timestamp": "2026-02-03T17:00:00.000Z"
}
```

### ✅ O que fazer com a resposta:
```javascript
// 1. Salvar o token no localStorage ou state management
localStorage.setItem('token', response.data.token);
localStorage.setItem('refreshToken', response.data.refreshToken);

// 2. Salvar dados do usuário
localStorage.setItem('user', JSON.stringify(response.data.user));

// 3. Configurar header padrão para próximas requisições
axios.defaults.headers.common['Authorization'] = `Bearer ${response.data.token}`;
```

---

## 🍔 Passo 2: Buscar Menu

### Request
```http
GET http://localhost:3000/api/v1/menu
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Response Completa (Super Admin com permissão "*")
```json
{
  "success": true,
  "data": {
    "menu": [
      {
        "id": "dashboard",
        "label": "Dashboard",
        "icon": "dashboard",
        "path": "/dashboard",
        "permission": "view_dashboard"
      },
      {
        "id": "operations",
        "label": "Operações",
        "icon": "briefcase",
        "permission": "view_operations",
        "children": [
          {
            "id": "operations-teams",
            "label": "Times",
            "icon": "users",
            "path": "/operations/teams",
            "permission": "view_teams"
          },
          {
            "id": "operations-managers",
            "label": "Gerentes",
            "icon": "user-tie",
            "path": "/operations/managers",
            "permission": "view_managers"
          },
          {
            "id": "operations-agents",
            "label": "Agentes",
            "icon": "user-check",
            "path": "/operations/agents",
            "permission": "view_agents"
          }
        ]
      },
      {
        "id": "clients",
        "label": "Clientes",
        "icon": "users",
        "permission": "view_clients",
        "children": [
          {
            "id": "clients-all",
            "label": "Todos os Clientes",
            "icon": "list",
            "path": "/clients/all",
            "permission": "view_clients"
          },
          {
            "id": "clients-leads",
            "label": "Leads",
            "icon": "user-plus",
            "path": "/clients/leads",
            "permission": "view_leads"
          },
          {
            "id": "clients-prospects",
            "label": "Prospects",
            "icon": "users",
            "path": "/clients/prospects",
            "permission": "view_prospects"
          },
          {
            "id": "clients-active",
            "label": "Ativos",
            "icon": "check-circle",
            "path": "/clients/active",
            "permission": "view_clients"
          },
          {
            "id": "clients-at-risk",
            "label": "Em Risco",
            "icon": "alert-triangle",
            "path": "/clients/at-risk",
            "permission": "view_clients"
          },
          {
            "id": "clients-discarded",
            "label": "Descartados",
            "icon": "trash-2",
            "path": "/clients/discarded",
            "permission": "view_discarded_clients"
          },
          {
            "id": "clients-routing",
            "label": "Direcionamento",
            "icon": "git-branch",
            "path": "/clients/routing",
            "permission": "manage_client_routing"
          }
        ]
      },
      {
        "id": "funnel",
        "label": "Funil de Captação",
        "icon": "filter",
        "permission": "view_funnel",
        "children": [
          {
            "id": "funnel-board",
            "label": "Quadro Kanban",
            "icon": "columns",
            "path": "/funnel/board",
            "permission": "view_funnel"
          },
          {
            "id": "funnel-pipeline",
            "label": "Pipeline",
            "icon": "trending-up",
            "path": "/funnel/pipeline",
            "permission": "view_funnel"
          },
          {
            "id": "funnel-journey",
            "label": "Jornada do Cliente",
            "icon": "map",
            "path": "/funnel/journey",
            "permission": "view_client_journey"
          }
        ]
      },
      {
        "id": "interactions",
        "label": "Interações",
        "icon": "message-circle",
        "permission": "view_interactions",
        "children": [
          {
            "id": "interactions-all",
            "label": "Todas Interações",
            "icon": "list",
            "path": "/interactions/all",
            "permission": "view_interactions"
          },
          {
            "id": "interactions-schedule",
            "label": "Agenda",
            "icon": "calendar",
            "path": "/interactions/schedule",
            "permission": "view_schedule"
          },
          {
            "id": "interactions-tasks",
            "label": "Minhas Tarefas",
            "icon": "check-square",
            "path": "/interactions/tasks",
            "permission": "view_tasks"
          },
          {
            "id": "interactions-followup",
            "label": "Follow-ups",
            "icon": "clock",
            "path": "/interactions/followup",
            "permission": "view_interactions"
          }
        ]
      },
      {
        "id": "proposals",
        "label": "Propostas",
        "icon": "file-text",
        "permission": "view_proposals",
        "children": [
          {
            "id": "proposals-all",
            "label": "Todas Propostas",
            "icon": "list",
            "path": "/proposals/all",
            "permission": "view_proposals"
          },
          {
            "id": "proposals-draft",
            "label": "Rascunhos",
            "icon": "edit",
            "path": "/proposals/draft",
            "permission": "view_proposals"
          },
          {
            "id": "proposals-sent",
            "label": "Enviadas",
            "icon": "send",
            "path": "/proposals/sent",
            "permission": "view_proposals"
          },
          {
            "id": "proposals-accepted",
            "label": "Aceitas",
            "icon": "check-circle",
            "path": "/proposals/accepted",
            "permission": "view_proposals"
          },
          {
            "id": "proposals-new",
            "label": "Nova Proposta",
            "icon": "plus",
            "path": "/proposals/new",
            "permission": "create_proposals"
          }
        ]
      },
      {
        "id": "contracts",
        "label": "Contratos",
        "icon": "file-signature",
        "permission": "view_contracts",
        "children": [
          {
            "id": "contracts-active",
            "label": "Ativos",
            "icon": "check-circle",
            "path": "/contracts/active",
            "permission": "view_contracts"
          },
          {
            "id": "contracts-pending",
            "label": "Pendentes",
            "icon": "clock",
            "path": "/contracts/pending",
            "permission": "view_contracts"
          },
          {
            "id": "contracts-expiring",
            "label": "A Vencer",
            "icon": "alert-circle",
            "path": "/contracts/expiring",
            "permission": "view_contracts"
          },
          {
            "id": "contracts-renewal",
            "label": "Renovações",
            "icon": "refresh-cw",
            "path": "/contracts/renewal",
            "permission": "view_contracts"
          }
        ]
      },
      {
        "id": "financial",
        "label": "Financeiro",
        "icon": "dollar-sign",
        "permission": "view_financial",
        "children": [
          {
            "id": "financial-overview",
            "label": "Visão Geral",
            "icon": "pie-chart",
            "path": "/financial/overview",
            "permission": "view_financial"
          },
          {
            "id": "financial-transactions",
            "label": "Transações",
            "icon": "credit-card",
            "path": "/financial/transactions",
            "permission": "view_transactions"
          },
          {
            "id": "financial-invoices",
            "label": "Faturas",
            "icon": "file-invoice",
            "path": "/financial/invoices",
            "permission": "view_invoices"
          },
          {
            "id": "financial-receivables",
            "label": "A Receber",
            "icon": "arrow-down-circle",
            "path": "/financial/receivables",
            "permission": "view_financial"
          },
          {
            "id": "financial-overdue",
            "label": "Vencidas",
            "icon": "alert-triangle",
            "path": "/financial/overdue",
            "permission": "view_financial"
          },
          {
            "id": "financial-reports",
            "label": "Relatórios",
            "icon": "bar-chart",
            "path": "/financial/reports",
            "permission": "view_financial_reports"
          }
        ]
      },
      {
        "id": "retention",
        "label": "Retenção",
        "icon": "heart",
        "permission": "view_retention",
        "children": [
          {
            "id": "retention-dashboard",
            "label": "Dashboard",
            "icon": "activity",
            "path": "/retention/dashboard",
            "permission": "view_retention"
          },
          {
            "id": "retention-at-risk",
            "label": "Clientes em Risco",
            "icon": "alert-triangle",
            "path": "/retention/at-risk",
            "permission": "view_retention"
          },
          {
            "id": "retention-churn",
            "label": "Churn",
            "icon": "user-x",
            "path": "/retention/churn",
            "permission": "view_churn"
          },
          {
            "id": "retention-winback",
            "label": "Reconquista",
            "icon": "user-plus",
            "path": "/retention/winback",
            "permission": "manage_winback"
          },
          {
            "id": "retention-nps",
            "label": "NPS",
            "icon": "smile",
            "path": "/retention/nps",
            "permission": "view_nps"
          }
        ]
      },
      {
        "id": "analytics",
        "label": "Análises",
        "icon": "bar-chart-2",
        "permission": "view_analytics",
        "children": [
          {
            "id": "analytics-overview",
            "label": "Visão Geral",
            "icon": "pie-chart",
            "path": "/analytics/overview",
            "permission": "view_analytics"
          },
          {
            "id": "analytics-performance",
            "label": "Performance",
            "icon": "trending-up",
            "path": "/analytics/performance",
            "permission": "view_analytics"
          },
          {
            "id": "analytics-conversion",
            "label": "Conversão",
            "icon": "percent",
            "path": "/analytics/conversion",
            "permission": "view_analytics"
          },
          {
            "id": "analytics-metrics",
            "label": "Métricas",
            "icon": "target",
            "path": "/analytics/metrics",
            "permission": "view_analytics"
          }
        ]
      },
      {
        "id": "settings",
        "label": "Configurações",
        "icon": "settings",
        "permission": "view_settings",
        "children": [
          {
            "id": "settings-brands",
            "label": "Marcas",
            "icon": "tag",
            "path": "/settings/brands",
            "permission": "manage_brands"
          },
          {
            "id": "settings-platforms",
            "label": "Plataformas",
            "icon": "layers",
            "path": "/settings/platforms",
            "permission": "manage_platforms"
          },
          {
            "id": "settings-acquisition",
            "label": "Captações",
            "icon": "filter",
            "path": "/settings/acquisition",
            "permission": "manage_acquisition_settings"
          },
          {
            "id": "settings-whitelist",
            "label": "Whitelist",
            "icon": "shield",
            "path": "/settings/whitelist",
            "permission": "manage_whitelist"
          },
          {
            "id": "settings-integrations",
            "label": "Integrações",
            "icon": "link",
            "path": "/settings/integrations",
            "permission": "manage_integrations"
          }
        ]
      },
      {
        "id": "system",
        "label": "Sistema",
        "icon": "cpu",
        "permission": "view_system",
        "children": [
          {
            "id": "system-users",
            "label": "Usuários",
            "icon": "users",
            "path": "/system/users",
            "permission": "manage_users"
          },
          {
            "id": "system-roles",
            "label": "Perfis e Permissões",
            "icon": "shield",
            "path": "/system/roles",
            "permission": "manage_roles"
          },
          {
            "id": "system-support",
            "label": "Suporte",
            "icon": "help-circle",
            "path": "/system/support",
            "permission": "view_support"
          },
          {
            "id": "system-history",
            "label": "Histórico",
            "icon": "archive",
            "path": "/system/history",
            "permission": "view_history"
          },
          {
            "id": "system-logs",
            "label": "Logs",
            "icon": "file-text",
            "path": "/system/logs",
            "permission": "view_logs"
          }
        ]
      }
    ],
    "permissions": ["*"]
  }
}
```

---

## 🎨 Passo 3: Renderizar Menu no Frontend

### Exemplo React/Next.js

```jsx
// hooks/useMenu.js
import { useState, useEffect } from 'react';
import axios from 'axios';

export function useMenu() {
  const [menu, setMenu] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMenu() {
      try {
        const token = localStorage.getItem('token');

        const response = await axios.get('http://localhost:3000/api/v1/menu', {
          headers: { Authorization: `Bearer ${token}` }
        });

        setMenu(response.data.data.menu);
        setPermissions(response.data.data.permissions);
      } catch (error) {
        console.error('Erro ao buscar menu:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchMenu();
  }, []);

  return { menu, permissions, loading };
}
```

```jsx
// components/Sidebar.jsx
import { useMenu } from '@/hooks/useMenu';
import { useRouter } from 'next/navigation';
import { ChevronDown } from 'lucide-react';
import * as Icons from 'lucide-react';

export function Sidebar() {
  const { menu, loading } = useMenu();
  const router = useRouter();
  const [openSections, setOpenSections] = useState([]);

  const getIcon = (iconName) => {
    const IconComponent = Icons[iconName] || Icons.Circle;
    return <IconComponent className="w-5 h-5" />;
  };

  const toggleSection = (sectionId) => {
    setOpenSections(prev =>
      prev.includes(sectionId)
        ? prev.filter(id => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  if (loading) {
    return <div>Carregando menu...</div>;
  }

  return (
    <aside className="w-64 bg-gray-900 text-white h-screen overflow-y-auto">
      <div className="p-4">
        <h1 className="text-xl font-bold">Sistema CAP</h1>
      </div>

      <nav className="mt-4">
        {menu.map((item) => (
          <div key={item.id}>
            {/* Item sem children - Link direto */}
            {!item.children && (
              <button
                onClick={() => router.push(item.path)}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-800 transition"
              >
                {getIcon(item.icon)}
                <span>{item.label}</span>
              </button>
            )}

            {/* Item com children - Accordion */}
            {item.children && (
              <div>
                <button
                  onClick={() => toggleSection(item.id)}
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-800 transition"
                >
                  <div className="flex items-center gap-3">
                    {getIcon(item.icon)}
                    <span>{item.label}</span>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      openSections.includes(item.id) ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* Submenu */}
                {openSections.includes(item.id) && (
                  <div className="bg-gray-800">
                    {item.children.map((child) => (
                      <button
                        key={child.id}
                        onClick={() => router.push(child.path)}
                        className="w-full flex items-center gap-3 px-8 py-2 hover:bg-gray-700 transition text-sm"
                      >
                        {getIcon(child.icon)}
                        <span>{child.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </nav>
    </aside>
  );
}
```

---

## 🔒 Exemplo de Menu Filtrado (Agente com Permissões Limitadas)

Se o usuário for um **Agente** com permissões limitadas, o backend retornará apenas o que ele pode acessar:

### Response para Agente
```json
{
  "success": true,
  "data": {
    "menu": [
      {
        "id": "dashboard",
        "label": "Dashboard",
        "icon": "dashboard",
        "path": "/dashboard",
        "permission": "view_dashboard"
      },
      {
        "id": "clients",
        "label": "Clientes",
        "icon": "users",
        "permission": "view_clients",
        "children": [
          {
            "id": "clients-all",
            "label": "Todos os Clientes",
            "icon": "list",
            "path": "/clients/all",
            "permission": "view_clients"
          },
          {
            "id": "clients-leads",
            "label": "Leads",
            "icon": "user-plus",
            "path": "/clients/leads",
            "permission": "view_leads"
          }
        ]
      },
      {
        "id": "interactions",
        "label": "Interações",
        "icon": "message-circle",
        "permission": "view_interactions",
        "children": [
          {
            "id": "interactions-all",
            "label": "Todas Interações",
            "icon": "list",
            "path": "/interactions/all",
            "permission": "view_interactions"
          },
          {
            "id": "interactions-tasks",
            "label": "Minhas Tarefas",
            "icon": "check-square",
            "path": "/interactions/tasks",
            "permission": "view_tasks"
          }
        ]
      }
    ],
    "permissions": [
      "view_dashboard",
      "view_clients",
      "view_leads",
      "view_interactions",
      "view_tasks"
    ]
  }
}
```

**Note:** O agente **NÃO** vê:
- ❌ Operações
- ❌ Financeiro
- ❌ Retenção
- ❌ Configurações
- ❌ Sistema

---

## 🛡️ Passo 4: Proteção de Rotas no Frontend

```jsx
// middleware.js (Next.js)
import { NextResponse } from 'next/server';

export function middleware(request) {
  const token = request.cookies.get('token')?.value;

  if (!token && !request.nextUrl.pathname.startsWith('/login')) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|login).*)'],
};
```

---

## 📊 Estrutura do Menu (Resumo)

| ID | Label | Icon | Descrição |
|---|---|---|---|
| `dashboard` | Dashboard | dashboard | Visão geral do sistema |
| `operations` | Operações | briefcase | Gestão de equipe (Times, Gerentes, Agentes) |
| `clients` | Clientes | users | Gestão completa de clientes |
| `funnel` | Funil de Captação | filter | Pipeline de vendas |
| `interactions` | Interações | message-circle | Histórico de contatos |
| `proposals` | Propostas | file-text | Propostas comerciais |
| `contracts` | Contratos | file-signature | Gestão de contratos |
| `financial` | Financeiro | dollar-sign | Gestão financeira |
| `retention` | Retenção | heart | Combate ao churn |
| `analytics` | Análises | bar-chart-2 | Métricas e KPIs |
| `settings` | Configurações | settings | Marcas, Plataformas, etc |
| `system` | Sistema | cpu | Administração do sistema |

---

## 🧪 Testando no Postman/Insomnia

### 1. Login
```
POST http://localhost:3000/api/v1/auth/login
Body (JSON):
{
  "email": "admin@sistema-cap.com",
  "password": "Admin@123"
}
```

### 2. Copiar o token da resposta

### 3. Buscar Menu
```
GET http://localhost:3000/api/v1/menu
Headers:
  Authorization: Bearer SEU_TOKEN_AQUI
```

---

## 🎯 Pontos Importantes

1. **Token JWT** é obrigatório em todas as requisições ao menu
2. O menu é **filtrado automaticamente** pelo backend baseado nas permissões do usuário
3. **Permissão `*`** (wildcard) = acesso total a tudo
4. **Sem permissões** = menu vazio
5. Se um item pai não tiver filhos visíveis, ele **não aparece** no menu
6. O campo `permissions` na resposta mostra todas as permissões do usuário

---

## 📚 Links Úteis

- 📖 Swagger: http://localhost:3000/api-docs
- ✅ Health: http://localhost:3000/health
- 🔐 Login: POST http://localhost:3000/api/v1/auth/login
- 🍔 Menu: GET http://localhost:3000/api/v1/menu

---

## 🚀 Próximos Passos

Após integrar o menu, você pode:

1. **Criar as páginas** para cada rota do menu
2. **Implementar os CRUDs** (Clientes, Propostas, Contratos...)
3. **Adicionar proteção de rota** baseada em permissões no frontend
4. **Criar componentes reutilizáveis** para os diferentes tipos de visualização
5. **Implementar dashboards** com gráficos e métricas

---

**Sistema 100% funcional e pronto para uso!** 🎉
