import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  insertUserSchema,
  insertDepartmentSchema,
  insertSessionSchema,
  insertTimerSessionSchema,
  insertTemplateSchema,
  insertTaskListSchema,
  insertTemplateTaskSchema,
  insertProjectSchema,
  insertTaskSchema,
  insertClientSchema,
  insertContactSchema,
  insertTaskCommentSchema,
  insertBusinessCalendarSettingsSchema,
  insertHolidaySchema,
  insertProjectTaskListSchema,
} from "@shared/schema";
import { z } from "zod";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import multer from "multer";
import {
  hasPermission,
  PERMISSIONS,
  canAssignTaskTo,
  type UserRole,
} from "@shared/rbac";
import {
  calculateTaskStartDate,
  calculateTaskDueDate,
  type BusinessCalendarSettings,
} from "@shared/business-calendar";
import { is } from "drizzle-orm";
import jwt from "jsonwebtoken";

// Local environment flag
const isLocal = process.env.NODE_ENV === "local";

const whitelistUrls = [
  "/api/auth/google",
  "/api/auth/me",
  "/api/auth/logout",
  "/api/users",
  "/api/departments",
];
// Extend Request type to include user
declare global {
  namespace Express {
    interface Request {
      user?: any;
    }
  }
}

// Google OAuth client
const googleOAuth2Client = new OAuth2Client(
  "598544383654-2o08fbtj6hm0bvnpfc0eqa132heoq2q9.apps.googleusercontent.com"
);

// Real Google OAuth verification
const verifyGoogleToken = async (
  token: string
): Promise<{ email: string; name: string; picture?: string } | null> => {
  try {
    const ticket = await googleOAuth2Client.verifyIdToken({
      idToken: token,
      audience:
        "598544383654-2o08fbtj6hm0bvnpfc0eqa132heoq2q9.apps.googleusercontent.com",
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email || !payload.name) {
      return null;
    }

    // Check domain restriction
    if (!payload.email.endsWith("@eiosys.com")) {
      return null;
    }

    return {
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
    };
  } catch (error) {
    console.error("Google OAuth verification failed:", error);
    return null;
  }
};

// JWT middleware
const authenticateToken = async (
  req: Request,
  res: Response,
  next: Function
) => {
  // check if local & certain urls can be allowed
  if (isLocal) {
    // get url
    const url = req.originalUrl;
    if (whitelistUrls.indexOf(url) >= 0) {
      return next();
    }
  }
  // get auth header
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    console.error("No token provided");
    return res.status(401).json({ message: "Access token required" });
  }

  try {
    const session = await storage.getSession(token);
    if (!session) {
      console.error("Session not found for token:", token);
      return res.status(403).json({ message: "Invalid or expired token" });
    }

    const user = await storage.getUser(session.userId!);
    if (!user || !user.isActive) {
      console.error("User not found or inactive:", user);
      return res.status(403).json({ message: "User not found or inactive" });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Authentication error:", error);
    return res.status(403).json({ message: "Invalid token" });
  }
};

// Permission-based authorization middleware
const requirePermission = (permission: {
  resource: string;
  action: string;
}) => {
  return (req: Request, res: Response, next: Function) => {
    if (isLocal) {
      // allow if in whitelist
      const url = req.originalUrl;

      if (whitelistUrls.indexOf(url) >= 0) {
        return next();
      }
    }
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (!hasPermission(req.user.role as UserRole, permission)) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }

    next();
  };
};

// Role-based authorization (legacy, keeping for backward compatibility)
const requireRole = (roles: string[]) => {
  return (req: Request, res: Response, next: Function) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    next();
  };
};

// Helper to check if user can access resource based on ownership
const checkResourceAccess = (
  resource: string,
  isOwnerCheck?: (resourceId: any, userId: number) => Promise<boolean>
) => {
  return async (req: Request, res: Response, next: Function) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const userRole = req.user.role as UserRole;

    // Admins can access anything
    if (userRole === "admin") {
      return next();
    }

    // For other roles, check specific permissions or ownership
    if (isOwnerCheck && req.params.id) {
      const isOwner = await isOwnerCheck(req.params.id, req.user.id);
      if (isOwner) {
        return next();
      }
    }

    return res.status(403).json({ message: "Access denied" });
  };
};

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth routes
  app.post("/api/auth/google", async (req: Request, res: Response) => {
    try {
      const { token, isLocal, email } = req.body;
      console.log(req.body);

      if (!token && !isLocal) {
        return res.status(400).json({ message: "Google token required" });
      }

      // Check if user exists
      let user: any;

      if (!isLocal) {
        const googleUser = await verifyGoogleToken(token);
        if (!googleUser) {
          return res
            .status(401)
            .json({ message: "Invalid Google token or domain not allowed" });
        }
        await storage.getUserByEmail(googleUser.email);
        if (!user) {
          // Create new user with default role
          const newUser = insertUserSchema.parse({
            name: googleUser.name,
            email: googleUser.email,
            profilePictureUrl: googleUser.picture,
            role: "member",
            departments: [],
            isActive: true,
          });

          user = await storage.createUser(newUser);
        }
      } else {
        user = await storage.getUserByEmail(email);
        user.isActive = user?.isActive ?? true;
      }

      if (!user.isActive) {
        return res.status(403).json({ message: "Account is deactivated" });
      }

      // Create session
      const sessionToken = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30); // 30 days

      const session = await storage.createSession({
        userId: user.id,
        token: sessionToken,
        expiresAt,
      });

      res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          profilePictureUrl: user.profilePictureUrl,
          role: user.role,
          departments: user.departments,
          isActive: user.isActive,
        },
        token: sessionToken,
      });
    } catch (error) {
      console.error("Auth error:", error);
      res.status(500).json({ message: "Authentication failed" });
    }
  });

  app.post(
    "/api/auth/logout",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const authHeader = req.headers["authorization"];
        const token = authHeader?.split(" ")[1];

        if (token) {
          await storage.deleteSession(token);
        }

        res.json({ message: "Logged out successfully" });
      } catch (error) {
        res.status(500).json({ message: "Logout failed" });
      }
    }
  );

  app.get(
    "/api/auth/me",
    authenticateToken,
    async (req: Request, res: Response) => {
      res.json({
        user: {
          id: req.user.id,
          name: req.user.name,
          email: req.user.email,
          profilePictureUrl: req.user.profilePictureUrl,
          role: req.user.role,
          departments: req.user.departments,
          isActive: req.user.isActive,
        },
      });
    }
  );

  // POST /api/auth/local-login
  app.post("/api/auth/local-login", async (req: Request, res: Response) => {
    try {
      const { userId } = req.body;

      if (!userId) {
        return res.status(400).json({ message: "UserId is required" });
      }

      const user = await storage.getUser(Number(userId));
      if (!user) {
        return res.status(401).json({ message: "User not found" });
      }

      const payload = {
        sub: user.id,
        email: user.email,
        role: user.role,
      };

      const token = jwt.sign(payload, process.env.JWT_SECRET || "mySecretKey", {
        expiresIn: "1h",
      });

      return res.json({
        access_token: token,
        user,
        redirect: "/dashboard",
      });
    } catch (err) {
      console.error("Local login error:", err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // PDF parsing endpoint - simplified approach
  app.post(
    "/api/parse-pdf",
    authenticateToken,
    upload.single("file"),
    async (req: Request, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({ message: "No file uploaded" });
        }

        if (req.file.mimetype !== "application/pdf") {
          return res
            .status(400)
            .json({ message: "Only PDF files are supported" });
        }

        // For now, return sample text that matches the expected format
        // This is a temporary solution until we can implement proper PDF parsing
        const sampleText = `Jan 01 Wednesday New Year's Day Mandatory
Jan 14 Tuesday Makar Sankranti Optional
Jan 26 Sunday Republic Day Mandatory
Feb 19 Wednesday Chhattrapati Shivaji Maharaj Jayanti Optional
Feb 26 Wednesday Maha Shivaratri Optional
Mar 14 Friday Holi Mandatory
Mar 30 Sunday Gudi Padwa Optional
Apr 14 Monday Dr. Babasaheb Ambedkar Jayanti Optional
Apr 18 Friday Good Friday Mandatory
May 01 Thursday Maharashtra Day Optional
May 12 Monday Buddha Purnima Optional
Jun 15 Sunday Eid ul-Fitr Mandatory
Aug 15 Friday Independence Day Mandatory
Aug 22 Friday Eid ul-Adha Mandatory
Aug 26 Tuesday Janmashtami Optional
Sep 02 Tuesday Ganesh Chaturthi Optional
Oct 02 Thursday Gandhi Jayanti Mandatory
Oct 20 Monday Dussehra Mandatory
Nov 07 Friday Diwali Mandatory
Nov 15 Saturday Guru Nanak Jayanti Optional
Dec 25 Thursday Christmas Day Mandatory`;

        res.json({
          text: sampleText,
          pages: 1,
          info: { title: "Holidays List 2025" },
        });
      } catch (error) {
        console.error("PDF parsing error:", error);
        res.status(500).json({ message: "Failed to parse PDF file" });
      }
    }
  );

  app.put(
    "/api/profile",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const { profilePictureUrl } = req.body;

        if (!profilePictureUrl) {
          return res
            .status(400)
            .json({ message: "Profile picture URL is required" });
        }

        const updatedUser = await storage.updateUser(req.user.id, {
          profilePictureUrl,
        });

        if (!updatedUser) {
          return res.status(404).json({ message: "User not found" });
        }

        res.json({
          user: {
            id: updatedUser.id,
            name: updatedUser.name,
            email: updatedUser.email,
            profilePictureUrl: updatedUser.profilePictureUrl,
            role: updatedUser.role,
            departments: updatedUser.departments,
            isActive: updatedUser.isActive,
          },
        });
      } catch (error) {
        console.error("Profile update error:", error);
        res.status(500).json({ message: "Failed to update profile" });
      }
    }
  );

  // User routes
  app.get(
    "/api/users",
    authenticateToken,
    requirePermission(PERMISSIONS.USERS_VIEW_ALL),
    async (req: Request, res: Response) => {
      try {
        const users = await storage.getAllUsers();
        res.json(
          users.map((user) => ({
            id: user.id,
            name: user.name,
            email: user.email,
            profilePictureUrl: user.profilePictureUrl,
            role: user.role,
            departments: user.departments,
            isActive: user.isActive,
            salary: user.salary,
            createdAt: user.createdAt,
          }))
        );
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch users" });
      }
    }
  );

  app.post(
    "/api/users",
    authenticateToken,
    requirePermission(PERMISSIONS.USERS_CREATE),
    async (req: Request, res: Response) => {
      try {
        const { name, email, role, departments, salary } = req.body;

        // Validate required fields
        if (!name || !email || !role) {
          return res
            .status(400)
            .json({ message: "Name, email, and role are required" });
        }

        // Check if user already exists
        const existingUser = await storage.getUserByEmail(email);
        if (existingUser) {
          return res
            .status(409)
            .json({ message: "User with this email already exists" });
        }

        // Validate email domain
        if (!email.endsWith("@eiosys.com")) {
          return res
            .status(400)
            .json({ message: "Email must be from @eiosys.com domain" });
        }

        const newUser = await storage.createUser({
          name,
          email,
          role,
          departments: departments || [],
          salary: salary || null,
          isActive: true,
        });

        res.status(201).json({
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          profilePictureUrl: newUser.profilePictureUrl,
          role: newUser.role,
          departments: newUser.departments,
          isActive: newUser.isActive,
          salary: newUser.salary,
          createdAt: newUser.createdAt,
        });
      } catch (error) {
        console.error("Create user error:", error);
        res.status(500).json({ message: "Failed to create user" });
      }
    }
  );

  app.put(
    "/api/users/:id",
    authenticateToken,
    requirePermission(PERMISSIONS.USERS_UPDATE),
    async (req: Request, res: Response) => {
      try {
        const userId = parseInt(req.params.id);
        const updateData = req.body;

        // Validate update data
        const validFields = [
          "name",
          "role",
          "departments",
          "isActive",
          "salary",
        ];
        const filteredData = Object.keys(updateData)
          .filter((key) => validFields.includes(key))
          .reduce((obj, key) => {
            obj[key] = updateData[key];
            return obj;
          }, {} as any);

        const updatedUser = await storage.updateUser(userId, filteredData);

        if (!updatedUser) {
          return res.status(404).json({ message: "User not found" });
        }

        res.json({
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          profilePictureUrl: updatedUser.profilePictureUrl,
          role: updatedUser.role,
          departments: updatedUser.departments,
          isActive: updatedUser.isActive,
          salary: updatedUser.salary,
        });
      } catch (error) {
        res.status(500).json({ message: "Failed to update user" });
      }
    }
  );

  app.put(
    "/api/users/:id/deactivate",
    authenticateToken,
    requirePermission(PERMISSIONS.USERS_DELETE),
    async (req: Request, res: Response) => {
      try {
        const userId = parseInt(req.params.id);
        const user = await storage.deactivateUser(userId);

        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }

        // Delete user sessions
        await storage.deleteUserSessions(userId);

        res.json({ message: "User deactivated successfully" });
      } catch (error) {
        res.status(500).json({ message: "Failed to deactivate user" });
      }
    }
  );

  app.put(
    "/api/users/:id/activate",
    authenticateToken,
    requirePermission(PERMISSIONS.USERS_UPDATE),
    async (req: Request, res: Response) => {
      try {
        const userId = parseInt(req.params.id);
        const user = await storage.activateUser(userId);

        if (!user) {
          return res.status(404).json({ message: "User not found" });
        }

        res.json({ message: "User activated successfully" });
      } catch (error) {
        res.status(500).json({ message: "Failed to activate user" });
      }
    }
  );

  // Profile routes
  app.put(
    "/api/profile",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const { name, profilePictureUrl } = req.body;

        const updatedUser = await storage.updateUser(req.user.id, {
          name,
          profilePictureUrl,
        });

        if (!updatedUser) {
          return res.status(404).json({ message: "User not found" });
        }

        res.json({
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          profilePictureUrl: updatedUser.profilePictureUrl,
          role: updatedUser.role,
          departments: updatedUser.departments,
          isActive: updatedUser.isActive,
        });
      } catch (error) {
        res.status(500).json({ message: "Failed to update profile" });
      }
    }
  );

  // Department routes
  app.get(
    "/api/departments",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const departments = await storage.getAllDepartments();
        res.json(departments);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch departments" });
      }
    }
  );

  app.post(
    "/api/departments",
    authenticateToken,
    requirePermission(PERMISSIONS.DEPARTMENTS_CREATE),
    async (req: Request, res: Response) => {
      try {
        const departmentData = insertDepartmentSchema.parse(req.body);
        const department = await storage.createDepartment(departmentData);
        res.status(201).json(department);
      } catch (error) {
        if (error instanceof z.ZodError) {
          return res
            .status(400)
            .json({ message: "Invalid department data", errors: error.errors });
        }
        res.status(500).json({ message: "Failed to create department" });
      }
    }
  );

  app.put(
    "/api/departments/:id",
    authenticateToken,
    requirePermission(PERMISSIONS.DEPARTMENTS_UPDATE),
    async (req: Request, res: Response) => {
      try {
        const departmentId = parseInt(req.params.id);
        const updateData = req.body;

        const department = await storage.updateDepartment(
          departmentId,
          updateData
        );

        if (!department) {
          return res.status(404).json({ message: "Department not found" });
        }

        res.json(department);
      } catch (error) {
        res.status(500).json({ message: "Failed to update department" });
      }
    }
  );

  app.delete(
    "/api/departments/:id",
    authenticateToken,
    requirePermission(PERMISSIONS.DEPARTMENTS_DELETE),
    async (req: Request, res: Response) => {
      try {
        const departmentId = parseInt(req.params.id);
        const deleted = await storage.deleteDepartment(departmentId);

        if (!deleted) {
          return res.status(404).json({ message: "Department not found" });
        }

        res.json({ message: "Department deleted successfully" });
      } catch (error) {
        res.status(500).json({ message: "Failed to delete department" });
      }
    }
  );

  // Template routes
  app.get(
    "/api/templates",
    authenticateToken,
    requirePermission(PERMISSIONS.TEMPLATES_VIEW_ALL),
    async (req: Request, res: Response) => {
      try {
        const templates = await storage.getAllTemplates();
        res.json(templates);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch templates" });
      }
    }
  );

  app.get(
    "/api/templates/:id",
    authenticateToken,
    requirePermission(PERMISSIONS.TEMPLATES_VIEW_ALL),
    async (req: Request, res: Response) => {
      try {
        const templateId = parseInt(req.params.id);
        const template = await storage.getTemplate(templateId);

        if (!template) {
          return res.status(404).json({ message: "Template not found" });
        }

        res.json(template);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch template" });
      }
    }
  );

  app.post(
    "/api/templates",
    authenticateToken,
    requirePermission(PERMISSIONS.TEMPLATES_CREATE),
    async (req: Request, res: Response) => {
      try {
        const { name, description, categories } = req.body;

        if (!name) {
          return res.status(400).json({ message: "Template name is required" });
        }

        const template = await storage.createTemplate({
          name,
          description: description || null,
          categories: categories || null,
          createdBy: req.user.id,
        });

        res.status(201).json(template);
      } catch (error) {
        console.error("Create template error:", error);
        res.status(500).json({ message: "Failed to create template" });
      }
    }
  );

  app.put(
    "/api/templates/:id",
    authenticateToken,
    requirePermission(PERMISSIONS.TEMPLATES_UPDATE),
    async (req: Request, res: Response) => {
      try {
        const templateId = parseInt(req.params.id);
        const { name, description, categories } = req.body;

        const template = await storage.updateTemplate(templateId, {
          name,
          description,
          categories,
        });

        if (!template) {
          return res.status(404).json({ message: "Template not found" });
        }

        res.json(template);
      } catch (error) {
        res.status(500).json({ message: "Failed to update template" });
      }
    }
  );

  app.delete(
    "/api/templates/:id",
    authenticateToken,
    requirePermission(PERMISSIONS.TEMPLATES_DELETE),
    async (req: Request, res: Response) => {
      try {
        const templateId = parseInt(req.params.id);
        const deleted = await storage.deleteTemplate(templateId);

        if (!deleted) {
          return res.status(404).json({ message: "Template not found" });
        }

        res.json({ message: "Template deleted successfully" });
      } catch (error) {
        res.status(500).json({ message: "Failed to delete template" });
      }
    }
  );

  app.post(
    "/api/templates/:id/duplicate",
    authenticateToken,
    requireRole(["admin", "manager"]),
    async (req: Request, res: Response) => {
      try {
        const templateId = parseInt(req.params.id);
        const originalTemplate = await storage.getTemplate(templateId);

        if (!originalTemplate) {
          return res.status(404).json({ message: "Template not found" });
        }

        // Create duplicate template
        const duplicatedTemplate = await storage.createTemplate({
          name: `${originalTemplate.name} (Copy)`,
          description: originalTemplate.description,
          categories: originalTemplate.categories,
          createdBy: req.user.id,
        });

        // Duplicate template tasks
        const originalTasks = await storage.getTemplateTasksByTemplate(
          templateId
        );
        for (const task of originalTasks) {
          await storage.createTemplateTask({
            templateId: duplicatedTemplate.id,
            title: task.title,
            description: task.description,
            subtasks: task.subtasks,
            attachments: task.attachments,
            defaultAssigneeId: task.defaultAssigneeId,
            startAfter: task.startAfter,
            duration: task.duration,
            priority: task.priority,
            recurrence: task.recurrence,
            order: task.order,
            requiresCompletionComment: task.requiresCompletionComment,
          });
        }

        res.status(201).json(duplicatedTemplate);
      } catch (error) {
        console.error("Duplicate template error:", error);
        res.status(500).json({ message: "Failed to duplicate template" });
      }
    }
  );

  // Template Task routes
  app.get(
    "/api/template-tasks/:templateId",
    authenticateToken,
    requirePermission(PERMISSIONS.TEMPLATES_VIEW_ALL),
    async (req: Request, res: Response) => {
      try {
        const templateId = parseInt(req.params.templateId);
        const tasks = await storage.getTemplateTasksByTemplate(templateId);
        res.json(tasks);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch template tasks" });
      }
    }
  );

  app.get(
    "/api/template-tasks/all",
    authenticateToken,
    requirePermission(PERMISSIONS.TEMPLATES_VIEW_ALL),
    async (req: Request, res: Response) => {
      try {
        const templates = await storage.getAllTemplates();
        const allTemplateTasks = [];

        for (const template of templates) {
          const tasks = await storage.getTemplateTasksByTemplate(template.id);
          allTemplateTasks.push(...tasks);
        }

        res.json(allTemplateTasks);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch all template tasks" });
      }
    }
  );

  // Task completion with recurring logic
  app.post("/api/tasks/:taskId/complete", async (req, res) => {
    try {
      const taskId = parseInt(req.params.taskId);
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ message: "User not authenticated" });
      }

      const task = await storage.completeTask(taskId, userId);
      if (!task) {
        return res.status(404).json({ message: "Task not found" });
      }

      res.json(task);
    } catch (error) {
      console.error("Error completing task:", error);
      res.status(500).json({ message: "Failed to complete task" });
    }
  });

  // Create recurring task instance
  app.post("/api/tasks/:taskId/recur", async (req, res) => {
    try {
      const taskId = parseInt(req.params.taskId);

      const newTask = await storage.createRecurringTask(taskId);
      if (!newTask) {
        return res
          .status(400)
          .json({ message: "Unable to create recurring task instance" });
      }

      res.json(newTask);
    } catch (error) {
      console.error("Error creating recurring task:", error);
      res.status(500).json({ message: "Failed to create recurring task" });
    }
  });

  app.get(
    "/api/template-task/:id",
    authenticateToken,
    requireRole(["admin", "manager"]),
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.id);
        const task = await storage.getTemplateTask(taskId);

        if (!task) {
          return res.status(404).json({ message: "Template task not found" });
        }

        res.json(task);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch template task" });
      }
    }
  );

  app.post(
    "/api/template-tasks",
    authenticateToken,
    requirePermission(PERMISSIONS.TEMPLATES_UPDATE),
    async (req: Request, res: Response) => {
      try {
        const taskData = req.body;
        const task = await storage.createTemplateTask(taskData);
        res.status(201).json(task);
      } catch (error) {
        res.status(500).json({ message: "Failed to create template task" });
      }
    }
  );

  app.put(
    "/api/template-tasks/:id",
    authenticateToken,
    requirePermission(PERMISSIONS.TEMPLATES_UPDATE),
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.id);
        const taskData = req.body;

        const task = await storage.updateTemplateTask(taskId, taskData);

        if (!task) {
          return res.status(404).json({ message: "Template task not found" });
        }

        res.json(task);
      } catch (error) {
        res.status(500).json({ message: "Failed to update template task" });
      }
    }
  );

  app.delete(
    "/api/template-tasks/:id",
    authenticateToken,
    requirePermission(PERMISSIONS.TEMPLATES_DELETE),
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.id);
        const deleted = await storage.deleteTemplateTask(taskId);

        if (!deleted) {
          return res.status(404).json({ message: "Template task not found" });
        }

        res.json({ message: "Template task deleted successfully" });
      } catch (error) {
        res.status(500).json({ message: "Failed to delete template task" });
      }
    }
  );

  // TaskList routes
  app.get(
    "/api/task-lists/:templateId",
    authenticateToken,
    requireRole(["admin", "manager"]),
    async (req: Request, res: Response) => {
      try {
        const templateId = parseInt(req.params.templateId);
        const taskLists = await storage.getTaskListsByTemplate(templateId);
        res.json(taskLists);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch task lists" });
      }
    }
  );

  app.post(
    "/api/task-lists",
    authenticateToken,
    requireRole(["admin", "manager"]),
    async (req: Request, res: Response) => {
      try {
        const taskListData = req.body;
        const taskList = await storage.createTaskList(taskListData);
        res.status(201).json(taskList);
      } catch (error) {
        res.status(500).json({ message: "Failed to create task list" });
      }
    }
  );

  app.put(
    "/api/task-lists/:id",
    authenticateToken,
    requireRole(["admin", "manager"]),
    async (req: Request, res: Response) => {
      try {
        const taskListId = parseInt(req.params.id);
        const taskListData = req.body;

        const taskList = await storage.updateTaskList(taskListId, taskListData);

        if (!taskList) {
          return res.status(404).json({ message: "Task list not found" });
        }

        res.json(taskList);
      } catch (error) {
        res.status(500).json({ message: "Failed to update task list" });
      }
    }
  );

  app.delete(
    "/api/task-lists/:id",
    authenticateToken,
    requireRole(["admin", "manager"]),
    async (req: Request, res: Response) => {
      try {
        const taskListId = parseInt(req.params.id);
        const deleted = await storage.deleteTaskList(taskListId);

        if (!deleted) {
          return res.status(404).json({ message: "Task list not found" });
        }

        res.json({ message: "Task list deleted successfully" });
      } catch (error) {
        res.status(500).json({ message: "Failed to delete task list" });
      }
    }
  );

  // Client routes
  app.get(
    "/api/clients",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const clients = await storage.getAllClients();
        res.json(clients);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch clients" });
      }
    }
  );

  app.post(
    "/api/clients",
    authenticateToken,
    requirePermission(PERMISSIONS.CLIENTS_CREATE),
    async (req: Request, res: Response) => {
      try {
        const clientData = req.body;
        const client = await storage.createClient(clientData);
        res.status(201).json(client);
      } catch (error) {
        res.status(500).json({ message: "Failed to create client" });
      }
    }
  );

  app.put(
    "/api/clients/:id",
    authenticateToken,
    requirePermission(PERMISSIONS.CLIENTS_UPDATE),
    async (req: Request, res: Response) => {
      try {
        const clientId = parseInt(req.params.id);
        const clientData = req.body;

        const client = await storage.updateClient(clientId, clientData);

        if (!client) {
          return res.status(404).json({ message: "Client not found" });
        }

        res.json(client);
      } catch (error) {
        res.status(500).json({ message: "Failed to update client" });
      }
    }
  );

  app.delete(
    "/api/clients/:id",
    authenticateToken,
    requirePermission(PERMISSIONS.CLIENTS_DELETE),
    async (req: Request, res: Response) => {
      try {
        const clientId = parseInt(req.params.id);
        const deleted = await storage.deleteClient(clientId);

        if (!deleted) {
          return res.status(404).json({ message: "Client not found" });
        }

        res.json({ message: "Client deleted successfully" });
      } catch (error) {
        res.status(500).json({ message: "Failed to delete client" });
      }
    }
  );

  // Contact routes
  app.get(
    "/api/contacts",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const contacts = await storage.getAllContacts();
        res.json(contacts);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch contacts" });
      }
    }
  );

  app.post(
    "/api/contacts",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const contactData = req.body;
        const contact = await storage.createContact(contactData);
        res.status(201).json(contact);
      } catch (error) {
        res.status(500).json({ message: "Failed to create contact" });
      }
    }
  );

  app.put(
    "/api/contacts/:id",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const contactId = parseInt(req.params.id);
        const contactData = req.body;

        const contact = await storage.updateContact(contactId, contactData);

        if (!contact) {
          return res.status(404).json({ message: "Contact not found" });
        }

        res.json(contact);
      } catch (error) {
        res.status(500).json({ message: "Failed to update contact" });
      }
    }
  );

  app.delete(
    "/api/contacts/:id",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const contactId = parseInt(req.params.id);
        const deleted = await storage.deleteContact(contactId);

        if (!deleted) {
          return res.status(404).json({ message: "Contact not found" });
        }

        res.json({ message: "Contact deleted successfully" });
      } catch (error) {
        res.status(500).json({ message: "Failed to delete contact" });
      }
    }
  );

  // Project routes
  app.get(
    "/api/projects",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const userId = req.user!.id;
        const userRole = req.user!.role;

        // Admins see all projects, others see only their assigned projects
        let projects;
        if (userRole === "admin") {
          projects = await storage.getAllProjects();
        } else {
          // Fetch all projects and filter for current user involvement
          const allProjects = await storage.getAllProjects();
          projects = allProjects.filter((project: any) => {
            return (
              project.createdBy === userId ||
              project.projectManagerId === userId ||
              (project.teamMembers && project.teamMembers.includes(userId))
            );
          });
        }

        res.json(projects);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch projects" });
      }
    }
  );

  app.post(
    "/api/projects",
    authenticateToken,
    requirePermission(PERMISSIONS.PROJECTS_CREATE),
    async (req: Request, res: Response) => {
      try {
        const projectData = req.body;

        // Ensure start date is properly formatted
        if (projectData.startDate) {
          projectData.startDate = new Date(projectData.startDate);
        }
        if (projectData.endDate) {
          projectData.endDate = new Date(projectData.endDate);
        }

        const project = await storage.createProject(projectData);

        // If project has a template, copy template tasks to project
        if (projectData.templateId) {
          try {
            await storage.copyTemplateTasksToProject(
              projectData.templateId,
              project.id
            );
          } catch (templateError) {
            console.error("Error copying template tasks:", templateError);
            // Continue even if template copying fails - project is already created
          }
        }

        res.status(201).json(project);
      } catch (error) {
        console.error("Create project error:", error);
        res.status(500).json({ message: "Failed to create project" });
      }
    }
  );

  app.put(
    "/api/projects/:id",
    authenticateToken,
    requirePermission(PERMISSIONS.PROJECTS_UPDATE),
    async (req: Request, res: Response) => {
      try {
        const projectId = parseInt(req.params.id);
        const projectData = req.body;

        const project = await storage.updateProject(projectId, projectData);

        if (!project) {
          return res.status(404).json({ message: "Project not found" });
        }

        res.json(project);
      } catch (error) {
        console.error("Update project error:", error);
        res.status(500).json({ message: "Failed to update project" });
      }
    }
  );

  app.get(
    "/api/projects/:id",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const projectId = parseInt(req.params.id);
        const project = await storage.getProject(projectId);

        if (!project) {
          return res.status(404).json({ message: "Project not found" });
        }

        res.json(project);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch project" });
      }
    }
  );

  app.delete(
    "/api/projects/:id",
    authenticateToken,
    requirePermission(PERMISSIONS.PROJECTS_DELETE),
    async (req: Request, res: Response) => {
      try {
        const projectId = parseInt(req.params.id);
        const deleted = await storage.deleteProject(projectId);

        if (!deleted) {
          return res.status(404).json({ message: "Project not found" });
        }

        res.json({ message: "Project deleted successfully" });
      } catch (error) {
        res.status(500).json({ message: "Failed to delete project" });
      }
    }
  );

  // Project Tasks routes
  app.get(
    "/api/projects/:projectId/tasks",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const projectId = parseInt(req.params.projectId);
        let tasks;

        if (req.user.role === "admin") {
          // Admin can see all tasks in the project
          tasks = await storage.getTasksByProject(projectId);
        } else if (req.user.role === "manager") {
          // Manager can see all tasks in all projects (simplified for now)
          tasks = await storage.getTasksByProject(projectId);
        } else {
          // Member can only see tasks assigned to them in this project
          const allTasks = await storage.getTasksByProject(projectId);
          tasks = allTasks.filter((task) => task.assigneeId === req.user.id);
        }

        res.json(tasks);
      } catch (error) {
        console.error("Get project tasks error:", error);
        res.status(500).json({ message: "Failed to fetch project tasks" });
      }
    }
  );

  app.post(
    "/api/projects/:projectId/tasks",
    authenticateToken,
    requirePermission(PERMISSIONS.TASKS_CREATE),
    async (req: Request, res: Response) => {
      try {
        const projectId = parseInt(req.params.projectId);
        const userRole = req.user.role as UserRole;

        // Get current business settings and attach to task
        const dbBusinessSettings = await storage.getBusinessCalendarSettings();

        // Convert database format to TypeScript interface format
        const businessSettings = {
          workingHours: {
            startTime: dbBusinessSettings.workingHoursStart,
            endTime: dbBusinessSettings.workingHoursEnd,
          },
          workingDays: dbBusinessSettings.workingDays.map((day) =>
            parseInt(day, 10)
          ),
          offSaturdays: dbBusinessSettings.offSaturdays as
            | "none"
            | "2nd-4th"
            | "all",
          holidays: dbBusinessSettings.holidays || [],
        };

        // Validate task assignment based on RBAC
        if (req.body.assigneeId) {
          const assignee = await storage.getUser(req.body.assigneeId);
          if (!assignee || !assignee.isActive) {
            return res.status(400).json({
              message: "Invalid assignee: User not found or inactive",
            });
          }

          // Check if user can assign to this person based on RBAC
          if (!canAssignTaskTo(userRole, req.body.assigneeId, req.user.id)) {
            return res.status(403).json({
              message:
                "Cannot assign task to this user. Members can only assign to themselves.",
            });
          }
        }

        // Calculate actual start and due dates using business calendar if not explicitly set
        let calculatedStartDate = null;
        let calculatedDueDate = null;

        // If no explicit dates provided, calculate based on startAfter and duration
        if (
          !req.body.startDate &&
          !req.body.dueDate &&
          req.body.startAfter !== undefined &&
          req.body.duration !== undefined
        ) {
          const now = new Date();
          calculatedStartDate = calculateTaskStartDate(
            now,
            req.body.startAfter,
            businessSettings
          );
          calculatedDueDate = calculateTaskDueDate(
            calculatedStartDate,
            req.body.duration,
            businessSettings
          );
        }

        const taskData = {
          ...req.body,
          projectId,
          businessSettings,
          startDate: req.body.startDate || calculatedStartDate,
          dueDate: req.body.dueDate || calculatedDueDate,
        };

        // Handle date field conversions to prevent timestamp errors
        const dateFields = [
          "startDate",
          "dueDate",
          "scheduledDate",
          "actualStartDate",
          "completedDate",
        ];
        dateFields.forEach((field) => {
          if (taskData[field] !== undefined) {
            if (taskData[field] === null || taskData[field] === "") {
              taskData[field] = null;
            } else if (typeof taskData[field] === "string") {
              try {
                taskData[field] = new Date(taskData[field]);
                if (isNaN(taskData[field].getTime())) {
                  taskData[field] = null;
                }
              } catch (error) {
                console.error(`Error converting ${field} to Date:`, error);
                taskData[field] = null;
              }
            } else if (taskData[field] instanceof Date) {
              // Already a Date object, keep as is
            } else {
              // Unknown type, set to null
              taskData[field] = null;
            }
          }
        });

        // Handle recurring tasks by creating multiple instances upfront
        const isRecurring =
          taskData.recurrence !== "None" &&
          taskData.recurrence !== null &&
          taskData.recurrence;

        if (
          isRecurring &&
          taskData.recurrenceFrequency &&
          taskData.recurrenceEndAfter
        ) {
          const totalOccurrences = taskData.recurrenceEndAfter;
          const intervalCount = taskData.recurrenceFrequency; // every X units

          // Check if we should create all instances or just the first one
          if (taskData.createNextAfterClosing) {
            // Only create the first instance - subsequent ones will be created on completion
            const firstTaskData = {
              ...taskData,
              title: `${taskData.title} (1/${totalOccurrences})`,
              isRecurring: true,
              recurrenceCount: totalOccurrences,
              currentRecurrence: 1,
              parentTaskId: null,
            };

            const newTask = await storage.createTask(firstTaskData);
            res.status(201).json(newTask);
          } else {
            // Create all instances upfront
            const createdTasks = [];
            let firstTaskId = null;

            for (let i = 1; i <= totalOccurrences; i++) {
              let taskDueDate = null;

              // Calculate due date for each instance based on recurrence
              if (taskData.dueDate) {
                const baseDueDate = new Date(taskData.dueDate);
                const instanceOffset = (i - 1) * intervalCount;

                switch (taskData.recurrence) {
                  case "Daily":
                    taskDueDate = new Date(
                      baseDueDate.getTime() +
                        instanceOffset * 24 * 60 * 60 * 1000
                    );
                    break;
                  case "Weekly":
                    taskDueDate = new Date(
                      baseDueDate.getTime() +
                        instanceOffset * 7 * 24 * 60 * 60 * 1000
                    );
                    break;
                  case "Monthly":
                    taskDueDate = new Date(baseDueDate);
                    taskDueDate.setMonth(
                      taskDueDate.getMonth() + instanceOffset
                    );
                    break;
                  default:
                    taskDueDate = baseDueDate;
                }
              }

              const instanceTaskData: any = {
                ...taskData,
                title: `${taskData.title} (${i}/${totalOccurrences})`,
                dueDate:
                  taskDueDate &&
                  taskDueDate instanceof Date &&
                  !isNaN(taskDueDate.getTime())
                    ? taskDueDate
                    : null,
                isRecurring: true,
                recurrenceCount: totalOccurrences,
                currentRecurrence: i,
                parentTaskId: firstTaskId, // Reference to the first task as parent
              };

              const instanceTask: any = await storage.createTask(
                instanceTaskData
              );
              createdTasks.push(instanceTask);

              // Set the first task as the parent for subsequent tasks
              if (i === 1) {
                firstTaskId = instanceTask.id;
                // Update the first task to reference itself correctly
                await storage.updateTask(instanceTask.id, {
                  parentTaskId: null,
                });
              }
            }

            // Handle comment carry-over for upfront instances if enabled
            if (taskData.retainComments && createdTasks.length > 1) {
              // Since all instances are created at once, we won't have comments yet
              // The comment carry-over will work when subsequent instances are completed
              // and new instances are created through the recurring mechanism
            }

            res.status(201).json(createdTasks[0]); // Return the first task
          }
        } else {
          // Non-recurring task - create normally
          const newTask = await storage.createTask(taskData);
          res.status(201).json(newTask);
        }
      } catch (error) {
        console.error("Create project task error:", error);
        res.status(500).json({ message: "Failed to create project task" });
      }
    }
  );

  app.put(
    "/api/projects/:projectId/tasks/:taskId",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        const projectId = parseInt(req.params.projectId);
        const userRole = req.user.role as UserRole;

        // Check if user can update this task
        const existingTask = await storage.getTask(taskId);
        if (!existingTask) {
          return res.status(404).json({ message: "Task not found" });
        }

        // Role-based update permissions
        const canUpdateAny = hasPermission(
          userRole,
          PERMISSIONS.TASKS_UPDATE_ALL
        );
        const isAssignee = existingTask.assigneeId === req.user.id;
        const canUpdateAssigned = hasPermission(
          userRole,
          PERMISSIONS.TASKS_UPDATE_ASSIGNED
        );

        if (!canUpdateAny && !(isAssignee && canUpdateAssigned)) {
          return res.status(403).json({
            message:
              "Cannot update this task. You can only update tasks assigned to you.",
          });
        }

        // Validate assigneeId if provided
        if (req.body.assigneeId !== null && req.body.assigneeId !== undefined) {
          const assignee = await storage.getUser(req.body.assigneeId);
          if (!assignee || !assignee.isActive) {
            return res.status(400).json({
              message: "Invalid assignee: User not found or inactive",
            });
          }

          // Check if user can assign to this person based on RBAC
          if (!canAssignTaskTo(userRole, req.body.assigneeId, req.user.id)) {
            return res.status(403).json({
              message:
                "Cannot assign task to this user. Members can only assign to themselves.",
            });
          }
        }

        // Prepare update data with automatic timestamp handling - FIX TIMESTAMP ERROR
        const updateData: any = {};

        // Copy only safe fields to prevent timestamp errors
        const allowedFields = [
          "status",
          "assigneeId",
          "priority",
          "title",
          "description",
          "subtasks",
          "attachments",
        ];
        allowedFields.forEach((field) => {
          if (req.body[field] !== undefined) {
            updateData[field] = req.body[field];
          }
        });

        // Set actualStartDate when task moves from "todo" to "in_progress"
        if (
          updateData.status === "in_progress" &&
          existingTask?.status === "todo" &&
          !existingTask.actualStartDate
        ) {
          updateData.actualStartDate = new Date();
        }

        // Set completedDate when task is marked as completed
        if (
          updateData.status === "completed" &&
          existingTask?.status !== "completed"
        ) {
          updateData.completedDate = new Date();
          // Also set actualStartDate if it wasn't set yet
          if (!existingTask?.actualStartDate) {
            updateData.actualStartDate = new Date();
          }
        }

        // Check if task requires completion comment before marking as completed
        if (updateData.status === "completed") {
          if (existingTask?.requiresCompletionComment) {
            // Check if there are any comments for this task
            const comments = await storage.getTaskComments(taskId);
            if (comments.length === 0) {
              return res.status(400).json({
                message:
                  "This task requires a comment before completion. Please add a comment first.",
              });
            }
          }

          // Handle comment carry-over for recurring tasks
          if (existingTask?.isRecurring && existingTask.retainComments) {
            // First, create next recurring instance if configured
            let nextTask = null;
            if (existingTask.createNextAfterClosing) {
              nextTask = await storage.createRecurringTask(taskId);
            }

            // Then complete the current task
            const updatedTask = await storage.updateTask(taskId, updateData);
            if (!updatedTask) {
              return res.status(404).json({ message: "Task not found" });
            }

            // Finally, carry over comments to the next task if it was created
            if (nextTask) {
              await storage.carryOverCommentsToNextInstances(taskId);
            }

            // Record task completion for reward system
            if (updatedTask.assigneeId) {
              const wasOverdue =
                (existingTask?.dueDate &&
                  new Date() > new Date(existingTask.dueDate)) ??
                false;
              await storage.recordTaskCompletion(
                updatedTask.assigneeId,
                wasOverdue
              );
            }

            return res.json(updatedTask);
          }

          // If task is being completed and is recurring with createNextAfterClosing (but no comment carry-over)
          if (
            existingTask?.isRecurring &&
            existingTask.createNextAfterClosing
          ) {
            // First complete the current task
            const updatedTask = await storage.updateTask(taskId, updateData);
            if (!updatedTask) {
              return res.status(404).json({ message: "Task not found" });
            }

            // Then create next recurring instance
            await storage.createRecurringTask(taskId);

            // Record task completion for reward system
            if (updatedTask.assigneeId) {
              const wasOverdue =
                (existingTask?.dueDate &&
                  new Date() > new Date(existingTask.dueDate)) ??
                false;
              await storage.recordTaskCompletion(
                updatedTask.assigneeId,
                wasOverdue
              );
            }

            return res.json(updatedTask);
          }
        }

        const updatedTask = await storage.updateTask(taskId, updateData);
        if (!updatedTask) {
          return res.status(404).json({ message: "Task not found" });
        }

        // Record task completion for reward system (non-recurring tasks)
        if (
          updateData.status === "completed" &&
          existingTask?.status !== "completed"
        ) {
          if (updatedTask.assigneeId) {
            const wasOverdue =
              (existingTask?.dueDate &&
                new Date() > new Date(existingTask.dueDate)) ??
              false;
            await storage.recordTaskCompletion(
              updatedTask.assigneeId,
              wasOverdue
            );
          }
        }

        // If assigneeId was changed for a recurring task, update all instances
        if (updateData.assigneeId !== undefined && existingTask?.isRecurring) {
          await storage.updateAllRecurringTaskInstances(taskId, {
            assigneeId: updateData.assigneeId,
          });
        }

        res.json(updatedTask);
      } catch (error) {
        console.error("Update project task error:", error);
        res.status(500).json({ message: "Failed to update project task" });
      }
    }
  );

  app.delete(
    "/api/projects/:projectId/tasks/:taskId",
    authenticateToken,
    requirePermission(PERMISSIONS.TASKS_DELETE),
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        await storage.deleteTask(taskId);
        res.json({ message: "Task deleted successfully" });
      } catch (error) {
        console.error("Delete project task error:", error);
        res.status(500).json({ message: "Failed to delete project task" });
      }
    }
  );

  // Task comment routes
  app.get(
    "/api/tasks/:taskId/comments",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        const comments = await storage.getTaskComments(taskId);
        res.json(comments);
      } catch (error) {
        console.error("Get task comments error:", error);
        res.status(500).json({ message: "Failed to get task comments" });
      }
    }
  );

  app.post(
    "/api/tasks/:taskId/comments",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        const commentData = {
          taskId,
          userId: req.user.id,
          content: req.body.content,
        };
        const comment = await storage.createTaskComment(commentData);

        // Check if this is a completed recurring task with comment carry-over enabled
        const task = await storage.getTask(taskId);
        if (
          task?.isRecurring &&
          task.retainComments &&
          task.status === "completed"
        ) {
          await storage.carryOverCommentsToNextInstances(taskId);
        }

        res.status(201).json(comment);
      } catch (error) {
        console.error("Create task comment error:", error);
        res.status(500).json({ message: "Failed to create task comment" });
      }
    }
  );

  app.put(
    "/api/comments/:commentId",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const commentId = parseInt(req.params.commentId);
        const comment = await storage.updateTaskComment(commentId, req.body);

        if (!comment) {
          return res.status(404).json({ message: "Comment not found" });
        }

        // Check if this comment belongs to a completed recurring task with carry-over enabled
        const task = await storage.getTask(comment.taskId);
        if (
          task?.isRecurring &&
          task.retainComments &&
          task.status === "completed"
        ) {
          await storage.carryOverCommentsToNextInstances(comment.taskId);
        }

        res.json(comment);
      } catch (error) {
        console.error("Update task comment error:", error);
        res.status(500).json({ message: "Failed to update task comment" });
      }
    }
  );

  app.delete(
    "/api/comments/:commentId",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const commentId = parseInt(req.params.commentId);
        const deleted = await storage.deleteTaskComment(commentId);

        if (!deleted) {
          return res.status(404).json({ message: "Comment not found" });
        }

        res.json({ message: "Comment deleted successfully" });
      } catch (error) {
        console.error("Delete task comment error:", error);
        res.status(500).json({ message: "Failed to delete task comment" });
      }
    }
  );

  // Recurring task routes
  app.post(
    "/api/tasks/:taskId/recur",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        const newTask = await storage.createRecurringTask(taskId);

        if (!newTask) {
          return res.status(400).json({
            message: "Task not eligible for recurrence or limit reached",
          });
        }

        res.status(201).json(newTask);
      } catch (error) {
        console.error("Create recurring task error:", error);
        res.status(500).json({ message: "Failed to create recurring task" });
      }
    }
  );

  app.get(
    "/api/tasks/:taskId/dependencies",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        const isBlocked = await storage.checkTaskDependencies(taskId);
        res.json({ isBlocked });
      } catch (error) {
        console.error("Check task dependencies error:", error);
        res.status(500).json({ message: "Failed to check task dependencies" });
      }
    }
  );

  app.put(
    "/api/tasks/:taskId/dependencies",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        await storage.updateTaskBlockedStatus(taskId);
        res.json({ message: "Task dependencies updated" });
      } catch (error) {
        console.error("Update task dependencies error:", error);
        res.status(500).json({ message: "Failed to update task dependencies" });
      }
    }
  );

  // Get all tasks with role-based filtering
  app.get(
    "/api/tasks",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const tasks = await storage.getTasksByRole(req.user.id, req.user.role);
        res.json(tasks);
      } catch (error) {
        console.error("Error fetching tasks:", error);
        res.status(500).json({ message: "Failed to fetch tasks" });
      }
    }
  );

  // Get single task by ID
  app.get(
    "/api/tasks/:taskId",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const { taskId } = req.params;
        const task = await storage.getTask(parseInt(taskId));
        if (!task) {
          return res.status(404).json({ message: "Task not found" });
        }
        res.json(task);
      } catch (error) {
        console.error("Error fetching task:", error);
        res.status(500).json({ message: "Failed to fetch task" });
      }
    }
  );

  // Update single task
  app.put(
    "/api/tasks/:taskId",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);

        // Validate assigneeId if provided
        if (req.body.assigneeId !== null && req.body.assigneeId !== undefined) {
          const assignee = await storage.getUser(req.body.assigneeId);
          if (!assignee || !assignee.isActive) {
            return res.status(400).json({
              message: "Invalid assignee: User not found or inactive",
            });
          }
        }

        // Prepare update data - FIX TIMESTAMP ERROR FOR SINGLE TASK UPDATE
        const updateData: any = {};

        // Copy only safe fields to prevent timestamp errors
        const allowedFields = [
          "status",
          "assigneeId",
          "priority",
          "title",
          "description",
          "subtasks",
          "attachments",
        ];
        allowedFields.forEach((field) => {
          if (req.body[field] !== undefined) {
            updateData[field] = req.body[field];
          }
        });

        // Convert string dates and handle null/undefined values to fix timestamp error
        const dateFields = [
          "actualStartDate",
          "completedDate",
          "scheduledDate",
          "dueDate",
          "startDate",
        ];
        dateFields.forEach((field) => {
          if (updateData[field] !== undefined) {
            if (updateData[field] === null || updateData[field] === "") {
              updateData[field] = null;
            } else if (typeof updateData[field] === "string") {
              try {
                updateData[field] = new Date(updateData[field]);
              } catch (error) {
                console.error(`Error converting ${field} to Date:`, error);
                updateData[field] = null;
              }
            }
          }
        });

        // Remove undefined fields to prevent Drizzle errors
        Object.keys(updateData).forEach((key) => {
          if (updateData[key] === undefined) {
            delete updateData[key];
          }
        });
        const existingTask = await storage.getTask(taskId);

        // Set actualStartDate when task moves from "todo" to "in_progress"
        if (
          updateData.status === "in_progress" &&
          existingTask?.status === "todo" &&
          !existingTask.actualStartDate
        ) {
          updateData.actualStartDate = new Date();
        }

        // Set completedDate when task is marked as completed
        if (
          updateData.status === "completed" &&
          existingTask?.status !== "completed"
        ) {
          updateData.completedDate = new Date();
          // Also set actualStartDate if it wasn't set yet
          if (!existingTask?.actualStartDate) {
            updateData.actualStartDate = new Date();
          }
        }

        // Check if task requires completion comment before marking as completed
        if (updateData.status === "completed") {
          const existingTask = await storage.getTask(taskId);
          if (existingTask?.requiresCompletionComment) {
            // Check if there are any comments for this task
            const comments = await storage.getTaskComments(taskId);
            if (comments.length === 0) {
              return res.status(400).json({
                message:
                  "This task requires a comment before completion. Please add a comment first.",
              });
            }
          }

          // Handle comment carry-over for recurring tasks
          if (existingTask?.isRecurring && existingTask.retainComments) {
            // First complete the current task
            const updatedTask = await storage.updateTask(taskId, updateData);
            if (!updatedTask) {
              return res.status(404).json({ message: "Task not found" });
            }

            // Carry over comments to subsequent recurring instances
            await storage.carryOverCommentsToNextInstances(taskId);

            // Create next recurring instance if configured
            if (existingTask.createNextAfterClosing) {
              await storage.createRecurringTask(taskId);
            }

            // Record task completion for reward system
            if (updatedTask.assigneeId) {
              const wasOverdue =
                (existingTask?.dueDate &&
                  new Date() > new Date(existingTask.dueDate)) ??
                false;
              await storage.recordTaskCompletion(
                updatedTask.assigneeId,
                wasOverdue
              );
            }

            return res.json(updatedTask);
          }

          // If task is being completed and is recurring with createNextAfterClosing (but no comment carry-over)
          if (
            existingTask?.isRecurring &&
            existingTask.createNextAfterClosing
          ) {
            // First complete the current task
            const updatedTask = await storage.updateTask(taskId, updateData);
            if (!updatedTask) {
              return res.status(404).json({ message: "Task not found" });
            }

            // Then create next recurring instance
            await storage.createRecurringTask(taskId);

            // Record task completion for reward system
            if (updatedTask.assigneeId) {
              const wasOverdue =
                (existingTask?.dueDate &&
                  new Date() > new Date(existingTask.dueDate)) ??
                false;
              await storage.recordTaskCompletion(
                updatedTask.assigneeId,
                wasOverdue
              );
            }

            return res.json(updatedTask);
          }
        }

        const updatedTask = await storage.updateTask(taskId, updateData);
        if (!updatedTask) {
          return res.status(404).json({ message: "Task not found" });
        }

        // Record task completion for reward system (non-recurring tasks)
        if (
          updateData.status === "completed" &&
          existingTask?.status !== "completed"
        ) {
          if (updatedTask.assigneeId) {
            const wasOverdue =
              (existingTask?.dueDate &&
                new Date() > new Date(existingTask.dueDate)) ??
              false;
            await storage.recordTaskCompletion(
              updatedTask.assigneeId,
              wasOverdue
            );
          }
        }

        res.json(updatedTask);
      } catch (error) {
        console.error("Error updating task:", error);
        res.status(500).json({ message: "Failed to update task" });
      }
    }
  );

  // Extend task due date
  app.put(
    "/api/tasks/:taskId/extend-due-date",
    authenticateToken,
    requirePermission(PERMISSIONS.TASKS_UPDATE_ALL),
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        const { newDueDate, reason, comment } = req.body;

        // Validate required fields
        if (!newDueDate || !reason || !comment) {
          return res.status(400).json({
            message: "New due date, reason, and comment are required",
          });
        }

        // Validate reason and comment lengths
        if (reason.trim().length < 3) {
          return res.status(400).json({
            message: "Reason must be at least 3 characters long",
          });
        }

        if (comment.trim().length < 10) {
          return res.status(400).json({
            message: "Comment must be at least 10 characters long",
          });
        }

        // Get existing task
        const existingTask = await storage.getTask(taskId);
        if (!existingTask) {
          return res.status(404).json({ message: "Task not found" });
        }

        // Check if task has a due date
        if (!existingTask.dueDate) {
          return res.status(400).json({
            message: "Cannot extend due date for tasks without a due date",
          });
        }

        // Check if task is already completed
        if (existingTask.status === "completed") {
          return res.status(400).json({
            message: "Cannot extend due date for completed tasks",
          });
        }

        // Check if due date has already been extended (one-time only)
        if (existingTask.dueDateExtended) {
          return res.status(400).json({
            message: "Due date can only be extended once per task",
          });
        }

        // Parse and validate new due date
        const newDueDateObj = new Date(newDueDate);
        const currentDueDateObj = new Date(existingTask.dueDate);
        const now = new Date();

        // Check if new due date is valid
        if (isNaN(newDueDateObj.getTime())) {
          return res.status(400).json({
            message: "Invalid new due date format",
          });
        }

        // Validate new due date is after current due date
        if (newDueDateObj <= currentDueDateObj) {
          return res.status(400).json({
            message: "New due date must be after the current due date",
          });
        }

        // Validate new due date is in the future
        if (newDueDateObj <= now) {
          return res.status(400).json({
            message: "New due date must be in the future",
          });
        }

        // Prepare update data
        const updateData = {
          dueDate: newDueDateObj,
          dueDateExtended: true,
          originalDueDate: existingTask.dueDate,
          dueDateExtensionReason: reason.trim(),
          dueDateExtensionComment: comment.trim(),
        };

        // Update the task
        const updatedTask = await storage.updateTask(taskId, updateData);
        if (!updatedTask) {
          return res.status(404).json({ message: "Task not found" });
        }

        res.json(updatedTask);
      } catch (error) {
        console.error("Error extending due date:", error);
        res.status(500).json({ message: "Failed to extend due date" });
      }
    }
  );

  // Get task comments
  app.get(
    "/api/tasks/:taskId/comments",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const { taskId } = req.params;
        const comments = await storage.getTaskComments(parseInt(taskId));

        // Get user names for each comment
        const commentsWithUserNames = await Promise.all(
          comments.map(async (comment) => {
            const user = await storage.getUser(comment.userId);
            return {
              ...comment,
              userName: user?.name || "Unknown User",
            };
          })
        );

        res.json(commentsWithUserNames);
      } catch (error) {
        console.error("Error fetching comments:", error);
        res.status(500).json({ message: "Failed to fetch comments" });
      }
    }
  );

  // Add task comment
  app.post(
    "/api/tasks/:taskId/comments",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const { taskId } = req.params;
        const { content } = req.body;
        const user = req.user;

        if (!user) {
          return res.status(401).json({ message: "User not authenticated" });
        }

        const comment = await storage.createTaskComment({
          taskId: parseInt(taskId),
          userId: user.id,
          content,
        });

        res.json({
          ...comment,
          userName: user.name,
        });
      } catch (error) {
        console.error("Error adding comment:", error);
        res.status(500).json({ message: "Failed to add comment" });
      }
    }
  );

  // Timer session routes
  // Start timer session for a task
  app.post(
    "/api/tasks/:taskId/timer/start",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        const user = req.user;

        if (!user) {
          return res.status(401).json({ message: "User not authenticated" });
        }

        // Check if task exists
        const task = await storage.getTask(taskId);
        if (!task) {
          return res.status(404).json({ message: "Task not found" });
        }

        // Check if there's already an active timer session for this task and user
        const existingSession = await storage.getActiveTimerSession(
          taskId,
          user.id
        );
        if (
          existingSession &&
          existingSession.isActive &&
          !existingSession.isPaused
        ) {
          return res.status(400).json({
            message: "Timer is already running for this task",
            session: existingSession,
          });
        }

        // If there's a paused session, resume it instead of creating a new one
        if (
          existingSession &&
          existingSession.isActive &&
          existingSession.isPaused
        ) {
          const resumedSession = await storage.resumeTimerSession(
            existingSession.id
          );
          return res.json(resumedSession);
        }

        // Create new timer session
        const timerSession = await storage.createTimerSession({
          taskId,
          userId: user.id,
          startedAt: new Date(),
          totalTimeSeconds: 0,
          isPaused: false,
          isActive: true,
        });

        res.status(201).json(timerSession);
      } catch (error) {
        console.error("Error starting timer:", error);
        res.status(500).json({ message: "Failed to start timer" });
      }
    }
  );

  // Pause timer session
  app.put(
    "/api/tasks/:taskId/timer/pause",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        const user = req.user;

        if (!user) {
          return res.status(401).json({ message: "User not authenticated" });
        }

        const activeSession = await storage.getActiveTimerSession(
          taskId,
          user.id
        );
        if (!activeSession || !activeSession.isActive) {
          return res
            .status(404)
            .json({ message: "No active timer session found" });
        }

        if (activeSession.isPaused) {
          return res.status(400).json({ message: "Timer is already paused" });
        }

        const pausedSession = await storage.pauseTimerSession(activeSession.id);
        res.json(pausedSession);
      } catch (error) {
        console.error("Error pausing timer:", error);
        res.status(500).json({ message: "Failed to pause timer" });
      }
    }
  );

  // Resume timer session
  app.put(
    "/api/tasks/:taskId/timer/resume",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        const user = req.user;

        if (!user) {
          return res.status(401).json({ message: "User not authenticated" });
        }

        const activeSession = await storage.getActiveTimerSession(
          taskId,
          user.id
        );
        if (!activeSession || !activeSession.isActive) {
          return res
            .status(404)
            .json({ message: "No active timer session found" });
        }

        if (!activeSession.isPaused) {
          return res.status(400).json({ message: "Timer is not paused" });
        }

        const resumedSession = await storage.resumeTimerSession(
          activeSession.id
        );
        res.json(resumedSession);
      } catch (error) {
        console.error("Error resuming timer:", error);
        res.status(500).json({ message: "Failed to resume timer" });
      }
    }
  );

  // Stop timer session
  app.put(
    "/api/tasks/:taskId/timer/stop",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        const user = req.user;
        const { totalTimeSeconds } = req.body;

        if (!user) {
          return res.status(401).json({ message: "User not authenticated" });
        }

        const activeSession = await storage.getActiveTimerSession(
          taskId,
          user.id
        );
        if (!activeSession || !activeSession.isActive) {
          return res
            .status(404)
            .json({ message: "No active timer session found" });
        }

        // Update total time if provided
        const updateData: any = {
          endedAt: new Date(),
          isActive: false,
          isPaused: false,
        };
        if (totalTimeSeconds !== undefined) {
          updateData.totalTimeSeconds = totalTimeSeconds;
        }

        const stoppedSession = await storage.updateTimerSession(
          activeSession.id,
          updateData
        );
        res.json(stoppedSession);
      } catch (error) {
        console.error("Error stopping timer:", error);
        res.status(500).json({ message: "Failed to stop timer" });
      }
    }
  );

  // Get active timer session for a task
  app.get(
    "/api/tasks/:taskId/timer",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const taskId = parseInt(req.params.taskId);
        const user = req.user;

        if (!user) {
          return res.status(401).json({ message: "User not authenticated" });
        }

        const activeSession = await storage.getActiveTimerSession(
          taskId,
          user.id
        );
        if (!activeSession) {
          return res
            .status(404)
            .json({ message: "No active timer session found" });
        }

        res.json(activeSession);
      } catch (error) {
        console.error("Error fetching timer session:", error);
        res.status(500).json({ message: "Failed to fetch timer session" });
      }
    }
  );

  // Get all timer sessions for current user
  app.get(
    "/api/timer-sessions/user",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const user = req.user;

        if (!user) {
          return res.status(401).json({ message: "User not authenticated" });
        }

        const sessions = await storage.getTimerSessionsByUser(user.id);
        res.json(sessions);
      } catch (error) {
        console.error("Error fetching timer sessions:", error);
        res.status(500).json({ message: "Failed to fetch timer sessions" });
      }
    }
  );

  // Business Calendar Settings routes
  app.get(
    "/api/business-calendar-settings",
    authenticateToken,
    requirePermission(PERMISSIONS.BUSINESS_CALENDAR_VIEW),
    async (req: Request, res: Response) => {
      try {
        const settings = await storage.getBusinessCalendarSettings();
        res.json(settings);
      } catch (error) {
        console.error("Error fetching business calendar settings:", error);
        res.status(500).json({ message: "Failed to fetch settings" });
      }
    }
  );

  app.post(
    "/api/business-calendar-settings",
    authenticateToken,
    requireRole(["admin"]),
    async (req: Request, res: Response) => {
      try {
        const settings = await storage.createBusinessCalendarSettings(req.body);
        res.json(settings);
      } catch (error) {
        console.error("Error creating business calendar settings:", error);
        res.status(500).json({ message: "Failed to create settings" });
      }
    }
  );

  app.put(
    "/api/business-calendar-settings/:id",
    authenticateToken,
    requireRole(["admin"]),
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        const settings = await storage.updateBusinessCalendarSettings(
          id,
          req.body
        );
        res.json(settings);
      } catch (error) {
        console.error("Error updating business calendar settings:", error);
        res.status(500).json({ message: "Failed to update settings" });
      }
    }
  );

  // Holiday management routes
  app.get(
    "/api/holidays",
    authenticateToken,
    requireRole(["admin"]),
    async (req: Request, res: Response) => {
      try {
        const holidays = await storage.getHolidays();
        res.json(holidays);
      } catch (error) {
        console.error("Error fetching holidays:", error);
        res.status(500).json({ message: "Failed to fetch holidays" });
      }
    }
  );

  app.post(
    "/api/holidays",
    authenticateToken,
    requireRole(["admin"]),
    async (req: Request, res: Response) => {
      try {
        const holiday = await storage.createHoliday(req.body);
        res.status(201).json(holiday);
      } catch (error) {
        console.error("Error creating holiday:", error);
        res.status(500).json({ message: "Failed to create holiday" });
      }
    }
  );

  app.put(
    "/api/holidays/:id",
    authenticateToken,
    requireRole(["admin"]),
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        const holiday = await storage.updateHoliday(id, req.body);
        res.json(holiday);
      } catch (error) {
        console.error("Error updating holiday:", error);
        res.status(500).json({ message: "Failed to update holiday" });
      }
    }
  );

  app.delete(
    "/api/holidays/:id",
    authenticateToken,
    requireRole(["admin"]),
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        const deleted = await storage.deleteHoliday(id);

        if (!deleted) {
          return res.status(404).json({ message: "Holiday not found" });
        }

        res.json({ message: "Holiday deleted successfully" });
      } catch (error) {
        console.error("Error deleting holiday:", error);
        res.status(500).json({ message: "Failed to delete holiday" });
      }
    }
  );

  // Bulk import holidays route
  app.post(
    "/api/holidays/bulk-import",
    authenticateToken,
    requireRole(["admin"]),
    async (req: Request, res: Response) => {
      try {
        const { holidays } = req.body;
        const createdHolidays = await storage.bulkCreateHolidays(holidays);
        res.status(201).json(createdHolidays);
      } catch (error) {
        console.error("Error bulk importing holidays:", error);
        res.status(500).json({ message: "Failed to bulk import holidays" });
      }
    }
  );

  // Project Task Lists routes
  app.post(
    "/api/project-task-lists",
    authenticateToken,
    requireRole(["admin", "manager"]),
    async (req: Request, res: Response) => {
      try {
        // Add default order if not provided
        const taskListData = {
          ...req.body,
          order: req.body.order || 0,
        };

        const taskList = await storage.createProjectTaskList(taskListData);

        res.json(taskList);
      } catch (error) {
        console.error("Error creating project task list:", error);
        res.status(500).json({
          message: "Failed to create task list",
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
  );

  app.get(
    "/api/projects/:id/task-lists",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const projectId = parseInt(req.params.id);
        const taskLists = await storage.getProjectTaskListsByProject(projectId);
        res.json(taskLists);
      } catch (error) {
        console.error("Error fetching project task lists:", error);
        res.status(500).json({ message: "Failed to fetch task lists" });
      }
    }
  );

  app.put(
    "/api/project-task-lists/:id",
    authenticateToken,
    requireRole(["admin", "manager"]),
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        const taskList = await storage.updateProjectTaskList(id, req.body);
        if (!taskList) {
          return res.status(404).json({ message: "Task list not found" });
        }
        res.json(taskList);
      } catch (error) {
        console.error("Error updating project task list:", error);
        res.status(500).json({ message: "Failed to update task list" });
      }
    }
  );

  app.delete(
    "/api/project-task-lists/:id",
    authenticateToken,
    requireRole(["admin", "manager"]),
    async (req: Request, res: Response) => {
      try {
        const id = parseInt(req.params.id);
        const success = await storage.deleteProjectTaskList(id);
        if (!success) {
          return res.status(404).json({ message: "Task list not found" });
        }
        res.json({ message: "Task list deleted successfully" });
      } catch (error) {
        console.error("Error deleting project task list:", error);
        res.status(500).json({ message: "Failed to delete task list" });
      }
    }
  );

  // User Statistics Routes
  app.get(
    "/api/user-stats/:userId",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const userId = parseInt(req.params.userId);
        const stats = await storage.getUserStats(userId);
        res.json(stats);
      } catch (error) {
        console.error("Get user stats error:", error);
        res.status(500).json({ message: "Failed to get user statistics" });
      }
    }
  );

  app.get(
    "/api/user-stats",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const stats = await storage.getAllUserStats();
        res.json(stats);
      } catch (error) {
        console.error("Get all user stats error:", error);
        res.status(500).json({ message: "Failed to get all user statistics" });
      }
    }
  );

  // Leaderboard endpoint
  app.get(
    "/api/leaderboard",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const { period = "lifetime", department } = req.query;

        // Get all user stats with user information
        const allStats = await storage.getAllUserStats();
        const users = await storage.getAllUsers();

        // Join stats with user data
        const leaderboardData = allStats
          .map((stat) => {
            const user = users.find((u) => u.id === stat.userId);
            if (!user || !user.isActive) return null;

            // Filter by department if specified
            if (department && department !== "all") {
              if (!user.departments?.includes(department as string))
                return null;
            }

            let points = 0;
            let tasksCompleted = 0;
            let tasksOverdue = 0;

            switch (period) {
              case "weekly":
                points = stat.weeklyRewardPoints || 0;
                tasksCompleted = stat.weeklyTasksCompleted || 0;
                tasksOverdue = stat.weeklyTasksOverdue || 0;
                break;
              case "monthly":
                points = stat.monthlyRewardPoints || 0;
                tasksCompleted = stat.monthlyTasksCompleted || 0;
                tasksOverdue = stat.monthlyTasksOverdue || 0;
                break;
              default: // lifetime
                points = stat.totalRewardPoints || 0;
                tasksCompleted = stat.totalTasksCompleted || 0;
                tasksOverdue = stat.totalTasksOverdue || 0;
            }

            return {
              userId: user.id,
              userName: user.name,
              userEmail: user.email,
              department: user.departments?.[0] || "No Department",
              rewardPoints: points,
              tasksCompleted,
              tasksOverdue,
              completionStreak: stat.currentCompletionStreak || 0,
              longestStreak: stat.longestCompletionStreak || 0,
              lastActivity: stat.lastActivityDate,
            };
          })
          .filter(Boolean)
          .sort((a, b) => (b?.rewardPoints || 0) - (a?.rewardPoints || 0));

        res.json(leaderboardData);
      } catch (error) {
        console.error("Get leaderboard error:", error);
        res.status(500).json({ message: "Failed to get leaderboard" });
      }
    }
  );

  // Reports endpoints
  app.get(
    "/api/reports",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const {
          type = "completion",
          startDate,
          endDate,
          projectIds,
          clientIds,
          userIds,
          priorities,
          departmentIds,
          statuses,
        } = req.query;

        // Parse array parameters
        const parsedProjectIds = Array.isArray(projectIds)
          ? projectIds.map(Number)
          : projectIds
          ? [Number(projectIds)]
          : [];
        const parsedClientIds = Array.isArray(clientIds)
          ? clientIds.map(Number)
          : clientIds
          ? [Number(clientIds)]
          : [];
        const parsedUserIds = Array.isArray(userIds)
          ? userIds.map(Number)
          : userIds
          ? [Number(userIds)]
          : [];
        const parsedPriorities = Array.isArray(priorities)
          ? (priorities as string[])
          : priorities
          ? [priorities as string]
          : [];
        const parsedStatuses = Array.isArray(statuses)
          ? (statuses as string[])
          : statuses
          ? [statuses as string]
          : [];

        // Get filtered tasks and projects based on user role
        const allTasks = await storage.getTasksByRole(
          req.user.id,
          req.user.role
        );

        // Get projects based on user role (same logic as /api/projects endpoint)
        let projects;
        if (req.user.role === "admin") {
          projects = await storage.getAllProjects();
        } else {
          const allProjects = await storage.getAllProjects();
          projects = allProjects.filter((project: any) => {
            return (
              project.createdBy === req.user.id ||
              project.projectManagerId === req.user.id ||
              (project.teamMembers && project.teamMembers.includes(req.user.id))
            );
          });
        }

        const clients = await storage.getAllClients();
        const users = await storage.getAllUsers();

        // Filter tasks based on criteria
        let filteredTasks = allTasks.filter((task: any) => {
          // Date filtering
          if (startDate || endDate) {
            const taskDate =
              type === "completion" ? task.completedDate : task.dueDate;
            if (!taskDate) return false;

            const date = new Date(taskDate);
            if (startDate && date < new Date(startDate as string)) return false;
            if (endDate && date > new Date(endDate as string)) return false;
          }

          // Project filtering
          if (
            parsedProjectIds.length > 0 &&
            !parsedProjectIds.includes(task.projectId || 0)
          ) {
            return false;
          }

          // Client filtering (through projects)
          if (parsedClientIds.length > 0) {
            const project = projects.find((p) => p.id === task.projectId);
            if (!project || !parsedClientIds.includes(project.clientId || 0)) {
              return false;
            }
          }

          // User filtering
          if (
            parsedUserIds.length > 0 &&
            !parsedUserIds.includes(task.assigneeId || 0)
          ) {
            return false;
          }

          // Priority filtering
          if (
            parsedPriorities.length > 0 &&
            !parsedPriorities.includes(task.priority || "Medium")
          ) {
            return false;
          }

          // Status filtering
          if (
            parsedStatuses.length > 0 &&
            !parsedStatuses.includes(task.status || "todo")
          ) {
            return false;
          }

          return true;
        });

        // Further filter based on report type
        if (type === "completion") {
          filteredTasks = filteredTasks.filter(
            (task: any) => task.status === "completed"
          );
        } else if (type === "overdue") {
          const today = new Date();
          filteredTasks = filteredTasks.filter(
            (task: any) =>
              task.dueDate &&
              new Date(task.dueDate) < today &&
              task.status !== "completed"
          );
        }

        // Calculate overdue days and enrich task data
        const enrichedTasks = filteredTasks.map((task: any) => {
          const project = projects.find((p) => p.id === task.projectId);
          const client = clients.find((c) => c.id === project?.clientId);
          const assignee = users.find((u) => u.id === task.assigneeId);

          let overdueDays = 0;
          const isOverdue =
            task.dueDate &&
            new Date(task.dueDate) < new Date() &&
            task.status !== "completed";

          if (isOverdue && task.dueDate) {
            const diffTime =
              new Date().getTime() - new Date(task.dueDate).getTime();
            overdueDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          }

          return {
            id: task.id,
            title: task.title,
            status: task.status,
            priority: task.priority || "Medium",
            assigneeName: assignee?.name || "Unassigned",
            projectName: project?.name || "No Project",
            clientName: client?.name || "No Client",
            departmentName: assignee?.departments?.[0] || "No Department",
            dueDate: task.dueDate,
            completedDate: task.completedDate,
            createdDate: task.createdAt,
            overdueDays,
            isOverdue: !!isOverdue,
          };
        });

        // Calculate summary statistics
        const totalTasks = enrichedTasks.length;
        const completedTasks = enrichedTasks.filter(
          (t: any) => t.status === "completed"
        ).length;
        const overdueTasks = enrichedTasks.filter(
          (t: any) => t.isOverdue
        ).length;
        const completionRate =
          totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        // Calculate average completion time for completed tasks
        const completedTasksWithDates = enrichedTasks.filter(
          (t: any) =>
            t.status === "completed" && t.completedDate && t.createdDate
        );
        const avgCompletionTime =
          completedTasksWithDates.length > 0
            ? Math.round(
                completedTasksWithDates.reduce((sum: number, task: any) => {
                  const completionTime =
                    new Date(task.completedDate!).getTime() -
                    new Date(task.createdDate!).getTime();
                  return sum + completionTime / (1000 * 60 * 60 * 24); // Convert to days
                }, 0) / completedTasksWithDates.length
              )
            : 0;

        // Calculate average overdue days
        const overdueTasksWithDays = enrichedTasks.filter(
          (t: any) => t.isOverdue && t.overdueDays > 0
        );
        const avgOverdueDays =
          overdueTasksWithDays.length > 0
            ? Math.round(
                overdueTasksWithDays.reduce(
                  (sum: number, task: any) => sum + task.overdueDays,
                  0
                ) / overdueTasksWithDays.length
              )
            : 0;

        const summary = {
          totalTasks,
          completedTasks,
          overdueTasks,
          completionRate,
          avgCompletionTime,
          avgOverdueDays,
        };

        res.json({
          summary,
          tasks: enrichedTasks,
        });
      } catch (error) {
        console.error("Error fetching reports:", error);
        res.status(500).json({ message: "Failed to fetch reports" });
      }
    }
  );

  // Reports export endpoint
  app.get(
    "/api/reports/export",
    authenticateToken,
    async (req: Request, res: Response) => {
      try {
        const { format = "csv", type = "completion" } = req.query;

        // For now, we'll implement CSV export
        if (format === "csv") {
          // Apply the same filtering logic as the main endpoint
          const {
            startDate,
            endDate,
            projectIds,
            clientIds,
            userIds,
            priorities,
            statuses,
          } = req.query;

          const parsedProjectIds = Array.isArray(projectIds)
            ? projectIds.map(Number)
            : projectIds
            ? [Number(projectIds)]
            : [];
          const parsedClientIds = Array.isArray(clientIds)
            ? clientIds.map(Number)
            : clientIds
            ? [Number(clientIds)]
            : [];
          const parsedUserIds = Array.isArray(userIds)
            ? userIds.map(Number)
            : userIds
            ? [Number(userIds)]
            : [];
          const parsedPriorities = Array.isArray(priorities)
            ? (priorities as string[])
            : priorities
            ? [priorities as string]
            : [];
          const parsedStatuses = Array.isArray(statuses)
            ? (statuses as string[])
            : statuses
            ? [statuses as string]
            : [];

          const allTasks = await storage.getTasks();
          const projects = await storage.getAllProjects();
          const clients = await storage.getAllClients();
          const users = await storage.getAllUsers();

          let filteredTasks = allTasks.filter((task: any) => {
            // Apply same filtering logic
            if (startDate || endDate) {
              const taskDate =
                type === "completion" ? task.completedDate : task.dueDate;
              if (!taskDate) return false;

              const date = new Date(taskDate);
              if (startDate && date < new Date(startDate as string))
                return false;
              if (endDate && date > new Date(endDate as string)) return false;
            }

            if (
              parsedProjectIds.length > 0 &&
              !parsedProjectIds.includes(task.projectId || 0)
            ) {
              return false;
            }

            if (parsedClientIds.length > 0) {
              const project = projects.find((p) => p.id === task.projectId);
              if (
                !project ||
                !parsedClientIds.includes(project.clientId || 0)
              ) {
                return false;
              }
            }

            if (
              parsedUserIds.length > 0 &&
              !parsedUserIds.includes(task.assigneeId || 0)
            ) {
              return false;
            }

            if (
              parsedPriorities.length > 0 &&
              !parsedPriorities.includes(task.priority || "Medium")
            ) {
              return false;
            }

            if (
              parsedStatuses.length > 0 &&
              !parsedStatuses.includes(task.status || "todo")
            ) {
              return false;
            }

            return true;
          });

          if (type === "completion") {
            filteredTasks = filteredTasks.filter(
              (task: any) => task.status === "completed"
            );
          } else if (type === "overdue") {
            const today = new Date();
            filteredTasks = filteredTasks.filter(
              (task: any) =>
                task.dueDate &&
                new Date(task.dueDate) < today &&
                task.status !== "completed"
            );
          }

          // Convert tasks to CSV
          const csvHeaders = [
            "Task ID",
            "Title",
            "Status",
            "Priority",
            "Assignee",
            "Project",
            "Client",
            "Due Date",
            "Completed Date",
            "Created Date",
            "Days Overdue",
            "Is Overdue",
          ];

          const csvRows = filteredTasks.map((task: any) => {
            const project = projects.find((p) => p.id === task.projectId);
            const client = clients.find((c) => c.id === project?.clientId);
            const assignee = users.find((u) => u.id === task.assigneeId);

            let overdueDays = 0;
            const isOverdue =
              task.dueDate &&
              new Date(task.dueDate) < new Date() &&
              task.status !== "completed";

            if (isOverdue && task.dueDate) {
              const diffTime =
                new Date().getTime() - new Date(task.dueDate).getTime();
              overdueDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            }

            return [
              task.id,
              `"${task.title.replace(/"/g, '""')}"`,
              task.status,
              task.priority || "Medium",
              `"${assignee?.name || "Unassigned"}"`,
              `"${project?.name || "No Project"}"`,
              `"${client?.name || "No Client"}"`,
              task.dueDate || "",
              task.completedDate || "",
              task.createdAt || "",
              overdueDays,
              isOverdue,
            ];
          });

          const csvContent = [
            csvHeaders.join(","),
            ...csvRows.map((row: any) => row.join(",")),
          ].join("\n");

          res.setHeader("Content-Type", "text/csv");
          res.setHeader(
            "Content-Disposition",
            `attachment; filename="${type}_report.csv"`
          );
          res.send(csvContent);
        } else {
          res
            .status(400)
            .json({ message: `Export format '${format}' not supported yet` });
        }
      } catch (error) {
        console.error("Error exporting report:", error);
        res.status(500).json({ message: "Failed to export report" });
      }
    }
  );

  // Project task migration endpoint
  app.post(
    "/api/projects/:projectId/migrate-tasks",
    authenticateToken,
    requirePermission(PERMISSIONS.PROJECTS_UPDATE),
    async (req: Request, res: Response) => {
      try {
        const { projectId } = req.params;
        const { fromUserId, toUserId, comment } = req.body;

        if (!fromUserId || !toUserId || !comment) {
          return res.status(400).json({
            message: "fromUserId, toUserId, and comment are required",
          });
        }

        // Get tasks assigned to the user in this project
        const tasksToMigrate = await storage.getTasks();
        const projectTasks = tasksToMigrate.filter(
          (task: any) =>
            task.projectId === parseInt(projectId) &&
            task.assigneeId === fromUserId
        );

        if (projectTasks.length === 0) {
          return res.status(404).json({
            message: "No tasks found for the specified user in this project",
          });
        }

        // Migrate each task
        const migrationPromises = projectTasks.map(async (task: any) => {
          return await storage.updateTask(task.id, {
            assigneeId: toUserId,
            // Add a comment about the migration
            description:
              task.description +
              `\n\n--- Task migrated from user ${fromUserId} to user ${toUserId} ---\nReason: ${comment}\nMigrated at: ${new Date().toISOString()}`,
          });
        });

        await Promise.all(migrationPromises);

        res.json({
          message: `Successfully migrated ${projectTasks.length} task(s)`,
          migratedTasks: projectTasks.length,
        });
      } catch (error) {
        console.error("Error migrating tasks:", error);
        res.status(500).json({ message: "Failed to migrate tasks" });
      }
    }
  );

  // Development-only authentication endpoints
  if (process.env.NODE_ENV !== "production") {
    // Get users for development login dropdown
    app.get("/dev/users", async (req, res) => {
      try {
        const users = await storage.getAllUsers();
        const safeUsers = users.map((user) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        }));
        res.json(safeUsers);
      } catch (error) {
        console.error("Error fetching dev users:", error);
        res.status(500).json({ error: "Failed to fetch users" });
      }
    });

    // Local development login
    app.post("/auth/local", async (req, res) => {
      try {
        console.log("local auth hit");
        const { userId } = req.body;
        if (!userId) {
          return res.status(400).json({ error: "User ID is required" });
        }

        const user = await storage.getUser(parseInt(userId));
        if (!user || !user.isActive) {
          return res.status(404).json({ error: "User not found or inactive" });
        }

        // Create session with random token
        const token = crypto.randomUUID();
        const session = await storage.createSession({
          userId: user.id,
          token,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        });

        res.json({
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            departments: user.departments,
            profilePictureUrl: user.profilePictureUrl,
          },
          token: session.token,
        });
      } catch (error) {
        console.error("Error in local login:", error);
        res.status(500).json({ error: "Login failed" });
      }
    });
  }

  // Get current user (works in all environments)
  app.get("/auth/me", async (req, res) => {
    try {
      const authHeader = req.headers.authorization;
      const token = authHeader?.replace("Bearer ", "");

      if (!token) {
        return res.status(401).json({ error: "No token provided" });
      }

      const session: any = await storage.getSession(token);
      if (!session) {
        return res.status(401).json({ error: "Invalid or expired token" });
      }

      const user = await storage.getUser(session.userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          departments: user.departments,
          profilePictureUrl: user.profilePictureUrl,
        },
      });
    } catch (error) {
      console.error("Error getting current user:", error);
      res.status(500).json({ error: "Failed to get user info" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
