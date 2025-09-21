// Role-Based Access Control (RBAC) utilities and definitions

export type UserRole = 'admin' | 'manager' | 'member';

export interface Permission {
  resource: string;
  action: string;
}

// Define all permissions in the system
export const PERMISSIONS = {
  // User management
  USERS_VIEW_ALL: { resource: 'users', action: 'view_all' },
  USERS_CREATE: { resource: 'users', action: 'create' },
  USERS_UPDATE: { resource: 'users', action: 'update' },
  USERS_DELETE: { resource: 'users', action: 'delete' },
  USERS_VIEW_SELF: { resource: 'users', action: 'view_self' },
  USERS_UPDATE_SELF: { resource: 'users', action: 'update_self' },
  
  // Project management
  PROJECTS_VIEW_ALL: { resource: 'projects', action: 'view_all' },
  PROJECTS_CREATE: { resource: 'projects', action: 'create' },
  PROJECTS_UPDATE: { resource: 'projects', action: 'update' },
  PROJECTS_DELETE: { resource: 'projects', action: 'delete' },
  PROJECTS_VIEW_ASSIGNED: { resource: 'projects', action: 'view_assigned' },
  
  // Task management
  TASKS_VIEW_ALL: { resource: 'tasks', action: 'view_all' },
  TASKS_CREATE: { resource: 'tasks', action: 'create' },
  TASKS_UPDATE_ALL: { resource: 'tasks', action: 'update_all' },
  TASKS_DELETE: { resource: 'tasks', action: 'delete' },
  TASKS_VIEW_ASSIGNED: { resource: 'tasks', action: 'view_assigned' },
  TASKS_UPDATE_ASSIGNED: { resource: 'tasks', action: 'update_assigned' },
  TASKS_ASSIGN_TO_ANY: { resource: 'tasks', action: 'assign_to_any' },
  TASKS_ASSIGN_TO_SELF: { resource: 'tasks', action: 'assign_to_self' },
  TASKS_COMMENT: { resource: 'tasks', action: 'comment' },
  
  // Template management
  TEMPLATES_VIEW_ALL: { resource: 'templates', action: 'view_all' },
  TEMPLATES_CREATE: { resource: 'templates', action: 'create' },
  TEMPLATES_UPDATE: { resource: 'templates', action: 'update' },
  TEMPLATES_DELETE: { resource: 'templates', action: 'delete' },
  
  // Department management
  DEPARTMENTS_VIEW_ALL: { resource: 'departments', action: 'view_all' },
  DEPARTMENTS_CREATE: { resource: 'departments', action: 'create' },
  DEPARTMENTS_UPDATE: { resource: 'departments', action: 'update' },
  DEPARTMENTS_DELETE: { resource: 'departments', action: 'delete' },
  
  // Client management
  CLIENTS_VIEW_ALL: { resource: 'clients', action: 'view_all' },
  CLIENTS_CREATE: { resource: 'clients', action: 'create' },
  CLIENTS_UPDATE: { resource: 'clients', action: 'update' },
  CLIENTS_DELETE: { resource: 'clients', action: 'delete' },
  
  // Business calendar & settings
  SETTINGS_VIEW: { resource: 'settings', action: 'view' },
  SETTINGS_UPDATE: { resource: 'settings', action: 'update' },
  BUSINESS_CALENDAR_VIEW: { resource: 'business_calendar', action: 'view' },
  BUSINESS_CALENDAR_UPDATE: { resource: 'business_calendar', action: 'update' },
} as const;

// Role-based permission mappings
export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  admin: [
    // Admin has all permissions
    PERMISSIONS.USERS_VIEW_ALL,
    PERMISSIONS.USERS_CREATE,
    PERMISSIONS.USERS_UPDATE,
    PERMISSIONS.USERS_DELETE,
    PERMISSIONS.USERS_VIEW_SELF,
    PERMISSIONS.USERS_UPDATE_SELF,
    
    PERMISSIONS.PROJECTS_VIEW_ALL,
    PERMISSIONS.PROJECTS_CREATE,
    PERMISSIONS.PROJECTS_UPDATE,
    PERMISSIONS.PROJECTS_DELETE,
    PERMISSIONS.PROJECTS_VIEW_ASSIGNED,
    
    PERMISSIONS.TASKS_VIEW_ALL,
    PERMISSIONS.TASKS_CREATE,
    PERMISSIONS.TASKS_UPDATE_ALL,
    PERMISSIONS.TASKS_DELETE,
    PERMISSIONS.TASKS_VIEW_ASSIGNED,
    PERMISSIONS.TASKS_UPDATE_ASSIGNED,
    PERMISSIONS.TASKS_ASSIGN_TO_ANY,
    PERMISSIONS.TASKS_ASSIGN_TO_SELF,
    PERMISSIONS.TASKS_COMMENT,
    
    PERMISSIONS.TEMPLATES_VIEW_ALL,
    PERMISSIONS.TEMPLATES_CREATE,
    PERMISSIONS.TEMPLATES_UPDATE,
    PERMISSIONS.TEMPLATES_DELETE,
    
    PERMISSIONS.DEPARTMENTS_VIEW_ALL,
    PERMISSIONS.DEPARTMENTS_CREATE,
    PERMISSIONS.DEPARTMENTS_UPDATE,
    PERMISSIONS.DEPARTMENTS_DELETE,
    
    PERMISSIONS.CLIENTS_VIEW_ALL,
    PERMISSIONS.CLIENTS_CREATE,
    PERMISSIONS.CLIENTS_UPDATE,
    PERMISSIONS.CLIENTS_DELETE,
    
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.SETTINGS_UPDATE,
    PERMISSIONS.BUSINESS_CALENDAR_VIEW,
    PERMISSIONS.BUSINESS_CALENDAR_UPDATE,
  ],
  
  manager: [
    // Manager permissions: Can assign and see tasks of everyone in projects
    PERMISSIONS.USERS_VIEW_ALL,
    PERMISSIONS.USERS_VIEW_SELF,
    PERMISSIONS.USERS_UPDATE_SELF,
    
    PERMISSIONS.PROJECTS_VIEW_ALL,
    PERMISSIONS.PROJECTS_CREATE,
    PERMISSIONS.PROJECTS_UPDATE,
    PERMISSIONS.PROJECTS_VIEW_ASSIGNED,
    
    PERMISSIONS.TASKS_VIEW_ALL,
    PERMISSIONS.TASKS_CREATE,
    PERMISSIONS.TASKS_UPDATE_ALL,
    PERMISSIONS.TASKS_VIEW_ASSIGNED,
    PERMISSIONS.TASKS_UPDATE_ASSIGNED,
    PERMISSIONS.TASKS_ASSIGN_TO_ANY, // Managers can assign to anyone
    PERMISSIONS.TASKS_ASSIGN_TO_SELF,
    PERMISSIONS.TASKS_COMMENT,
    
    PERMISSIONS.TEMPLATES_VIEW_ALL,
    PERMISSIONS.TEMPLATES_CREATE,
    PERMISSIONS.TEMPLATES_UPDATE,
    PERMISSIONS.TEMPLATES_DELETE,
    
    PERMISSIONS.DEPARTMENTS_VIEW_ALL,
    
    PERMISSIONS.CLIENTS_VIEW_ALL,
    PERMISSIONS.CLIENTS_CREATE,
    PERMISSIONS.CLIENTS_UPDATE,
    PERMISSIONS.CLIENTS_DELETE,
    
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.BUSINESS_CALENDAR_VIEW,
  ],
  
  member: [
    // Member permissions: Can view all pages but cannot perform CRUD operations
    // Only exception: can assign tasks to self and add comments
    PERMISSIONS.USERS_VIEW_ALL, // Can view all users but cannot create/update/delete
    PERMISSIONS.USERS_VIEW_SELF,
    PERMISSIONS.USERS_UPDATE_SELF,
    
    PERMISSIONS.PROJECTS_VIEW_ALL, // Can view all projects but cannot create/update/delete
    PERMISSIONS.PROJECTS_VIEW_ASSIGNED,
    
    PERMISSIONS.TASKS_VIEW_ALL, // Can see all tasks
    PERMISSIONS.TASKS_VIEW_ASSIGNED,
    PERMISSIONS.TASKS_ASSIGN_TO_SELF, // Can only assign to self (no other task operations)
    PERMISSIONS.TASKS_COMMENT, // Can add comments
    
    PERMISSIONS.TEMPLATES_VIEW_ALL, // Can view templates but cannot create/edit/delete
    
    PERMISSIONS.DEPARTMENTS_VIEW_ALL, // Can view departments but cannot create/edit/delete
    
    PERMISSIONS.CLIENTS_VIEW_ALL, // Can view clients but cannot create/edit/delete
    
    PERMISSIONS.SETTINGS_VIEW, // Can view settings but cannot update
    PERMISSIONS.BUSINESS_CALENDAR_VIEW, // Can view calendar but cannot update
  ],
};

// Permission checking utilities
export function hasPermission(userRole: UserRole, permission: Permission): boolean {
  const rolePermissions = ROLE_PERMISSIONS[userRole];
  return rolePermissions.some(
    p => p.resource === permission.resource && p.action === permission.action
  );
}

export function hasAnyPermission(userRole: UserRole, permissions: Permission[]): boolean {
  return permissions.some(permission => hasPermission(userRole, permission));
}

export function hasAllPermissions(userRole: UserRole, permissions: Permission[]): boolean {
  return permissions.every(permission => hasPermission(userRole, permission));
}

// Role hierarchy checking
export function isRoleHigherOrEqual(userRole: UserRole, requiredRole: UserRole): boolean {
  const roleHierarchy: Record<UserRole, number> = {
    member: 1,
    manager: 2,
    admin: 3
  };
  
  return roleHierarchy[userRole] >= roleHierarchy[requiredRole];
}

// UI permission helpers for frontend
export function canViewPage(userRole: UserRole, pageName: string): boolean {
  switch (pageName) {
    case 'dashboard':
    case 'profile':
    case 'projects':
    case 'tasks':
      return true; // Available to all roles
    
    case 'users':
    case 'departments':
    case 'templates':
    case 'clients':
    case 'reports':
    case 'settings':
    case 'business-calendar':
      return userRole === 'admin' || userRole === 'manager'; // Admin and Manager only
    
    default:
      return false;
  }
}

export function canCreateResource(userRole: UserRole, resource: string): boolean {
  switch (resource) {
    case 'users':
      return hasPermission(userRole, PERMISSIONS.USERS_CREATE);
    case 'projects':
      return hasPermission(userRole, PERMISSIONS.PROJECTS_CREATE);
    case 'tasks':
      return hasPermission(userRole, PERMISSIONS.TASKS_CREATE);
    case 'templates':
      return hasPermission(userRole, PERMISSIONS.TEMPLATES_CREATE);
    case 'departments':
      return hasPermission(userRole, PERMISSIONS.DEPARTMENTS_CREATE);
    case 'clients':
      return hasPermission(userRole, PERMISSIONS.CLIENTS_CREATE);
    default:
      return false;
  }
}

export function canUpdateResource(userRole: UserRole, resource: string, isOwner: boolean = false): boolean {
  switch (resource) {
    case 'users':
      return hasPermission(userRole, PERMISSIONS.USERS_UPDATE) || 
             (isOwner && hasPermission(userRole, PERMISSIONS.USERS_UPDATE_SELF));
    case 'projects':
      return hasPermission(userRole, PERMISSIONS.PROJECTS_UPDATE);
    case 'tasks':
      return hasPermission(userRole, PERMISSIONS.TASKS_UPDATE_ALL) ||
             (isOwner && hasPermission(userRole, PERMISSIONS.TASKS_UPDATE_ASSIGNED));
    case 'templates':
      return hasPermission(userRole, PERMISSIONS.TEMPLATES_UPDATE);
    case 'departments':
      return hasPermission(userRole, PERMISSIONS.DEPARTMENTS_UPDATE);
    case 'clients':
      return hasPermission(userRole, PERMISSIONS.CLIENTS_UPDATE);
    default:
      return false;
  }
}

export function canDeleteResource(userRole: UserRole, resource: string): boolean {
  switch (resource) {
    case 'users':
      return hasPermission(userRole, PERMISSIONS.USERS_DELETE);
    case 'projects':
      return hasPermission(userRole, PERMISSIONS.PROJECTS_DELETE);
    case 'tasks':
      return hasPermission(userRole, PERMISSIONS.TASKS_DELETE);
    case 'templates':
      return hasPermission(userRole, PERMISSIONS.TEMPLATES_DELETE);
    case 'departments':
      return hasPermission(userRole, PERMISSIONS.DEPARTMENTS_DELETE);
    case 'clients':
      return hasPermission(userRole, PERMISSIONS.CLIENTS_DELETE);
    default:
      return false;
  }
}

export function canAssignTaskTo(userRole: UserRole, targetUserId: number, currentUserId: number): boolean {
  // Admin and managers can assign to anyone
  if (hasPermission(userRole, PERMISSIONS.TASKS_ASSIGN_TO_ANY)) {
    return true;
  }
  
  // Members can only assign to themselves
  if (hasPermission(userRole, PERMISSIONS.TASKS_ASSIGN_TO_SELF)) {
    return targetUserId === currentUserId;
  }
  
  return false;
}