import { useAuth } from "./use-auth";
import { 
  hasPermission, 
  canViewPage, 
  canCreateResource, 
  canUpdateResource, 
  canDeleteResource,
  canAssignTaskTo,
  type UserRole,
  PERMISSIONS 
} from "@shared/rbac";

/**
 * React hook for Role-Based Access Control (RBAC)
 * Provides permission checking utilities based on the current user's role
 */
export const useRBAC = () => {
  const { user } = useAuth();
  
  if (!user) {
    return {
      userRole: null,
      hasPermission: () => false,
      canViewPage: () => false,
      canCreateResource: () => false,
      canUpdateResource: () => false,
      canDeleteResource: () => false,
      canAssignTaskTo: () => false,
      permissions: PERMISSIONS,
    };
  }

  const userRole = user.role as UserRole;

  return {
    userRole,
    
    // Core permission checking
    hasPermission: (permission: { resource: string; action: string }) => 
      hasPermission(userRole, permission),
    
    // Page-level access control
    canViewPage: (pageName: string) => 
      canViewPage(userRole, pageName),
    
    // Resource-level access control
    canCreateResource: (resource: string) => 
      canCreateResource(userRole, resource),
    
    canUpdateResource: (resource: string, isOwner: boolean = false) => 
      canUpdateResource(userRole, resource, isOwner),
    
    canDeleteResource: (resource: string) => 
      canDeleteResource(userRole, resource),
    
    // Task assignment control
    canAssignTaskTo: (targetUserId: number) => 
      canAssignTaskTo(userRole, targetUserId, user.id),
    
    // Direct permission references for convenience
    permissions: PERMISSIONS,
    
    // Role-specific helpers
    isAdmin: () => userRole === 'admin',
    isManager: () => userRole === 'manager',
    isMember: () => userRole === 'member',
    
    // Quick access to common permissions
    canManageUsers: () => hasPermission(userRole, PERMISSIONS.USERS_VIEW_ALL),
    canManageTemplates: () => hasPermission(userRole, PERMISSIONS.TEMPLATES_CREATE),
    canManageProjects: () => hasPermission(userRole, PERMISSIONS.PROJECTS_CREATE),
    canDeleteTasks: () => hasPermission(userRole, PERMISSIONS.TASKS_DELETE),
    canViewAllTasks: () => hasPermission(userRole, PERMISSIONS.TASKS_VIEW_ALL),
    canAssignToAny: () => hasPermission(userRole, PERMISSIONS.TASKS_ASSIGN_TO_ANY),
    canManageSettings: () => hasPermission(userRole, PERMISSIONS.SETTINGS_UPDATE),
    canCommentOnTasks: () => hasPermission(userRole, PERMISSIONS.TASKS_COMMENT),
  };
};

// Hook for specific permission checks (useful for conditional rendering)
export const usePermission = (permission: { resource: string; action: string }) => {
  const { hasPermission } = useRBAC();
  return hasPermission(permission);
};

// Hook for checking if user can access a specific page
export const useCanViewPage = (pageName: string) => {
  const { canViewPage } = useRBAC();
  return canViewPage(pageName);
};

// Hook for resource-level permissions
export const useResourcePermissions = (resource: string) => {
  const { canCreateResource, canUpdateResource, canDeleteResource } = useRBAC();
  
  return {
    canCreate: canCreateResource(resource),
    canUpdate: (isOwner: boolean = false) => canUpdateResource(resource, isOwner),
    canDelete: canDeleteResource(resource),
  };
};