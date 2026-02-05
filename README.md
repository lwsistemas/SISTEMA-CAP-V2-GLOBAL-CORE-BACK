# Sistema CAP V2 - Backend (Global Core)

Backend de nível industrial para o Sistema CAP V2, construído com Node.js, Express e Sequelize.

## 📋 Índice

- [Tecnologias](#-tecnologias)
- [Arquitetura](#-arquitetura)
- [Estrutura de Pastas](#-estrutura-de-pastas)
- [Instalação](#-instalação)
- [Configuração](#-configuração)
- [Módulos Implementados](#-módulos-implementados)
- [Sistema RBAC](#-sistema-rbac)
- [Guia para Novos Controllers](#-guia-para-novos-controllers)
- [API Documentation](#-api-documentation)
- [Padrões de Código](#-padrões-de-código)

---

## 🚀 Tecnologias

- **Node.js** >= 18.0.0
- **Express** 4.18.2 - Framework web
- **Sequelize** 6.35.2 - ORM para MySQL
- **MySQL** 8.0+ - Banco de dados relacional
- **JWT** - Autenticação e autorização
- **Bull** - Gerenciamento de filas
- **Redis** - Cache e filas
- **Winston** - Sistema de logs
- **Swagger** - Documentação de API
- **Jest** - Testes unitários e integração

---

## 🏗️ Arquitetura

O sistema segue uma arquitetura em camadas (Layered Architecture):

```
┌─────────────────────────────────────┐
│         Router Layer                │  ← Rotas e documentação Swagger
├─────────────────────────────────────┤
│       Middleware Layer              │  ← Auth, RBAC, Hierarchy, Validation
├─────────────────────────────────────┤
│       Controller Layer              │  ← Handlers de requisições HTTP
├─────────────────────────────────────┤
│        Service Layer                │  ← Lógica de negócio
├─────────────────────────────────────┤
│      Repository Layer               │  ← Acesso a dados (Sequelize)
├─────────────────────────────────────┤
│         Model Layer                 │  ← Definições de modelos
└─────────────────────────────────────┘
```

### Princípios Arquiteturais

1. **Separação de Responsabilidades**: Cada camada tem uma responsabilidade única e bem definida
2. **Dependency Injection**: Services recebem repositories como dependências
3. **Repository Pattern**: Abstração do acesso a dados
4. **Service Layer**: Toda lógica de negócio centralizada
5. **Error Handling**: Tratamento centralizado de erros
6. **Async/Await**: Todas operações assíncronas usam async/await
7. **ES6 Modules**: Import/export em vez de require

---

## 📁 Estrutura de Pastas

```
src/
├── app.js                      # Configuração do Express
├── Config/                     # Configurações gerais
│   ├── database.js             # Configuração do Sequelize
│   ├── logger.js               # Configuração do Winston
│   ├── redis.js                # Configuração do Redis
│   └── swagger.js              # Configuração do Swagger
├── constants/                  # Constantes da aplicação
│   ├── permissions.js          # Definições de permissões RBAC
│   └── roles.js                # Definições de roles
├── context/                    # Contextos (AsyncLocalStorage)
│   └── RequestContext.js       # Context para requisições
├── Controller/                 # Controllers (REST handlers)
│   ├── AgentController.js
│   ├── AuthController.js
│   ├── ClientController.js
│   ├── CompanyController.js
│   ├── DashboardController.js
│   ├── FirstAccessController.js
│   ├── ManagerController.js
│   ├── MenuController.js
│   ├── TeamController.js
│   └── UserController.js
├── database/                   # Database setup
│   ├── index.js                # Inicialização do Sequelize
│   ├── config/
│   │   └── config.js           # Configuração de ambientes
│   ├── migrations/             # Migrations do Sequelize
│   └── seeders/                # Seeders (dados iniciais)
├── dto/                        # Data Transfer Objects
│   ├── ApiResponse.js          # Resposta padronizada da API
│   └── PaginationDto.js        # DTO de paginação
├── Engine/                     # Engines (Bull queues)
│   ├── EmailQueue.js
│   └── NotificationQueue.js
├── exceptions/                 # Custom exceptions
│   ├── ApiError.js
│   ├── BadRequestError.js
│   ├── ConflictError.js
│   ├── ForbiddenError.js
│   ├── NotFoundError.js
│   ├── UnauthorizedError.js
│   └── ValidationError.js
├── Middleware/                 # Middlewares
│   ├── asyncHandler.js         # Wrapper para async functions
│   ├── auth.middleware.js      # Autenticação JWT + Authorization
│   ├── error.middleware.js     # Tratamento de erros
│   ├── hierarchy.middleware.js # Controle hierárquico
│   ├── logger.middleware.js    # Log de requisições
│   ├── notFound.middleware.js  # Handler 404
│   ├── rateLimiter.middleware.js
│   ├── security.middleware.js  # Helmet, CORS, etc
│   └── validator.middleware.js # Validação com Joi
├── Model/                      # Models do Sequelize
│   ├── AgentModel.js
│   ├── ClientInteractionModel.js
│   ├── ClientJourneyModel.js
│   ├── ClientModel.js
│   ├── ClientScoreModel.js
│   ├── CompanyModel.js
│   ├── CompanySettingsModel.js
│   ├── ContractModel.js
│   ├── FirstAccessModel.js
│   ├── ManagerModel.js
│   ├── MenuItemModel.js
│   ├── PermissionModel.js
│   ├── ProposalModel.js
│   ├── RoleModel.js
│   ├── RolePermissionModel.js
│   ├── TeamModel.js
│   ├── TransactionModel.js
│   ├── UserModel.js
│   └── UserRoleModel.js
├── Providers/                  # Providers externos
│   ├── EmailProvider.js
│   └── StorageProvider.js
├── Repositories/               # Repositories (Data Access)
│   ├── AgentRepository.js
│   ├── ClientRepository.js
│   ├── CompanyRepository.js
│   ├── FirstAccessRepository.js
│   ├── ManagerRepository.js
│   ├── MenuRepository.js
│   ├── PermissionRepository.js
│   ├── RoleRepository.js
│   ├── TeamRepository.js
│   └── UserRepository.js
├── Router/                     # Rotas
│   ├── index.js                # Router principal
│   ├── agents.routes.js
│   ├── auth.routes.js
│   ├── clients.routes.js
│   ├── company.routes.js
│   ├── dashboard.routes.js
│   ├── firstAccess.routes.js
│   ├── health.routes.js
│   ├── helpers.routes.js
│   ├── managers.routes.js
│   ├── menu.routes.js
│   ├── teams.routes.js
│   └── user.routes.js
├── Service/                    # Services (Business Logic)
│   ├── AgentService.js
│   ├── AuthService.js
│   ├── ClientService.js
│   ├── CompanyService.js
│   ├── CompanySettingsService.js
│   ├── DashboardService.js
│   ├── FirstAccessService.js
│   ├── ManagerService.js
│   ├── MenuService.js
│   ├── PermissionService.js
│   ├── RoleService.js
│   ├── TeamService.js
│   ├── UserService.js
│   └── WhatsAppService.js
├── templates/                  # Templates (emails, PDFs)
│   └── emails/
├── utils/                      # Utilitários
│   ├── asyncHandler.js
│   ├── generateToken.js
│   ├── hashPassword.js
│   └── validators.js
└── validators/                 # Schemas Joi
    ├── authValidator.js
    ├── clientValidator.js
    ├── companyValidator.js
    ├── userValidator.js
    └── ...
```

---

## 📦 Instalação

### Pré-requisitos

- Node.js >= 18.0.0
- MySQL 8.0+
- Redis (opcional, para filas)

### Passos

```bash
# Clone o repositório
git clone <repository-url>
cd SISTEMA-CAP-V2-GLOBAL-CORE-BACK

# Instale as dependências
npm install

# Configure o arquivo .env
cp .env.example .env
# Edite o .env com suas configurações

# Execute as migrations
npx sequelize-cli db:migrate

# Execute os seeders (opcional)
npx sequelize-cli db:seed:all

# Inicie o servidor
npm run dev
```

---

## ⚙️ Configuração

### Arquivo `.env`

```env
# Application
NODE_ENV=development
PORT=3000
APP_NAME=Sistema CAP V2 - Backend

# Database MySQL
DB_HOST=localhost
DB_PORT=3306
DB_NAME=sistema_cap_dev
DB_USER=root
DB_PASSWORD=
DB_LOGGING=false

# Security
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=24h

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=10000  # Aumente para evitar 429 durante testes

# CORS
CORS_ORIGIN=http://localhost:3001

# Logging
LOG_LEVEL=info

# Redis (OBRIGATÓRIO para Lead Distribution)
REDIS_HOST=172.16.6.1  # Use IP em vez de hostname para evitar problemas IPv6
REDIS_PORT=6379
REDIS_PASSWORD=

# Email (opcional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=noreply@sistemacap.com

# WhatsApp - UltraMsg API
ULTRAMSG_INSTANCE_ID=
ULTRAMSG_TOKEN=
```

### ⚠️ Troubleshooting Redis

Se estiver tendo problemas com Redis tentando conectar em `::1:6379` (IPv6) em vez do IP configurado:

1. Certifique-se que o `.env` está sendo lido corretamente
2. Use IP explícito (ex: `127.0.0.1` ou `172.16.6.1`) em vez de `localhost`
3. O `RedisService.js` está configurado com `family: 4` para forçar IPv4

---

## 📚 Módulos Implementados

### 1. **Autenticação e Autorização**
- Login com email/senha
- JWT tokens com refresh
- Sistema RBAC (Role-Based Access Control)
- Middleware de hierarquia (Admin > Manager > Agent)
- First Access (primeiro acesso com token via WhatsApp)

### 2. **Gestão de Usuários**
- CRUD completo de usuários
- Perfis: Admin, Manager, Agent
- Soft delete (paranoid mode)
- Filtros hierárquicos
- Busca por nome/email

### 3. **Gestão de Times**
- CRUD de times
- Atribuição de managers
- Atribuição de agentes
- Estatísticas por time

### 4. **Gestão de Managers**
- CRUD de managers
- Associação com times
- Visão de agentes do time
- Dashboard com métricas

### 5. **Gestão de Agentes**
- CRUD de agentes
- Associação com times
- Atribuição de clientes
- Métricas de performance

### 6. **Gestão de Clientes** ⭐ **NOVO**
- CRUD completo de clientes
- Tipos: Pessoa Física / Jurídica
- Status lifecycle (lead → prospect → negotiation → customer → active → at_risk → inactive → churned → win_back → reactivated)
- **Sistema de Distribuição Automática de Leads** 🎯
  - Regras de distribuição configuráveis
  - Distribuição por prioridade, capacidade e performance
  - Balanceamento de carga entre agentes
  - Exclusão de leads já trabalhados
- **Lead Accept/Reject Flow** ✨
  - Agentes podem aceitar ou rejeitar leads atribuídos
  - Accept: muda status de "lead" → "active"
  - Reject: remove atribuição e redistribui automaticamente
  - Histórico completo de interações
- Atribuição de agentes
- Sistema de Journey (histórico de mudanças com stages)
- Scores de clientes (health, engagement, satisfaction, churn_risk, nps)
- Filtros avançados (status, tipo, agente, source, segment, busca, data)
- Importação em massa (bulk import)
- Estatísticas hierárquicas

### 7. **Sistema de Interações** 🎯 **NOVO**
- **CRUD Completo de Interações**
  - Tipos: `call`, `email`, `whatsapp`, `meeting`, `note`, `status_change`, `system`
  - Direção: `inbound`, `outbound`, `internal`
  - Resultados: `success`, `no_answer`, `scheduled`, `failed`, `pending`
- **Controle de Privacidade**
  - Interações públicas e privadas
  - Agentes veem apenas suas interações + públicas
  - Managers veem interações públicas do time
  - Admins veem tudo
- **Follow-ups Automáticos**
  - Agendar próximos contatos (`next_followup_at`)
  - Lista de follow-ups pendentes
  - Lembretes automáticos
- **Mudança de Status com Interação**
  - Endpoint dedicado: `POST /interactions/change-status`
  - Valida transições de status
  - Cria interação automática tipo `status_change`
  - Registra histórico completo
- **Jornada do Cliente**
  - Timeline cronológica completa
  - Todas interações em ordem
  - Estatísticas agregadas (duração, quantidade por tipo)
  - Endpoint: `GET /interactions/client/:id/journey`
- **Processamento Assíncrono (InteractionEngine)**
  - Jobs: `create-interaction`, `notify-status-change`, `schedule-followup`, `send-reminder`
  - Bull Queue (Redis) + MySQL fallback
  - Retry automático e Dead Letter Queue
  - Notificações para gerentes
- **Metadata Customizada (JSON)**
  - Campos personalizados por tipo de interação
  - Tags, recording URLs, anexos, etc
- **Validações de Transição de Status**
  - Fluxo: lead → contacted → qualified → proposal → negotiation → won → active
  - Prevenção de transições inválidas
- **API REST Completa**
  - 8 endpoints principais
  - Filtros avançados (tipo, cliente, período, resultado)
  - Paginação robusta
  - Documentação: `docs/INTERACTIONS-API.md`
  - Guia rápido: `docs/INTERACTIONS-QUICKSTART.md`
  - Collection Postman: `postman-collection-interactions.json`

### 8. **Menu Dinâmico**
- Menu baseado em permissões
- Estrutura hierárquica
- Cache de menu por usuário

### 9. **Empresa e Configurações**
- Cadastro único de empresa
- Configurações personalizadas
- Logo e identidade visual

### 10. **Dashboard**
- Métricas hierárquicas
- Visões por Admin/Manager/Agent
- Estatísticas em tempo real

---

## 🎯 Sistema de Distribuição de Leads

### Visão Geral

O sistema distribui automaticamente novos leads para agentes disponíveis baseado em regras configuráveis.

### Fluxo de Distribuição

```
Lead Criado (status: "lead")
    ↓
LeadDistributionService.distributeLeadToAgent()
    ↓
Busca Regra de Distribuição Ativa
    ↓
Busca Agentes Disponíveis (Redis)
    ↓
Filtra por:
    - Status "available" no Redis
    - Capacidade disponível
    - Não trabalhou este lead antes
    ↓
Calcula Score do Agente:
    - Performance (peso da regra)
    - Carga atual (leads ativos)
    - Prioridade
    ↓
Seleciona Melhor Agente
    ↓
Atribui Lead ao Agente
    ↓
Registra no ClientJourney
```

### Regras de Distribuição

Configuráveis na tabela `lead_distribution_rules`:

```javascript
{
  name: "Distribuição Padrão",
  is_active: true,
  priority: 1,
  distribution_type: "balanced",  // balanced | performance_based | round_robin
  max_leads_per_agent: 50,
  agent_availability_required: true,
  exclude_previously_assigned: true,
  performance_weight: 0.5,
  capacity_weight: 0.5,
  time_window_hours: 24
}
```

### Status de Agentes no Redis

Os agentes têm status em tempo real no Redis:

- `available` - Disponível para receber leads
- `busy` - Ocupado, não recebe novos leads
- `away` - Ausente
- `offline` - Desconectado

**Key Redis:** `agent:status:{agentId}` → `"available"`

### Endpoints

#### 1. Buscar Regras de Distribuição
```http
GET /api/v1/clients/lead-distribution-rules
Authorization: Bearer {token}
```

#### 2. Atualizar Status do Agente
```http
PATCH /api/v1/agents/me/status
Authorization: Bearer {token}
Content-Type: application/json

{
  "status": "available"  // available | busy | away | offline
}
```

### Lead Accept/Reject Flow

#### Accept Lead
```http
POST /api/v1/clients/:id/accept
Authorization: Bearer {token}
```

**O que acontece:**
1. Verifica se lead está atribuído ao agente autenticado
2. Verifica se status é "lead"
3. Muda status de "lead" → "active"
4. Registra interação no histórico
5. Cria registro no ClientJourney

**Response:**
```json
{
  "statusCode": 200,
  "message": "Lead aceito com sucesso! Cliente agora está ativo.",
  "data": {
    "id": 44,
    "status": "active",
    "assigned_agent_id": 123,
    ...
  }
}
```

#### Reject Lead
```http
POST /api/v1/clients/:id/reject
Authorization: Bearer {token}
Content-Type: application/json

{
  "reason": "Fora do perfil ideal"  // opcional
}
```

**O que acontece:**
1. Verifica se lead está atribuído ao agente autenticado
2. Verifica se status é "lead"
3. Remove atribuição (`assigned_agent_id = null`)
4. Registra interação com motivo da rejeição
5. Tenta redistribuir automaticamente para outro agente disponível
6. Se não houver agente disponível, lead volta ao pool

**Response:**
```json
{
  "statusCode": 200,
  "message": "Lead rejeitado. Será redistribuído para outro agente.",
  "data": {
    "id": 44,
    "status": "lead",
    "assigned_agent_id": null,
    ...
  }
}
```

### Mapeamento de Status → Journey Stage

O `ClientService` mapeia automaticamente os status do cliente para stages válidos do journey:

| Client Status | Journey Stage |
|--------------|---------------|
| lead | lead |
| prospect | prospect |
| negotiation | negotiation |
| customer | customer |
| **active** | **customer** |
| at_risk | churn_prevention |
| inactive | churn_prevention |
| churned | win_back |
| win_back | win_back |
| reactivated | retention |

Isso garante que o histórico do cliente seja registrado corretamente no `client_journey`.

---

## 🔐 Sistema RBAC

### Roles (Papéis)

```javascript
// src/constants/roles.js
export const ROLES = {
  ADMIN: 'admin',           // Acesso total ao sistema
  MANAGER: 'manager',       // Gerencia times e agentes
  AGENT: 'agent'            // Gerencia apenas seus clientes
};
```

### Permissions (Permissões)

```javascript
// src/constants/permissions.js
export const PERMISSIONS = {
  // Users
  VIEW_USERS: 'view_users',
  MANAGE_USERS: 'manage_users',
  DELETE_USERS: 'delete_users',

  // Roles & Permissions
  VIEW_ROLES: 'view_roles',
  MANAGE_ROLES: 'manage_roles',
  ASSIGN_PERMISSIONS: 'assign_permissions',

  // Teams
  VIEW_TEAMS: 'view_teams',
  MANAGE_TEAMS: 'manage_teams',

  // Managers
  VIEW_MANAGERS: 'view_managers',
  MANAGE_MANAGERS: 'manage_managers',

  // Agents
  VIEW_AGENTS: 'view_agents',
  MANAGE_AGENTS: 'manage_agents',

  // Clients ⭐ NOVO
  VIEW_CLIENTS: 'view_clients',
  MANAGE_CLIENTS: 'manage_clients',
  DELETE_CLIENTS: 'delete_clients',
  ASSIGN_CLIENTS: 'assign_clients',

  // Company
  VIEW_COMPANY: 'view_company',
  MANAGE_COMPANY: 'manage_company',

  // Menu
  VIEW_MENU: 'view_menu',
  MANAGE_MENU: 'manage_menu',

  // Dashboard
  VIEW_DASHBOARD: 'view_dashboard',
  VIEW_ALL_DASHBOARD: 'view_all_dashboard'
};
```

### Middleware de Autorização

#### 1. `authMiddleware` - Autenticação JWT

```javascript
// Verifica token JWT e adiciona user ao req
import { authMiddleware } from '../Middleware/auth.middleware.js';

router.use(authMiddleware);
```

#### 2. `authorize` - Verificação de Permissões

```javascript
// Verifica se o usuário tem permissão específica
import { authorize } from '../Middleware/auth.middleware.js';

router.get('/clients',
  authMiddleware,
  authorize('view_clients'),
  ClientController.getAllClients
);
```

#### 3. `hierarchyMiddleware` - Controle Hierárquico

```javascript
// Adiciona contexto hierárquico baseado no role
import hierarchyMiddleware from '../Middleware/hierarchy.middleware.js';

router.use(authMiddleware);
router.use(hierarchyMiddleware);

// hierarchyContext contém:
// - level: 'admin' | 'manager' | 'agent'
// - userId: ID do usuário
// - teamIds: [IDs dos times] (para managers)
```

### Exemplo de Uso Completo

```javascript
import { Router } from 'express';
import ClientController from '../Controller/ClientController.js';
import { authMiddleware, authorize } from '../Middleware/auth.middleware.js';
import hierarchyMiddleware from '../Middleware/hierarchy.middleware.js';

const router = Router();

// Protege todas as rotas
router.use(authMiddleware);
router.use(hierarchyMiddleware);

// Rotas com permissões específicas
router.get('/',
  authorize('view_clients', 'manage_clients'), // OR entre permissões
  ClientController.getAllClients
);

router.post('/',
  authorize('manage_clients'),
  ClientController.createClient
);

router.delete('/:id',
  authorize('delete_clients'),
  ClientController.deleteClient
);

export default router;
```

### Filtragem Hierárquica nos Repositories

```javascript
// ClientRepository.js
async findAll({ filters = {}, hierarchyContext = {} }) {
  const where = {};

  // Admin: vê tudo (sem filtros adicionais)

  // Manager: vê clientes dos agentes do seu time
  if (hierarchyContext?.level === 'manager' && hierarchyContext.teamIds?.length > 0) {
    const agentIds = await models.User.findAll({
      attributes: ['id'],
      include: [{
        association: 'agent_profile',
        where: { team_id: { [Op.in]: hierarchyContext.teamIds } }
      }]
    });
    where.assigned_agent_id = { [Op.in]: agentIds.map(u => u.id) };
  }

  // Agent: vê apenas seus clientes
  if (hierarchyContext?.level === 'agent' && hierarchyContext.userId) {
    where.assigned_agent_id = hierarchyContext.userId;
  }

  return await models.Client.findAll({ where });
}
```

---

## 📝 Guia para Novos Controllers

### Template Completo de Módulo

Para criar um novo módulo (exemplo: **Products**), siga esta estrutura:

#### 1. Model (`src/Model/ProductModel.js`)

```javascript
import { DataTypes } from 'sequelize';
import sequelize from '../database/index.js';

const Product = sequelize.define('Product', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  stock: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'out_of_stock'),
    allowNull: false,
    defaultValue: 'active'
  }
}, {
  tableName: 'products',
  timestamps: true,
  paranoid: true, // Soft delete
  underscored: true
});

export default Product;
```

#### 2. Repository (`src/Repositories/ProductRepository.js`)

```javascript
import models from '../database/index.js';
import { Op } from 'sequelize';

class ProductRepository {
  async findAll({ page = 1, limit = 10, filters = {}, hierarchyContext = {} }) {
    const offset = (page - 1) * limit;
    const where = {};

    // Aplicar filtros
    if (filters.status) where.status = filters.status;
    if (filters.search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${filters.search}%` } },
        { description: { [Op.like]: `%${filters.search}%` } }
      ];
    }
    if (filters.min_price) where.price = { [Op.gte]: filters.min_price };
    if (filters.max_price) where.price = { ...where.price, [Op.lte]: filters.max_price };

    // Filtros hierárquicos (se aplicável)
    // ... adicionar lógica de hierarquia se necessário

    const { rows: products, count: total } = await models.Product.findAndCountAll({
      where,
      limit,
      offset,
      order: [['created_at', 'DESC']]
    });

    return {
      products,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async findById(id) {
    return await models.Product.findByPk(id);
  }

  async create(data) {
    return await models.Product.create(data);
  }

  async update(id, data) {
    const product = await this.findById(id);
    if (!product) return null;
    return await product.update(data);
  }

  async delete(id) {
    const product = await this.findById(id);
    if (!product) return false;
    await product.destroy();
    return true;
  }

  async getStats() {
    const total = await models.Product.count();
    const active = await models.Product.count({ where: { status: 'active' } });
    const inactive = await models.Product.count({ where: { status: 'inactive' } });
    const outOfStock = await models.Product.count({ where: { status: 'out_of_stock' } });

    return { total, active, inactive, outOfStock };
  }
}

export default new ProductRepository();
```

#### 3. Service (`src/Service/ProductService.js`)

```javascript
import ProductRepository from '../Repositories/ProductRepository.js';
import { NotFoundError, ValidationError, ConflictError } from '../exceptions/index.js';
import { logger } from '../Config/logger.js';

class ProductService {
  async getAllProducts({ page, limit, filters, hierarchyContext }) {
    try {
      return await ProductRepository.findAll({ page, limit, filters, hierarchyContext });
    } catch (error) {
      logger.error('[ProductService] Erro ao buscar produtos:', error);
      throw error;
    }
  }

  async getProductById(id) {
    const product = await ProductRepository.findById(id);
    if (!product) {
      throw new NotFoundError('Produto não encontrado');
    }
    return product;
  }

  async createProduct(productData) {
    // Validações
    if (!productData.name || productData.name.trim() === '') {
      throw new ValidationError('Nome do produto é obrigatório');
    }

    if (productData.price < 0) {
      throw new ValidationError('Preço não pode ser negativo');
    }

    if (productData.stock < 0) {
      throw new ValidationError('Estoque não pode ser negativo');
    }

    try {
      const product = await ProductRepository.create(productData);
      logger.info(`[ProductService] Produto criado: ${product.id}`);
      return product;
    } catch (error) {
      logger.error('[ProductService] Erro ao criar produto:', error);
      throw error;
    }
  }

  async updateProduct(id, productData) {
    const existingProduct = await this.getProductById(id);

    // Validações
    if (productData.price && productData.price < 0) {
      throw new ValidationError('Preço não pode ser negativo');
    }

    if (productData.stock && productData.stock < 0) {
      throw new ValidationError('Estoque não pode ser negativo');
    }

    try {
      const updated = await ProductRepository.update(id, productData);
      logger.info(`[ProductService] Produto atualizado: ${id}`);
      return updated;
    } catch (error) {
      logger.error('[ProductService] Erro ao atualizar produto:', error);
      throw error;
    }
  }

  async deleteProduct(id) {
    await this.getProductById(id);

    try {
      await ProductRepository.delete(id);
      logger.info(`[ProductService] Produto deletado: ${id}`);
      return { message: 'Produto deletado com sucesso' };
    } catch (error) {
      logger.error('[ProductService] Erro ao deletar produto:', error);
      throw error;
    }
  }

  async updateStatus(id, newStatus) {
    const product = await this.getProductById(id);

    const validStatuses = ['active', 'inactive', 'out_of_stock'];
    if (!validStatuses.includes(newStatus)) {
      throw new ValidationError('Status inválido');
    }

    return await ProductRepository.update(id, { status: newStatus });
  }

  async getStats() {
    return await ProductRepository.getStats();
  }
}

export default new ProductService();
```

#### 4. Controller (`src/Controller/ProductController.js`)

```javascript
import ProductService from '../Service/ProductService.js';
import asyncHandler from '../Middleware/asyncHandler.js';
import ApiResponse from '../dto/ApiResponse.js';
import { StatusCodes } from 'http-status-codes';

class ProductController {
  getAllProducts = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, status, search, min_price, max_price } = req.query;
    const hierarchyContext = req.hierarchyContext;

    const filters = { status, search, min_price, max_price };

    const result = await ProductService.getAllProducts({
      page: parseInt(page),
      limit: parseInt(limit),
      filters,
      hierarchyContext
    });

    res.status(StatusCodes.OK).json(
      ApiResponse.success(result, 'Produtos recuperados com sucesso')
    );
  });

  getProductById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const product = await ProductService.getProductById(id);

    res.status(StatusCodes.OK).json(
      ApiResponse.success(product, 'Produto recuperado com sucesso')
    );
  });

  createProduct = asyncHandler(async (req, res) => {
    const productData = req.body;
    const product = await ProductService.createProduct(productData);

    res.status(StatusCodes.CREATED).json(
      ApiResponse.success(product, 'Produto criado com sucesso')
    );
  });

  updateProduct = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const productData = req.body;

    const updated = await ProductService.updateProduct(id, productData);

    res.status(StatusCodes.OK).json(
      ApiResponse.success(updated, 'Produto atualizado com sucesso')
    );
  });

  deleteProduct = asyncHandler(async (req, res) => {
    const { id } = req.params;
    await ProductService.deleteProduct(id);

    res.status(StatusCodes.OK).json(
      ApiResponse.success(null, 'Produto deletado com sucesso')
    );
  });

  updateStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const updated = await ProductService.updateStatus(id, status);

    res.status(StatusCodes.OK).json(
      ApiResponse.success(updated, 'Status atualizado com sucesso')
    );
  });

  getStats = asyncHandler(async (req, res) => {
    const stats = await ProductService.getStats();

    res.status(StatusCodes.OK).json(
      ApiResponse.success(stats, 'Estatísticas recuperadas com sucesso')
    );
  });
}

export default new ProductController();
```

#### 5. Routes (`src/Router/products.routes.js`)

```javascript
import { Router } from 'express';
import ProductController from '../Controller/ProductController.js';
import { authMiddleware, authorize } from '../Middleware/auth.middleware.js';
import hierarchyMiddleware from '../Middleware/hierarchy.middleware.js';

const router = Router();

// Aplicar middlewares globais
router.use(authMiddleware);
router.use(hierarchyMiddleware);

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Gerenciamento de produtos
 */

/**
 * @swagger
 * /api/v1/products/stats:
 *   get:
 *     summary: Obter estatísticas de produtos
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Estatísticas recuperadas com sucesso
 */
router.get('/stats',
  authorize('view_products', 'manage_products'),
  ProductController.getStats
);

/**
 * @swagger
 * /api/v1/products:
 *   get:
 *     summary: Listar todos os produtos
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, out_of_stock]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lista de produtos
 */
router.get('/',
  authorize('view_products', 'manage_products'),
  ProductController.getAllProducts
);

/**
 * @swagger
 * /api/v1/products/{id}:
 *   get:
 *     summary: Obter produto por ID
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Produto encontrado
 *       404:
 *         description: Produto não encontrado
 */
router.get('/:id',
  authorize('view_products', 'manage_products'),
  ProductController.getProductById
);

/**
 * @swagger
 * /api/v1/products:
 *   post:
 *     summary: Criar novo produto
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - price
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               stock:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Produto criado com sucesso
 */
router.post('/',
  authorize('manage_products'),
  ProductController.createProduct
);

/**
 * @swagger
 * /api/v1/products/{id}:
 *   put:
 *     summary: Atualizar produto
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Produto atualizado
 */
router.put('/:id',
  authorize('manage_products'),
  ProductController.updateProduct
);

/**
 * @swagger
 * /api/v1/products/{id}:
 *   delete:
 *     summary: Deletar produto (soft delete)
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Produto deletado
 */
router.delete('/:id',
  authorize('delete_products'),
  ProductController.deleteProduct
);

/**
 * @swagger
 * /api/v1/products/{id}/status:
 *   patch:
 *     summary: Atualizar status do produto
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [active, inactive, out_of_stock]
 *     responses:
 *       200:
 *         description: Status atualizado
 */
router.patch('/:id/status',
  authorize('manage_products'),
  ProductController.updateStatus
);

export default router;
```

#### 6. Registrar no Router Principal (`src/Router/index.js`)

```javascript
import productsRoutes from './products.routes.js';

// ...

router.use('/api/v1/products', productsRoutes);
```

#### 7. Adicionar Permissões (`src/constants/permissions.js`)

```javascript
export const PERMISSIONS = {
  // ... outras permissões

  // Products
  VIEW_PRODUCTS: 'view_products',
  MANAGE_PRODUCTS: 'manage_products',
  DELETE_PRODUCTS: 'delete_products',
};
```

#### 8. Migration (Opcional - `src/database/migrations/YYYYMMDDHHMMSS-create-products.js`)

```javascript
'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('products', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      price: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0
      },
      stock: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      status: {
        type: Sequelize.ENUM('active', 'inactive', 'out_of_stock'),
        allowNull: false,
        defaultValue: 'active'
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true
      }
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('products');
  }
};
```

---

## 📖 API Documentation

### Swagger UI

Acesse a documentação interativa da API em:

```
http://localhost:3000/api-docs
```

### Padrão de Resposta

Todas as respostas da API seguem o formato padronizado `ApiResponse`:

```javascript
{
  "success": true,
  "message": "Operação realizada com sucesso",
  "data": { /* dados */ },
  "error": null
}
```

### Códigos de Status HTTP

- `200 OK` - Requisição bem-sucedida
- `201 Created` - Recurso criado com sucesso
- `204 No Content` - Requisição bem-sucedida sem conteúdo
- `400 Bad Request` - Erro de validação ou dados inválidos
- `401 Unauthorized` - Token inválido ou ausente
- `403 Forbidden` - Sem permissão para acessar o recurso
- `404 Not Found` - Recurso não encontrado
- `409 Conflict` - Conflito (ex: email já existe)
- `500 Internal Server Error` - Erro interno do servidor

---

## 🎯 Padrões de Código

### 1. Async/Await

Sempre use `async/await` em vez de callbacks ou `.then()`:

```javascript
// ✅ BOM
async function getUser(id) {
  const user = await UserRepository.findById(id);
  return user;
}

// ❌ RUIM
function getUser(id) {
  return UserRepository.findById(id).then(user => user);
}
```

### 2. Error Handling

Use as classes de erro customizadas:

```javascript
import { NotFoundError, ValidationError, ConflictError } from '../exceptions/index.js';

if (!user) {
  throw new NotFoundError('Usuário não encontrado');
}

if (!email.includes('@')) {
  throw new ValidationError('Email inválido');
}

if (existingEmail) {
  throw new ConflictError('Email já está em uso');
}
```

### 3. Logging

Use o logger do Winston:

```javascript
import { logger } from '../Config/logger.js';

logger.info('[UserService] Usuário criado com sucesso');
logger.warn('[UserService] Tentativa de criar usuário duplicado');
logger.error('[UserService] Erro ao criar usuário:', error);
```

### 4. Repository Pattern

Sempre acesse o banco de dados através dos Repositories:

```javascript
// ✅ BOM
const user = await UserRepository.findById(id);

// ❌ RUIM (não acesse models diretamente no Service)
const user = await models.User.findByPk(id);
```

### 5. Service Layer

Toda lógica de negócio deve estar no Service:

```javascript
// ✅ BOM - Validação no Service
async createUser(userData) {
  if (!userData.email.includes('@')) {
    throw new ValidationError('Email inválido');
  }
  return await UserRepository.create(userData);
}

// ❌ RUIM - Validação no Controller
async createUser(req, res) {
  if (!req.body.email.includes('@')) {
    return res.status(400).json({ error: 'Email inválido' });
  }
  const user = await UserService.createUser(req.body);
}
```

### 6. Controller Simplificado

Controllers devem ser finos, apenas orquestrando:

```javascript
// ✅ BOM
createUser = asyncHandler(async (req, res) => {
  const user = await UserService.createUser(req.body);
  res.status(StatusCodes.CREATED).json(
    ApiResponse.success(user, 'Usuário criado com sucesso')
  );
});

// ❌ RUIM - Lógica de negócio no controller
createUser = asyncHandler(async (req, res) => {
  if (!req.body.email) {
    throw new ValidationError('Email é obrigatório');
  }
  const existingUser = await UserRepository.findByEmail(req.body.email);
  if (existingUser) {
    throw new ConflictError('Email já existe');
  }
  const hashedPassword = await bcrypt.hash(req.body.password, 10);
  const user = await UserRepository.create({
    ...req.body,
    password: hashedPassword
  });
  res.status(201).json({ success: true, data: user });
});
```

### 7. Nomenclatura

- **Models**: PascalCase + `Model` sufixo (ex: `UserModel.js`)
- **Services**: PascalCase + `Service` sufixo (ex: `UserService.js`)
- **Controllers**: PascalCase + `Controller` sufixo (ex: `UserController.js`)
- **Repositories**: PascalCase + `Repository` sufixo (ex: `UserRepository.js`)
- **Routes**: camelCase + `.routes.js` sufixo (ex: `user.routes.js`)
- **Métodos**: camelCase (ex: `createUser`, `getUserById`)
- **Constantes**: UPPER_SNAKE_CASE (ex: `VIEW_USERS`, `MANAGE_CLIENTS`)

---

## 🧪 Testes

```bash
# Executar todos os testes
npm test

# Executar testes em modo watch
npm run test:watch

# Gerar coverage
npm test -- --coverage
```

---

## 📊 Monitoramento e Logs

### Winston Logger

Logs são salvos em `logs/`:
- `logs/app-YYYY-MM-DD.log` - Logs gerais
- `logs/error-YYYY-MM-DD.log` - Apenas erros

### Níveis de Log

```javascript
logger.error('Erro crítico');  // 0
logger.warn('Aviso');          // 1
logger.info('Informação');     // 2
logger.http('HTTP request');   // 3
logger.verbose('Verboso');     // 4
logger.debug('Debug');         // 5
```

---

## 🚀 Deploy

### Production Build

```bash
# Defina as variáveis de ambiente
NODE_ENV=production

# Execute migrations
npx sequelize-cli db:migrate --env production

# Inicie o servidor
npm start
```

### Recomendações

- Use PM2 para gerenciamento de processos
- Configure HTTPS (nginx/Apache como proxy reverso)
- Use Redis para cache e filas
- Configure backups automáticos do MySQL
- Monitore com ferramentas como New Relic ou DataDog

---

## 📝 Changelog

### v1.2.0 (2026-02-04)

✅ **Novidades:**
- **Sistema de Interações Completo** 🎯
  - InteractionModel com todos os campos necessários
  - InteractionEngine com processamento assíncrono (Bull/MySQL)
  - InteractionRepository com controle de privacidade por role
  - InteractionService com validações de transição de status
  - InteractionController com 8 endpoints REST
  - Tipos: call, email, whatsapp, meeting, note, status_change, system
  - Follow-ups automáticos e lembretes
  - Jornada completa do cliente (timeline)
  - Metadata customizada (JSON)
  - Migração: `20260204045202-create-interactions-table.cjs`
- **Documentação Completa**
  - `docs/INTERACTIONS-API.md` - Documentação técnica completa
  - `docs/INTERACTIONS-QUICKSTART.md` - Guia rápido de uso
  - `postman-collection-interactions.json` - Collection para testes
- **Engine Pattern Implementado**
  - BaseEngine com Bull Queue + MySQL fallback
  - InteractionEngine com 4 job types
  - Retry automático e Dead Letter Queue
  - Health check de filas

### v1.1.0 (2026-02-04)

✅ **Novidades:**
- **Sistema de Distribuição Automática de Leads** 🎯
  - LeadDistributionService com regras configuráveis
  - LeadDistributionRules model e migrations
  - Distribuição inteligente baseada em prioridade, capacidade e performance
  - Redis para controle de status de agentes em tempo real
- **Lead Accept/Reject Flow** ✨
  - Endpoints: `POST /api/v1/clients/:id/accept` e `POST /api/v1/clients/:id/reject`
  - Mudança automática de status e redistribuição
  - Histórico de interações completo
- **Correções de ENUM no Banco de Dados**
  - ClientJourney.stage: mapeamento correto de status → stage
  - ClientInteraction: adicionados 'note' e 'other' ao interaction_type
  - ClientInteraction: adicionados 'rejected', 'callback_requested', 'other' ao outcome
- **Configuração de Redis**
  - Força IPv4 para evitar problemas de conexão
  - Melhor tratamento de erros e logs
  - Rate limiting aumentado para 10000 requests

### v1.0.0 (2026-02-03)

✅ **Implementado:**
- Autenticação JWT completa
- Sistema RBAC (Roles + Permissions)
- Controle hierárquico (Admin/Manager/Agent)
- Módulo de Usuários
- Módulo de Times
- Módulo de Managers
- Módulo de Agentes
- Módulo de Clientes ⭐
- Menu dinâmico
- Dashboard hierárquico
- First Access (token via WhatsApp)
- Configurações de empresa
- Swagger documentation

---

## 🤝 Contribuindo

1. Siga os padrões de código estabelecidos
2. Documente todas as rotas com Swagger
3. Adicione testes para novas funcionalidades
4. Use o template de módulos para novos recursos
5. Sempre faça PR com descrição detalhada

---

## 📄 Licença

MIT License - Veja o arquivo LICENSE para detalhes.

---

## 👥 Suporte

Para dúvidas ou suporte, entre em contato com a equipe de desenvolvimento.

---

**Sistema CAP V2 - Backend Industrial** 🚀
