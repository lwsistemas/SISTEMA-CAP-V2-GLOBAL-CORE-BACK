export const ROLES = {
  ADMIN: 'admin',
  USER: 'user',
  AGENT: 'agent',
  MANAGER: 'manager',
};

export const PERMISSIONS = {
  // User permissions
  USER_CREATE: 'user:create',
  USER_READ: 'user:read',
  USER_UPDATE: 'user:update',
  USER_DELETE: 'user:delete',

  // Agent permissions
  AGENT_CREATE: 'agent:create',
  AGENT_READ: 'agent:read',
  AGENT_UPDATE: 'agent:update',
  AGENT_DELETE: 'agent:delete',

  // Admin permissions
  ADMIN_ALL: 'admin:all',
};

export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: [PERMISSIONS.ADMIN_ALL],
  [ROLES.MANAGER]: [
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_UPDATE,
    PERMISSIONS.AGENT_READ,
    PERMISSIONS.AGENT_UPDATE,
  ],
  [ROLES.AGENT]: [
    PERMISSIONS.USER_READ,
    PERMISSIONS.AGENT_READ,
  ],
  [ROLES.USER]: [
    PERMISSIONS.USER_READ,
  ],
};
