import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import menuRoutes from './menu.routes.js';
import teamsRoutes from './teams.routes.js';
import managersRoutes from './managers.routes.js';
import agentsRoutes from './agents.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import helpersRoutes from './helpers.routes.js';
import firstAccessRoutes from './firstAccess.routes.js';
import companyRoutes from './company.routes.js';
import clientsRoutes from './clients.routes.js';
import agentStatusRoutes from './agentStatus.routes.js';
import interactionRoutes from './interaction.routes.js';
import providerSelfServiceRoutes from './providerSelfService.routes.js';
import notificationsRoutes from './notifications.routes.js';

const router = Router();

// Health checks
router.use('/', healthRoutes);

// API v1
router.use('/api/v1/auth', authRoutes);
router.use('/api/v1/users', userRoutes);
router.use('/api/v1/menu', menuRoutes);
router.use('/api/v1/teams', teamsRoutes);
router.use('/api/v1/managers', managersRoutes);
router.use('/api/v1/agents', agentsRoutes);
router.use('/api/v1/dashboard', dashboardRoutes);
router.use('/api/v1/helpers', helpersRoutes);
router.use('/api/v1/first-access', firstAccessRoutes);
router.use('/api/v1/company', companyRoutes);
router.use('/api/v1/clients', clientsRoutes);
router.use('/api/v1/agents', agentStatusRoutes);
router.use('/api/v1', interactionRoutes);
router.use('/api/v1/provider', providerSelfServiceRoutes);
router.use('/api/v1', notificationsRoutes);

export default router;
