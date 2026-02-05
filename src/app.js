import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import swaggerUi from 'swagger-ui-express';
import 'express-async-errors';

import { config } from './Config/env.js';
import { swaggerSpec } from './Config/swagger.js';
import { requestLogger } from './Middleware/request.middleware.js';
import { rateLimiter } from './Middleware/rateLimiter.middleware.js';
import { errorHandler, notFoundHandler } from './Middleware/error.middleware.js';
import { requestContextMiddleware } from './context/RequestContext.js';
import routes from './Router/index.js';

const app = express();

// Security Middlewares
app.use(helmet({
  contentSecurityPolicy: false, // Desabilitar para Swagger funcionar
}));

app.use(cors({
  origin: (origin, callback) => {
    // Em desenvolvimento, aceita qualquer origem
    // Em produção, valida contra uma lista permitida
    if (!origin || config.env === 'development') {
      callback(null, true);
    } else {
      const allowedOrigins = config.cors.origin.split(',');
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
  credentials: true, // Permite envio de cookies/tokens
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Rate Limiting
app.use(rateLimiter);

// Compression
app.use(compression());

// Body Parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request Context (rastreabilidade)
app.use(requestContextMiddleware);

// Logging
app.use(requestLogger);

// Swagger Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Sistema CAP V2 - API Docs',
  customfavIcon: '/favicon.ico',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    docExpansion: 'none',
    filter: true,
    showExtensions: true,
    showCommonExtensions: true,
  },
}));

// Redirect root to Swagger
app.get('/', (req, res) => {
  res.redirect('/api-docs');
});

// Routes
app.use(routes);

// Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
