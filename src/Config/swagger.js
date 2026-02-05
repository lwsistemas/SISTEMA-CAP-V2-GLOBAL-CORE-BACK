import swaggerJsdoc from 'swagger-jsdoc';
import { config } from './env.js';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Sistema CAP V2 - API',
      version: '1.0.0',
      description: 'API RESTful do Sistema CAP V2 - Backend de Nível Industrial',
      contact: {
        name: 'Sistema CAP',
        email: 'contato@sistema-cap.com',
      },
    },
    servers: [
      {
        url: `http://localhost:${config.port}`,
        description: 'Servidor de Desenvolvimento',
      },
      {
        url: 'https://api.sistema-cap.com',
        description: 'Servidor de Produção',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Autenticação JWT. Use o endpoint /api/v1/auth/login para obter o token.',
        },
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', format: 'int64', example: 1 },
            full_name: { type: 'string', example: 'João da Silva' },
            social_name: { type: 'string', example: 'João' },
            email: { type: 'string', format: 'email', example: 'joao@exemplo.com' },
            cpf: { type: 'string', example: '123.456.789-00' },
            phone: { type: 'string', example: '(11) 98765-4321' },
            status: { type: 'string', enum: ['active', 'inactive', 'blocked'], example: 'active' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        Role: {
          type: 'object',
          properties: {
            id: { type: 'integer', format: 'int64' },
            name: { type: 'string', example: 'Admin' },
            slug: { type: 'string', example: 'admin' },
            description: { type: 'string', example: 'Administrador do sistema' },
            permissions: { type: 'array', items: { type: 'string' } },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'admin@sistema-cap.com' },
            password: { type: 'string', format: 'password', example: 'Admin@123' },
          },
        },
        LoginResponse: {
          type: 'object',
          properties: {
            statusCode: { type: 'integer', example: 200 },
            message: { type: 'string', example: 'Login realizado com sucesso' },
            success: { type: 'boolean', example: true },
            data: {
              type: 'object',
              properties: {
                user: { $ref: '#/components/schemas/User' },
                token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
                refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
              },
            },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
        RegisterRequest: {
          type: 'object',
          required: ['full_name', 'email', 'cpf', 'password'],
          properties: {
            full_name: { type: 'string', example: 'João da Silva' },
            email: { type: 'string', format: 'email', example: 'joao@exemplo.com' },
            cpf: { type: 'string', example: '123.456.789-00' },
            password: { type: 'string', format: 'password', minLength: 6 },
            phone: { type: 'string', example: '(11) 98765-4321' },
          },
        },
        ApiResponse: {
          type: 'object',
          properties: {
            statusCode: { type: 'integer' },
            message: { type: 'string' },
            success: { type: 'boolean' },
            data: { type: 'object' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            statusCode: { type: 'integer', example: 400 },
            message: { type: 'string', example: 'Erro na requisição' },
            requestId: { type: 'string', format: 'uuid' },
          },
        },
        MenuItem: {
          type: 'object',
          properties: {
            id: { type: 'string', example: 'dashboard' },
            label: { type: 'string', example: 'Dashboard' },
            icon: { type: 'string', example: 'dashboard' },
            path: { type: 'string', example: '/dashboard' },
            permission: { type: 'string', example: 'view_dashboard' },
            children: {
              type: 'array',
              items: { $ref: '#/components/schemas/MenuItem' },
            },
          },
        },
        MenuResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            data: {
              type: 'object',
              properties: {
                menu: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/MenuItem' },
                },
                permissions: {
                  type: 'array',
                  items: { type: 'string' },
                  example: ['view_dashboard', 'view_clients', 'create_clients'],
                },
              },
            },
          },
        },
        Client: {
          type: 'object',
          properties: {
            id: { type: 'integer', format: 'int64', example: 1 },
            external_id: { type: 'string', example: 'CLI-001' },
            client_type: { type: 'string', enum: ['person', 'company'], example: 'person' },
            full_name: { type: 'string', example: 'Maria Silva' },
            company_name: { type: 'string', example: 'Silva & Cia Ltda' },
            cpf: { type: 'string', example: '123.456.789-00' },
            cnpj: { type: 'string', example: '12.345.678/0001-00' },
            email: { type: 'string', format: 'email', example: 'maria@exemplo.com' },
            phone: { type: 'string', example: '(11) 98765-4321' },
            mobile: { type: 'string', example: '(11) 98765-4321' },
            whatsapp: { type: 'string', example: '(11) 98765-4321' },
            status: {
              type: 'string',
              enum: ['lead', 'prospect', 'negotiation', 'customer', 'active', 'at_risk', 'inactive', 'churned', 'win_back', 'reactivated'],
              example: 'lead',
            },
            source: { type: 'string', example: 'website' },
            segment: { type: 'string', example: 'Enterprise' },
            lifetime_value: { type: 'number', format: 'decimal', example: 15000.00 },
            churn_risk_score: { type: 'number', format: 'decimal', example: 0.35 },
            assigned_agent_id: { type: 'integer', format: 'int64', example: 5 },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        ClientJourney: {
          type: 'object',
          properties: {
            id: { type: 'integer', format: 'int64', example: 1 },
            client_id: { type: 'integer', format: 'int64', example: 1 },
            stage: {
              type: 'string',
              enum: ['cold_lead', 'warm_lead', 'hot_lead', 'qualification', 'proposal', 'negotiation', 'closing', 'onboarding', 'active', 'expansion', 'retention', 'at_risk', 'churn', 'win_back'],
              example: 'qualification',
            },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'], example: 'high' },
            next_action: { type: 'string', example: 'Agendar reunião comercial' },
            conversion_probability: { type: 'number', format: 'decimal', example: 0.75 },
            expected_revenue: { type: 'number', format: 'decimal', example: 5000.00 },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        Proposal: {
          type: 'object',
          properties: {
            id: { type: 'integer', format: 'int64', example: 1 },
            client_id: { type: 'integer', format: 'int64', example: 1 },
            proposal_code: { type: 'string', example: 'PROP-2026-001' },
            title: { type: 'string', example: 'Proposta Comercial - Plano Enterprise' },
            total_value: { type: 'number', format: 'decimal', example: 10000.00 },
            discount: { type: 'number', format: 'decimal', example: 500.00 },
            final_value: { type: 'number', format: 'decimal', example: 9500.00 },
            status: {
              type: 'string',
              enum: ['draft', 'sent', 'viewed', 'under_review', 'accepted', 'rejected', 'expired', 'cancelled'],
              example: 'sent',
            },
            valid_until: { type: 'string', format: 'date-time' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        Contract: {
          type: 'object',
          properties: {
            id: { type: 'integer', format: 'int64', example: 1 },
            client_id: { type: 'integer', format: 'int64', example: 1 },
            contract_code: { type: 'string', example: 'CTR-2026-001' },
            title: { type: 'string', example: 'Contrato Plano Enterprise' },
            monthly_value: { type: 'number', format: 'decimal', example: 1000.00 },
            total_value: { type: 'number', format: 'decimal', example: 12000.00 },
            billing_cycle: { type: 'string', enum: ['monthly', 'quarterly', 'semiannual', 'annual', 'one_time'], example: 'monthly' },
            status: { type: 'string', enum: ['active', 'suspended', 'cancelled', 'expired', 'completed'], example: 'active' },
            start_date: { type: 'string', format: 'date-time' },
            end_date: { type: 'string', format: 'date-time' },
            auto_renewal: { type: 'boolean', example: true },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        Transaction: {
          type: 'object',
          properties: {
            id: { type: 'integer', format: 'int64', example: 1 },
            client_id: { type: 'integer', format: 'int64', example: 1 },
            transaction_code: { type: 'string', example: 'TRX-2026-001' },
            transaction_type: { type: 'string', enum: ['invoice', 'payment', 'refund', 'adjustment', 'credit', 'debit'], example: 'invoice' },
            amount: { type: 'number', format: 'decimal', example: 1000.00 },
            status: { type: 'string', enum: ['pending', 'processing', 'paid', 'failed', 'cancelled', 'refunded', 'overdue'], example: 'paid' },
            due_date: { type: 'string', format: 'date-time' },
            paid_at: { type: 'string', format: 'date-time' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        ClientScore: {
          type: 'object',
          properties: {
            id: { type: 'integer', format: 'int64', example: 1 },
            client_id: { type: 'integer', format: 'int64', example: 1 },
            nps_score: { type: 'integer', minimum: 0, maximum: 10, example: 9 },
            nps_category: { type: 'string', enum: ['detractor', 'passive', 'promoter'], example: 'promoter' },
            engagement_score: { type: 'number', format: 'decimal', example: 85.5 },
            health_score: { type: 'number', format: 'decimal', example: 92.0 },
            churn_risk_score: { type: 'number', format: 'decimal', example: 0.15 },
            churn_risk_level: { type: 'string', enum: ['low', 'medium', 'high', 'critical'], example: 'low' },
            upsell_score: { type: 'number', format: 'decimal', example: 70.0 },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
      },
      responses: {
        UnauthorizedError: {
          description: 'Token de autenticação inválido ou não fornecido',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
            },
          },
        },
        ForbiddenError: {
          description: 'Acesso negado - Permissões insuficientes',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
            },
          },
        },
        NotFoundError: {
          description: 'Recurso não encontrado',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
            },
          },
        },
        ValidationError: {
          description: 'Erro de validação dos dados',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ErrorResponse' },
            },
          },
        },
      },
    },
    tags: [
      { name: 'Health', description: 'Endpoints de saúde do sistema' },
      { name: 'Auth', description: 'Autenticação e autorização' },
      { name: 'Users', description: 'Gerenciamento de usuários' },
      { name: 'Menu', description: 'Menu dinâmico baseado em permissões' },
      { name: 'Company', description: 'Configurações da empresa' },
      { name: 'Clients', description: 'Gerenciamento de clientes' },
      { name: 'Agent Status', description: 'Status de agentes em tempo real (Redis)' },
      { name: 'Journey', description: 'Jornada do cliente' },
      { name: 'Interactions', description: 'Interações com clientes' },
      { name: 'Notifications', description: 'Sistema de notificações e alertas' },
      { name: 'Proposals', description: 'Propostas comerciais' },
      { name: 'Contracts', description: 'Contratos' },
      { name: 'Transactions', description: 'Transações financeiras' },
      { name: 'Analytics', description: 'Análises e métricas' },
    ],
  },
  apis: ['./src/Router/*.js'], // Caminho para os arquivos com anotações Swagger
};

export const swaggerSpec = swaggerJsdoc(options);
