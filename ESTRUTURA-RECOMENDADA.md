# 🏗️ Estrutura Backend Nível Industrial

```
backend/
├── src/
│   ├── config/                    # Configurações globais
│   │   ├── database.js
│   │   ├── env.js
│   │   ├── logger.js
│   │   └── auth.js
│   │
│   ├── database/                  # Infraestrutura de dados
│   │   ├── config/
│   │   │   └── config.js
│   │   ├── migrations/
│   │   ├── seeders/
│   │   └── index.js               # Connection manager
│   │
│   ├── models/                    # Domain Models (Sequelize)
│   │   ├── User.js
│   │   ├── UserAuth.js
│   │   ├── Role.js
│   │   ├── UserRole.js
│   │   └── AgentProfile.js
│   │
│   ├── repositories/              # Data Access Layer
│   │   ├── UserRepository.js
│   │   ├── UserAuthRepository.js
│   │   └── RoleRepository.js
│   │
│   ├── services/                  # Business Logic
│   │   ├── UserService.js
│   │   ├── AuthService.js
│   │   └── AgentService.js
│   │
│   ├── controllers/               # HTTP Handlers
│   │   ├── UserController.js
│   │   ├── AuthController.js
│   │   └── AgentController.js
│   │
│   ├── routes/                    # Route Definitions
│   │   ├── index.js
│   │   ├── auth.routes.js
│   │   ├── users.routes.js
│   │   └── agents.routes.js
│   │
│   ├── middlewares/               # Cross-cutting Concerns
│   │   ├── auth.middleware.js
│   │   ├── errorHandler.middleware.js
│   │   ├── requestContext.middleware.js
│   │   ├── rateLimiter.middleware.js
│   │   └── validation.middleware.js
│   │
│   ├── validators/                # Validation Schemas
│   │   ├── user.validator.js
│   │   ├── auth.validator.js
│   │   └── agent.validator.js
│   │
│   ├── dto/                       # Data Transfer Objects
│   │   ├── UserDTO.js
│   │   └── AuthDTO.js
│   │
│   ├── exceptions/                # Custom Errors
│   │   ├── ApiError.js
│   │   ├── ValidationError.js
│   │   ├── UnauthorizedError.js
│   │   └── NotFoundError.js
│   │
│   ├── constants/                 # Enums & Constants
│   │   ├── httpStatus.js
│   │   ├── roles.js
│   │   └── errorMessages.js
│   │
│   ├── context/                   # Request Context
│   │   └── RequestContext.js
│   │
│   ├── providers/                 # External Integrations
│   │   ├── MailProvider.js
│   │   ├── SmsProvider.js
│   │   └── StorageProvider.js
│   │
│   ├── engines/                   # Background Jobs
│   │   ├── UserSyncEngine.js
│   │   └── NotificationEngine.js
│   │
│   ├── events/                    # Event Emitters (opcional)
│   │   ├── UserEvents.js
│   │   └── AuthEvents.js
│   │
│   ├── utils/                     # Pure Helpers
│   │   ├── hash.js
│   │   ├── date.js
│   │   ├── validators.js
│   │   └── asyncHandler.js
│   │
│   ├── templates/                 # Email/PDF Templates
│   │   └── welcome.html
│   │
│   ├── docs/                      # API Documentation
│   │   └── swagger.yaml
│   │
│   └── app.js                     # Express App Setup
│
├── tests/                         # Tests
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── logs/                          # Application Logs
├── uploads/                       # File Uploads
│
├── index.js                       # Server Bootstrap
├── package.json
├── .env
├── .env.example
├── .sequelizerc
├── .eslintrc.json
├── .prettierrc
├── jest.config.js
└── README.md
```

## 📋 Princípios Aplicados

### 1. **Separação de Responsabilidades**
- **Controller**: Recebe requisição, valida entrada, chama service
- **Service**: Lógica de negócio, orquestra repositories
- **Repository**: Acesso direto ao banco (queries)
- **Model**: Definição da entidade (Sequelize)

### 2. **Dependency Injection**
```javascript
// Service recebe repository
class UserService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }
}

// Controller recebe service
class UserController {
  constructor(userService) {
    this.userService = userService;
  }
}
```

### 3. **Error Handling Centralizado**
```javascript
// exceptions/ApiError.js
class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

// middlewares/errorHandler.middleware.js
export const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    status: 'error',
    statusCode,
    message: err.message,
  });
};
```

### 4. **Validation Layer**
```javascript
// validators/user.validator.js
export const createUserSchema = Joi.object({
  name: Joi.string().required(),
  email: Joi.string().email().required(),
});

// routes/users.routes.js
router.post('/', validate(createUserSchema), UserController.create);
```

### 5. **Request Context**
```javascript
// context/RequestContext.js
class RequestContext {
  constructor(req) {
    this.requestId = req.id;
    this.userId = req.user?.id;
    this.ip = req.ip;
    this.timestamp = Date.now();
  }
}
```

## 🎯 Vantagens

✅ **Escalável**: Fácil adicionar novas features
✅ **Testável**: Cada camada pode ser testada isoladamente
✅ **Manutenível**: Código organizado e previsível
✅ **SOLID**: Segue princípios de design
✅ **DRY**: Sem duplicação de código

## 🚀 Alternativa: Estrutura por Feature (Para projetos grandes)

```
src/
├── modules/
│   ├── auth/
│   │   ├── auth.controller.js
│   │   ├── auth.service.js
│   │   ├── auth.repository.js
│   │   ├── auth.routes.js
│   │   ├── auth.validator.js
│   │   └── auth.test.js
│   ├── users/
│   └── agents/
│
└── shared/
    ├── config/
    ├── middlewares/
    ├── utils/
    └── exceptions/
```

**Vantagem**: Tudo relacionado a uma feature fica junto.
**Desvantagem**: Pode ter duplicação entre módulos.
