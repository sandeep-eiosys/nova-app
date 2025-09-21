import type { Request, Response, NextFunction } from 'express';

// Extend Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: number;
        role: string;
        email: string;
        name: string;
      };
    }
  }
}

// Temporary emergency stub - sets fake admin user
export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
  // Emergency stub: set fake admin user to prevent crashes
  req.user = { 
    id: 1, 
    role: 'admin', 
    email: 'admin@example.com', 
    name: 'Admin' 
  };
  next();
};

// Temporary emergency stub - allows all permissions
export const requirePermission = (resource: string, action: string) => {
  return (req: Request, res: Response, next: NextFunction) => {
    // Emergency stub: allow all permissions
    next();
  };
};

// Temporary emergency stub - allows all task assignments
export const canAssignTaskTo = (user: any, assigneeId: number): boolean => {
  // Emergency stub: allow all assignments
  return true;
};