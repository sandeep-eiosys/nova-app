import {
  users,
  departments,
  sessions,
  templates,
  taskLists,
  templateTasks,
  projects,
  projectTaskLists,
  tasks,
  clients,
  contacts,
  taskComments,
  businessCalendarSettings,
  holidays,
  userStats,
  timerSessions,
  emailSettings,
  emailLogs,
  emailSubscriptions,
  type User,
  type InsertUser,
  type Department,
  type InsertDepartment,
  type Session,
  type InsertSession,
  type Template,
  type InsertTemplate,
  type TaskList,
  type InsertTaskList,
  type TemplateTask,
  type InsertTemplateTask,
  type Project,
  type InsertProject,
  type Task,
  type InsertTask,
  type Client,
  type InsertClient,
  type Contact,
  type InsertContact,
  type TaskComment,
  type InsertTaskComment,
  type BusinessCalendarSettings,
  type InsertBusinessCalendarSettings,
  type ProjectTaskList,
  type InsertProjectTaskList,
  type Holiday,
  type InsertHoliday,
  type UserStats,
  type InsertUserStats,
  type TimerSession,
  type InsertTimerSession,
  type EmailSettings,
  type InsertEmailSettings,
  type EmailLog,
  type InsertEmailLog,
  type EmailSubscription,
  type InsertEmailSubscription,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, or, inArray, sql } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  deactivateUser(id: number): Promise<User | undefined>;
  activateUser(id: number): Promise<User | undefined>;

  // Department operations
  getDepartment(id: number): Promise<Department | undefined>;
  getDepartmentByName(name: string): Promise<Department | undefined>;
  createDepartment(department: InsertDepartment): Promise<Department>;
  getAllDepartments(): Promise<Department[]>;
  updateDepartment(
    id: number,
    department: Partial<InsertDepartment>,
  ): Promise<Department | undefined>;
  deleteDepartment(id: number): Promise<boolean>;

  // Session operations
  createSession(session: InsertSession): Promise<Session>;
  getSession(token: string): Promise<Session | undefined>;
  deleteSession(token: string): Promise<boolean>;
  deleteUserSessions(userId: number): Promise<void>;

  // Template operations
  createTemplate(template: InsertTemplate): Promise<Template>;
  getTemplate(id: number): Promise<Template | undefined>;
  getAllTemplates(): Promise<Template[]>;
  updateTemplate(
    id: number,
    template: Partial<InsertTemplate>,
  ): Promise<Template | undefined>;
  deleteTemplate(id: number): Promise<boolean>;

  // TaskList operations
  createTaskList(taskList: InsertTaskList): Promise<TaskList>;
  getTaskList(id: number): Promise<TaskList | undefined>;
  getTaskListsByTemplate(templateId: number): Promise<TaskList[]>;
  updateTaskList(
    id: number,
    taskList: Partial<InsertTaskList>,
  ): Promise<TaskList | undefined>;
  deleteTaskList(id: number): Promise<boolean>;
  deleteTaskListsByTemplate(templateId: number): Promise<void>;

  // Project TaskList operations
  createProjectTaskList(
    taskList: InsertProjectTaskList,
  ): Promise<ProjectTaskList>;
  getProjectTaskList(id: number): Promise<ProjectTaskList | undefined>;
  getProjectTaskListsByProject(projectId: number): Promise<ProjectTaskList[]>;
  updateProjectTaskList(
    id: number,
    taskList: Partial<InsertProjectTaskList>,
  ): Promise<ProjectTaskList | undefined>;
  deleteProjectTaskList(id: number): Promise<boolean>;
  deleteProjectTaskListsByProject(projectId: number): Promise<void>;

  // Template Task operations
  createTemplateTask(templateTask: InsertTemplateTask): Promise<TemplateTask>;
  getTemplateTask(id: number): Promise<TemplateTask | undefined>;
  getTemplateTasksByTemplate(templateId: number): Promise<TemplateTask[]>;
  updateTemplateTask(
    id: number,
    templateTask: Partial<InsertTemplateTask>,
  ): Promise<TemplateTask | undefined>;
  deleteTemplateTask(id: number): Promise<boolean>;
  deleteTemplateTasksByTemplate(templateId: number): Promise<void>;

  // Project operations
  createProject(project: InsertProject): Promise<Project>;
  getProject(id: number): Promise<Project | undefined>;
  getAllProjects(): Promise<Project[]>;
  updateProject(
    id: number,
    project: Partial<InsertProject>,
  ): Promise<Project | undefined>;
  deleteProject(id: number): Promise<boolean>;

  // Task operations
  createTask(task: InsertTask): Promise<Task>;
  getTask(id: number): Promise<Task | undefined>;
  getTasks(): Promise<Task[]>;
  getTasksByProject(projectId: number): Promise<Task[]>;
  updateTask(id: number, task: Partial<InsertTask>): Promise<Task | undefined>;
  deleteTask(id: number): Promise<boolean>;
  deleteTasksByProject(projectId: number): Promise<void>;
  completeTask(taskId: number, userId: number): Promise<Task | undefined>;
  createRecurringTask(originalTaskId: number): Promise<Task | undefined>;

  // Client operations
  createClient(client: InsertClient): Promise<Client>;
  getClient(id: number): Promise<Client | undefined>;
  getAllClients(): Promise<Client[]>;
  updateClient(
    id: number,
    client: Partial<InsertClient>,
  ): Promise<Client | undefined>;
  deleteClient(id: number): Promise<boolean>;

  // Contact operations
  createContact(contact: InsertContact): Promise<Contact>;
  getContact(id: number): Promise<Contact | undefined>;
  getContactsByClient(clientId: number): Promise<Contact[]>;
  getAllContacts(): Promise<Contact[]>;
  updateContact(
    id: number,
    contact: Partial<InsertContact>,
  ): Promise<Contact | undefined>;
  deleteContact(id: number): Promise<boolean>;
  deleteContactsByClient(clientId: number): Promise<void>;

  // Task comment operations
  createTaskComment(comment: InsertTaskComment): Promise<TaskComment>;
  getTaskComments(taskId: number): Promise<TaskComment[]>;
  updateTaskComment(
    id: number,
    comment: Partial<InsertTaskComment>,
  ): Promise<TaskComment | undefined>;
  deleteTaskComment(id: number): Promise<boolean>;
  updateAllRecurringTaskInstances(taskId: number, updates: Partial<Task>): Promise<void>;
  carryOverCommentsToNextInstances(completedTaskId: number): Promise<void>;

  // Business Calendar Settings operations
  getBusinessCalendarSettings(): Promise<BusinessCalendarSettings>;
  createBusinessCalendarSettings(
    settings: InsertBusinessCalendarSettings,
  ): Promise<BusinessCalendarSettings>;
  updateBusinessCalendarSettings(
    id: number,
    settings: Partial<InsertBusinessCalendarSettings>,
  ): Promise<BusinessCalendarSettings>;

  // Holiday operations
  getHolidays(): Promise<Holiday[]>;
  createHoliday(holiday: InsertHoliday): Promise<Holiday>;
  updateHoliday(
    id: number,
    holiday: Partial<InsertHoliday>,
  ): Promise<Holiday | undefined>;
  deleteHoliday(id: number): Promise<boolean>;
  bulkCreateHolidays(holidays: InsertHoliday[]): Promise<Holiday[]>;

  // Template to Project operations
  copyTemplateTasksToProject(
    templateId: number,
    projectId: number,
  ): Promise<void>;

  // Timer session operations
  createTimerSession(session: InsertTimerSession): Promise<TimerSession>;
  getActiveTimerSession(taskId: number, userId: number): Promise<TimerSession | undefined>;
  updateTimerSession(
    id: number,
    session: Partial<InsertTimerSession>,
  ): Promise<TimerSession | undefined>;
  pauseTimerSession(id: number): Promise<TimerSession | undefined>;
  resumeTimerSession(id: number): Promise<TimerSession | undefined>;
  stopTimerSession(id: number): Promise<TimerSession | undefined>;
  getTimerSessionsByTask(taskId: number): Promise<TimerSession[]>;
  getTimerSessionsByUser(userId: number): Promise<TimerSession[]>;

  // Email settings operations
  getEmailSettings(): Promise<EmailSettings | undefined>;
  createEmailSettings(settings: InsertEmailSettings): Promise<EmailSettings>;
  updateEmailSettings(id: number, settings: Partial<InsertEmailSettings>): Promise<EmailSettings | undefined>;

  // Email log operations
  createEmailLog(log: InsertEmailLog): Promise<EmailLog>;
  getEmailLogs(limit?: number): Promise<EmailLog[]>;
  getEmailLogsByUser(userId: number): Promise<EmailLog[]>;
  getEmailLogsByProject(projectId: number): Promise<EmailLog[]>;
  updateEmailLogStatus(id: number, status: 'sent' | 'failed', errorMessage?: string): Promise<EmailLog | undefined>;

  // Email subscription operations
  getEmailSubscription(userId: number): Promise<EmailSubscription | undefined>;
  createEmailSubscription(subscription: InsertEmailSubscription): Promise<EmailSubscription>;
  updateEmailSubscription(userId: number, subscription: Partial<InsertEmailSubscription>): Promise<EmailSubscription | undefined>;
  getAllEmailSubscriptions(): Promise<EmailSubscription[]>;

  // Daily summary data operations
  getDailySummaryData(userId: number, projectIds?: number[]): Promise<{
    overdue: Task[];
    today: Task[];
    inProgress: Task[];
    completed: Task[];
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        ...insertUser,
        role: insertUser.role || "member",
        departments: insertUser.departments || [],
        isActive:
          insertUser.isActive !== undefined ? insertUser.isActive : true,
      })
      .returning();
    return user;
  }

  async updateUser(
    id: number,
    updateData: Partial<InsertUser>,
  ): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user || undefined;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users);
  }

  async deactivateUser(id: number): Promise<User | undefined> {
    return this.updateUser(id, { isActive: false });
  }

  async activateUser(id: number): Promise<User | undefined> {
    return this.updateUser(id, { isActive: true });
  }

  // Department operations
  async getDepartment(id: number): Promise<Department | undefined> {
    const [department] = await db
      .select()
      .from(departments)
      .where(eq(departments.id, id));
    return department || undefined;
  }

  async getDepartmentByName(name: string): Promise<Department | undefined> {
    const [department] = await db
      .select()
      .from(departments)
      .where(eq(departments.name, name));
    return department || undefined;
  }

  async createDepartment(
    insertDepartment: InsertDepartment,
  ): Promise<Department> {
    const [department] = await db
      .insert(departments)
      .values(insertDepartment)
      .returning();
    return department;
  }

  async getAllDepartments(): Promise<Department[]> {
    return db.select().from(departments);
  }

  async updateDepartment(
    id: number,
    updateData: Partial<InsertDepartment>,
  ): Promise<Department | undefined> {
    const [department] = await db
      .update(departments)
      .set(updateData)
      .where(eq(departments.id, id))
      .returning();
    return department || undefined;
  }

  async deleteDepartment(id: number): Promise<boolean> {
    const result = await db.delete(departments).where(eq(departments.id, id));
    return result.rowCount! > 0;
  }

  // Session operations
  async createSession(insertSession: InsertSession): Promise<Session> {
    const [session] = await db
      .insert(sessions)
      .values(insertSession)
      .returning();
    return session;
  }

  async getSession(token: string): Promise<Session | undefined> {
    const [session] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.token, token));
    if (!session) return undefined;

    // Check if session is expired
    if (session.expiresAt < new Date()) {
      await db.delete(sessions).where(eq(sessions.token, token));
      return undefined;
    }

    return session;
  }

  async deleteSession(token: string): Promise<boolean> {
    const result = await db.delete(sessions).where(eq(sessions.token, token));
    return result.rowCount! > 0;
  }

  async deleteUserSessions(userId: number): Promise<void> {
    await db.delete(sessions).where(eq(sessions.userId, userId));
  }

  // Template operations
  async createTemplate(insertTemplate: InsertTemplate): Promise<Template> {
    const [template] = await db
      .insert(templates)
      .values(insertTemplate)
      .returning();
    return template;
  }

  async getTemplate(id: number): Promise<Template | undefined> {
    const [template] = await db
      .select()
      .from(templates)
      .where(eq(templates.id, id));
    return template || undefined;
  }

  async getAllTemplates(): Promise<Template[]> {
    return db.select().from(templates);
  }

  async updateTemplate(
    id: number,
    updateData: Partial<InsertTemplate>,
  ): Promise<Template | undefined> {
    const [template] = await db
      .update(templates)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(templates.id, id))
      .returning();
    return template || undefined;
  }

  async deleteTemplate(id: number): Promise<boolean> {
    // Delete related tasks first
    await this.deleteTemplateTasksByTemplate(id);
    await this.deleteTaskListsByTemplate(id);

    const result = await db.delete(templates).where(eq(templates.id, id));
    return result.rowCount! > 0;
  }

  // TaskList operations
  async createTaskList(insertTaskList: InsertTaskList): Promise<TaskList> {
    const [taskList] = await db
      .insert(taskLists)
      .values(insertTaskList)
      .returning();
    return taskList;
  }

  async getTaskList(id: number): Promise<TaskList | undefined> {
    const [taskList] = await db
      .select()
      .from(taskLists)
      .where(eq(taskLists.id, id));
    return taskList || undefined;
  }

  async getTaskListsByTemplate(templateId: number): Promise<TaskList[]> {
    return db
      .select()
      .from(taskLists)
      .where(eq(taskLists.templateId, templateId));
  }

  async updateTaskList(
    id: number,
    updateData: Partial<InsertTaskList>,
  ): Promise<TaskList | undefined> {
    const [taskList] = await db
      .update(taskLists)
      .set(updateData)
      .where(eq(taskLists.id, id))
      .returning();
    return taskList || undefined;
  }

  async deleteTaskList(id: number): Promise<boolean> {
    const result = await db.delete(taskLists).where(eq(taskLists.id, id));
    return result.rowCount! > 0;
  }

  async deleteTaskListsByTemplate(templateId: number): Promise<void> {
    await db.delete(taskLists).where(eq(taskLists.templateId, templateId));
  }

  // Project TaskList operations
  async createProjectTaskList(
    insertProjectTaskList: InsertProjectTaskList,
  ): Promise<ProjectTaskList> {
    const [taskList] = await db
      .insert(projectTaskLists)
      .values(insertProjectTaskList)
      .returning();
    return taskList;
  }

  async getProjectTaskList(id: number): Promise<ProjectTaskList | undefined> {
    const [taskList] = await db
      .select()
      .from(projectTaskLists)
      .where(eq(projectTaskLists.id, id));
    return taskList || undefined;
  }

  async getProjectTaskListsByProject(
    projectId: number,
  ): Promise<ProjectTaskList[]> {
    return db
      .select()
      .from(projectTaskLists)
      .where(eq(projectTaskLists.projectId, projectId));
  }

  async updateProjectTaskList(
    id: number,
    updateData: Partial<InsertProjectTaskList>,
  ): Promise<ProjectTaskList | undefined> {
    const [taskList] = await db
      .update(projectTaskLists)
      .set(updateData)
      .where(eq(projectTaskLists.id, id))
      .returning();
    return taskList || undefined;
  }

  async deleteProjectTaskList(id: number): Promise<boolean> {
    const result = await db
      .delete(projectTaskLists)
      .where(eq(projectTaskLists.id, id));
    return result.rowCount! > 0;
  }

  async deleteProjectTaskListsByProject(projectId: number): Promise<void> {
    await db
      .delete(projectTaskLists)
      .where(eq(projectTaskLists.projectId, projectId));
  }

  // For now, just include the core template task operations to get started
  // (The full implementation would include all methods from the interface)

  async createTemplateTask(
    insertTemplateTask: InsertTemplateTask,
  ): Promise<TemplateTask> {
    const [task] = await db
      .insert(templateTasks)
      .values(insertTemplateTask)
      .returning();
    return task;
  }

  async getTemplateTask(id: number): Promise<TemplateTask | undefined> {
    const [task] = await db
      .select()
      .from(templateTasks)
      .where(eq(templateTasks.id, id));
    return task || undefined;
  }

  async getTemplateTasksByTemplate(
    templateId: number,
  ): Promise<TemplateTask[]> {
    return db
      .select()
      .from(templateTasks)
      .where(eq(templateTasks.templateId, templateId));
  }

  async updateTemplateTask(
    id: number,
    updateData: Partial<InsertTemplateTask>,
  ): Promise<TemplateTask | undefined> {
    const [task] = await db
      .update(templateTasks)
      .set(updateData)
      .where(eq(templateTasks.id, id))
      .returning();
    return task || undefined;
  }

  async deleteTemplateTask(id: number): Promise<boolean> {
    const result = await db
      .delete(templateTasks)
      .where(eq(templateTasks.id, id));
    return result.rowCount! > 0;
  }

  async deleteTemplateTasksByTemplate(templateId: number): Promise<void> {
    await db
      .delete(templateTasks)
      .where(eq(templateTasks.templateId, templateId));
  }

  // Project operations
  async createProject(insertProject: InsertProject): Promise<Project> {
    const [project] = await db
      .insert(projects)
      .values(insertProject)
      .returning();
    return project;
  }

  async getProject(id: number): Promise<Project | undefined> {
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id));
    return project || undefined;
  }

  async getAllProjects(): Promise<Project[]> {
    return db.select().from(projects);
  }

  async updateProject(
    id: number,
    updateData: Partial<InsertProject>,
  ): Promise<Project | undefined> {
    const [project] = await db
      .update(projects)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();
    return project || undefined;
  }

  async deleteProject(id: number): Promise<boolean> {
    try {
      // Get all tasks for this project to delete their comments first
      const projectTasks = await this.getTasksByProject(id);

      // Delete all task comments for tasks in this project
      for (const task of projectTasks) {
        await db.delete(taskComments).where(eq(taskComments.taskId, task.id));
      }

      // Delete tasks in this project
      await this.deleteTasksByProject(id);

      // Delete project task lists
      await this.deleteProjectTaskListsByProject(id);

      // Finally delete the project
      const result = await db.delete(projects).where(eq(projects.id, id));
      return result.rowCount! > 0;
    } catch (error) {
      console.error("Error deleting project:", error);
      throw error;
    }
  }

  // Task operations
  async createTask(insertTask: InsertTask): Promise<Task> {
    const result: any = await db.insert(tasks).values(insertTask).returning();
    return result[0];
  }

  async getTask(id: number): Promise<Task | undefined> {
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
    return task || undefined;
  }

  async getTasks(): Promise<Task[]> {
    return db.select().from(tasks);
  }

  async getTasksByProject(projectId: number): Promise<Task[]> {
    return db.select().from(tasks).where(eq(tasks.projectId, projectId));
  }

  async getTasksByRole(userId: number, role: string): Promise<Task[]> {
    if (role === 'admin') {
      // Admin can see all tasks
      return db.select().from(tasks);
    } else {
      // Get projects where user is involved (created, managing, or team member)
      const userProjects = await db.select().from(projects).where(
        or(
          eq(projects.createdBy, userId),
          eq(projects.projectManagerId, userId),
          sql`${userId} = ANY(${projects.teamMembers})`
        )
      );
      
      const projectIds = userProjects.map(p => p.id);
      
      if (projectIds.length === 0) {
        // User has no projects, return empty array
        return [];
      }
      
      if (role === 'manager') {
        // Manager can see all tasks from their projects
        return db.select().from(tasks).where(
          inArray(tasks.projectId, projectIds)
        );
      } else {
        // Member can only see tasks assigned to them from their projects
        return db.select().from(tasks).where(
          and(
            eq(tasks.assigneeId, userId),
            inArray(tasks.projectId, projectIds)
          )
        );
      }
    }
  }

  async updateTask(
    id: number,
    updateData: Partial<InsertTask>,
  ): Promise<Task | undefined> {
    // Convert date strings to Date objects for timestamp fields
    const processedData: any = { ...updateData };

    // List of all possible date fields that might need conversion
    const dateFields = [
      "startDate",
      "dueDate",
      "scheduledDate",
      "actualStartDate",
      "completedDate",
      "recurrenceEndDate",
    ];

    // Convert any date strings to Date objects
    dateFields.forEach((field) => {
      if (processedData[field]) {
        if (typeof processedData[field] === "string") {
          try {
            processedData[field] = new Date(processedData[field]);
          } catch (error) {
            console.error(`Error converting ${field} to Date:`, error);
            delete processedData[field]; // Remove invalid date
          }
        } else if (
          processedData[field] instanceof Date &&
          isNaN(processedData[field].getTime())
        ) {
          // Remove invalid Date objects
          delete processedData[field];
        }
      }
    });

    try {
      const [task] = await db
        .update(tasks)
        .set({ ...processedData, updatedAt: new Date() })
        .where(eq(tasks.id, id))
        .returning();
      return task || undefined;
    } catch (error) {
      console.error("Error updating task:", error);
      throw error;
    }
  }

  async deleteTask(id: number): Promise<boolean> {
    const result = await db.delete(tasks).where(eq(tasks.id, id));
    return result.rowCount! > 0;
  }

  async deleteTasksByProject(projectId: number): Promise<void> {
    await db.delete(tasks).where(eq(tasks.projectId, projectId));
  }

  async completeTask(
    taskId: number,
    userId: number,
  ): Promise<Task | undefined> {
    const updateData: any = {
      status: "completed",
      completedDate: new Date(),
    };
    return this.updateTask(taskId, updateData);
  }

  async createRecurringTask(originalTaskId: number): Promise<Task | undefined> {
    try {
      const originalTask = await this.getTask(originalTaskId);
      if (!originalTask || !originalTask.isRecurring) {
        return undefined;
      }

      // Check if we've reached the recurrence limit
      if (
        originalTask.recurrenceEndAfter &&
        originalTask.currentRecurrence !== null &&
        originalTask.currentRecurrence >= originalTask.recurrenceEndAfter
      ) {
        return undefined;
      }

      // Calculate next due date based on recurrence frequency
      let nextDueDate: Date | null = null;
      if (originalTask.dueDate) {
        const currentDue = new Date(originalTask.dueDate);
        nextDueDate = new Date(currentDue);

        switch (originalTask.recurrenceFrequency) {
          case "daily":
            nextDueDate.setDate(nextDueDate.getDate() + 1);
            break;
          case "weekly":
            nextDueDate.setDate(nextDueDate.getDate() + 7);
            break;
          case "monthly":
            nextDueDate.setMonth(nextDueDate.getMonth() + 1);
            break;
        }
      }

      // Extract base title (remove existing numbering if present)
      let baseTitle = originalTask.title;
      const titleMatch = baseTitle.match(/^(.*?)\s*\(\d+\/\d+\)$/);
      if (titleMatch) {
        baseTitle = titleMatch[1];
      }
      
      // Create the next recurring instance
      const nextTaskData: any = {
        projectId: originalTask.projectId,
        projectTaskListId: originalTask.projectTaskListId,
        taskListName: originalTask.taskListName, // Ensure task list name is copied
        title: `${baseTitle} (${(originalTask.currentRecurrence ?? 0) + 1}/${originalTask.recurrenceCount})`,
        description: originalTask.description,
        assigneeId: originalTask.assigneeId,
        status: "todo",
        priority: originalTask.priority,
        dueDate: nextDueDate,
        startAfter: originalTask.startAfter,
        duration: originalTask.duration,
        isRecurring: true,
        recurrenceFrequency: originalTask.recurrenceFrequency,
        recurrenceCount: originalTask.recurrenceCount,
        currentRecurrence: (originalTask.currentRecurrence ?? 0) + 1,
        parentTaskId: originalTask.parentTaskId || originalTaskId,
        recurrenceEndAfter: originalTask.recurrenceEndAfter,
        createNextAfterClosing: originalTask.createNextAfterClosing,
        retainComments: originalTask.retainComments,
        retainSubtasks: originalTask.retainSubtasks,
        requiresCompletionComment: originalTask.requiresCompletionComment,
        businessSettings: originalTask.businessSettings,
      };

      // Handle subtasks retention
      if (originalTask.retainSubtasks && originalTask.subtasks) {
        nextTaskData.subtasks = originalTask.subtasks;
      }

      const newTask = await this.createTask(nextTaskData);

      // Handle comment retention if enabled
      if (originalTask.retainComments) {
        await this.carryOverCommentsToNextInstances(originalTaskId);
      }

      return newTask;
    } catch (error) {
      console.error("Error creating recurring task:", error);
      return undefined;
    }
  }

  // Client operations
  async createClient(insertClient: InsertClient): Promise<Client> {
    const [client] = await db.insert(clients).values(insertClient).returning();
    return client;
  }

  async getClient(id: number): Promise<Client | undefined> {
    const [client] = await db.select().from(clients).where(eq(clients.id, id));
    return client || undefined;
  }

  async getAllClients(): Promise<Client[]> {
    return db.select().from(clients);
  }

  async updateClient(
    id: number,
    updateData: Partial<InsertClient>,
  ): Promise<Client | undefined> {
    const [client] = await db
      .update(clients)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(clients.id, id))
      .returning();
    return client || undefined;
  }

  async deleteClient(id: number): Promise<boolean> {
    await this.deleteContactsByClient(id);
    const result = await db.delete(clients).where(eq(clients.id, id));
    return result.rowCount! > 0;
  }

  // Contact operations
  async createContact(insertContact: InsertContact): Promise<Contact> {
    const [contact] = await db
      .insert(contacts)
      .values(insertContact)
      .returning();
    return contact;
  }

  async getContact(id: number): Promise<Contact | undefined> {
    const [contact] = await db
      .select()
      .from(contacts)
      .where(eq(contacts.id, id));
    return contact || undefined;
  }

  async getContactsByClient(clientId: number): Promise<Contact[]> {
    return db.select().from(contacts).where(eq(contacts.clientId, clientId));
  }

  async getAllContacts(): Promise<Contact[]> {
    return db.select().from(contacts);
  }

  async updateContact(
    id: number,
    updateData: Partial<InsertContact>,
  ): Promise<Contact | undefined> {
    const [contact] = await db
      .update(contacts)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(contacts.id, id))
      .returning();
    return contact || undefined;
  }

  async deleteContact(id: number): Promise<boolean> {
    const result = await db.delete(contacts).where(eq(contacts.id, id));
    return result.rowCount! > 0;
  }

  async deleteContactsByClient(clientId: number): Promise<void> {
    await db.delete(contacts).where(eq(contacts.clientId, clientId));
  }

  // Task comment operations
  async createTaskComment(
    insertComment: InsertTaskComment,
  ): Promise<TaskComment> {
    const [comment] = await db
      .insert(taskComments)
      .values(insertComment)
      .returning();
    return comment;
  }

  async getTaskComments(taskId: number): Promise<TaskComment[]> {
    return db
      .select()
      .from(taskComments)
      .where(eq(taskComments.taskId, taskId));
  }

  async updateTaskComment(
    id: number,
    updateData: Partial<InsertTaskComment>,
  ): Promise<TaskComment | undefined> {
    const [comment] = await db
      .update(taskComments)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(taskComments.id, id))
      .returning();
    return comment || undefined;
  }

  async deleteTaskComment(id: number): Promise<boolean> {
    const result = await db.delete(taskComments).where(eq(taskComments.id, id));
    return result.rowCount! > 0;
  }

  async updateAllRecurringTaskInstances(
    taskId: number,
    updates: Partial<Task>
  ): Promise<void> {
    try {
      const task = await this.getTask(taskId);
      if (!task || !task.isRecurring) {
        
        return;
      }

      // Get the parent task ID (if this is a child, use its parent; otherwise use its own ID)
      const parentTaskId = task.parentTaskId || taskId;
      

      // Find all recurring instances with the same parent OR same recurrence group
      const recurringTasks = await db
        .select()
        .from(tasks)
        .where(
          or(
            eq(tasks.parentTaskId, parentTaskId),
            eq(tasks.id, parentTaskId),
            // Also include tasks that share the same recurrence pattern and title base
            and(
              eq(tasks.isRecurring, true),
              eq(tasks.recurrenceCount, task.recurrenceCount || 1),
              // Match base title pattern for upfront-created tasks
              task.title.includes('(') ? 
                sql`${tasks.title} LIKE ${task.title.split('(')[0].trim() + '%'}` :
                eq(tasks.title, task.title)
            )
          )
        );

      

      // Update all instances including the current one to ensure consistency
      for (const recurringTask of recurringTasks) {
        
        await db
          .update(tasks)
          .set({ ...updates, updatedAt: new Date() })
          .where(eq(tasks.id, recurringTask.id));
      }

      
    } catch (error) {
      console.error("Error updating recurring task instances:", error);
    }
  }

  async carryOverCommentsToNextInstances(
    completedTaskId: number,
  ): Promise<void> {
    try {
      // Get all comments for the completed task
      const comments = await this.getTaskComments(completedTaskId);
      if (comments.length === 0) {
        
        return;
      }

      // Get the completed task information
      const completedTask = await this.getTask(completedTaskId);
      if (!completedTask || !completedTask.isRecurring) {
        
        return;
      }

      

      // Find the next task in the series based on the pattern
      let nextTasks: Task[] = [];

      if (completedTask.createNextAfterClosing) {
        // For tasks created after closing, look for most recent todo task
        const parentTaskId = completedTask.parentTaskId || completedTaskId;
        nextTasks = await db
          .select()
          .from(tasks)
          .where(
            and(
              or(
                eq(tasks.parentTaskId, parentTaskId),
                eq(tasks.id, parentTaskId)
              ),
              eq(tasks.status, "todo")
            )
          )
          .orderBy(desc(tasks.createdAt))
          .limit(1);
      } else {
        // For upfront-created tasks, find the next task in sequence
        if (completedTask.currentRecurrence && completedTask.recurrenceCount) {
          const nextOccurrence = completedTask.currentRecurrence + 1;
          if (nextOccurrence <= completedTask.recurrenceCount) {
            const baseTitle = completedTask.title.replace(/\s*\(\d+\/\d+\)$/, '');
            const nextTitle = `${baseTitle} (${nextOccurrence}/${completedTask.recurrenceCount})`;
            
            nextTasks = await db
              .select()
              .from(tasks)
              .where(
                and(
                  eq(tasks.title, nextTitle),
                  eq(tasks.projectId, completedTask.projectId),
                  eq(tasks.isRecurring, true)
                )
              )
              .limit(1);
          }
        }
      }

      if (nextTasks.length === 0) {
        
        return;
      }

      const nextTask: Task = nextTasks[0];
      

      // Check if comments have already been carried over to avoid duplicates
      const existingCarriedComments = await db
        .select()
        .from(taskComments)
        .where(
          and(
            eq(taskComments.taskId, nextTask.id),
            eq(taskComments.carriedFromTaskId, completedTaskId)
          )
        );

      if (existingCarriedComments.length > 0) {
        
        return;
      }

      // Copy comments to the next task instance
      for (const comment of comments) {
        await this.createTaskComment({
          taskId: nextTask.id,
          userId: comment.userId,
          content: comment.content,
          isCarriedOver: true,
          carriedFromTaskId: completedTaskId,
        });
        
      }

      
    } catch (error) {
      console.error("Error carrying over comments:", error);
    }
  }

  // Business Calendar Settings operations
  async getBusinessCalendarSettings(): Promise<BusinessCalendarSettings> {
    const [settings] = await db
      .select()
      .from(businessCalendarSettings)
      .limit(1);
    if (settings) return settings;

    // Create default if none exists
    return this.createBusinessCalendarSettings({
      workingHoursStart: "10:00",
      workingHoursEnd: "19:00",
      workingDays: ["1", "2", "3", "4", "5", "6"],
      offSaturdays: "2nd-4th",
      holidays: [],
      timezone: "Asia/Kolkata",
    });
  }

  async createBusinessCalendarSettings(
    insertSettings: InsertBusinessCalendarSettings,
  ): Promise<BusinessCalendarSettings> {
    const [settings] = await db
      .insert(businessCalendarSettings)
      .values(insertSettings)
      .returning();
    return settings;
  }

  async updateBusinessCalendarSettings(
    id: number,
    updateData: Partial<InsertBusinessCalendarSettings>,
  ): Promise<BusinessCalendarSettings> {
    const [settings] = await db
      .update(businessCalendarSettings)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(businessCalendarSettings.id, id))
      .returning();
    return settings;
  }

  // Holiday operations
  async getHolidays(): Promise<Holiday[]> {
    return db.select().from(holidays);
  }

  async createHoliday(insertHoliday: InsertHoliday): Promise<Holiday> {
    const [holiday] = await db
      .insert(holidays)
      .values(insertHoliday)
      .returning();
    return holiday;
  }

  async updateHoliday(
    id: number,
    updateData: Partial<InsertHoliday>,
  ): Promise<Holiday | undefined> {
    const [holiday] = await db
      .update(holidays)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(holidays.id, id))
      .returning();
    return holiday || undefined;
  }

  async deleteHoliday(id: number): Promise<boolean> {
    const result = await db.delete(holidays).where(eq(holidays.id, id));
    return result.rowCount! > 0;
  }

  async bulkCreateHolidays(holidayList: InsertHoliday[]): Promise<Holiday[]> {
    if (holidayList.length === 0) return [];

    const createdHolidays = await db
      .insert(holidays)
      .values(holidayList)
      .returning();

    return createdHolidays;
  }

  // Template to Project operations
  async copyTemplateTasksToProject(
    templateId: number,
    projectId: number,
  ): Promise<void> {
    try {
      // Get all task lists for this template
      const templateTaskLists = await this.getTaskListsByTemplate(templateId);

      // Create corresponding project task lists
      const taskListMapping = new Map<number, number>();

      for (const templateTaskList of templateTaskLists) {
        const projectTaskList = await this.createProjectTaskList({
          projectId,
          name: templateTaskList.name,
          description: templateTaskList.description,
          // position: templateTaskList.position,
        });
        taskListMapping.set(templateTaskList.id, projectTaskList.id);
      }

      // Get all template tasks
      const templateTasks = await this.getTemplateTasksByTemplate(templateId);

      // Create corresponding project tasks
      for (const templateTask of templateTasks) {
        if (templateTask.taskListId === null) continue;
        const projectTaskListId = taskListMapping.get(templateTask.taskListId);
        if (!projectTaskListId) continue;

        // Find the task list name
        const templateTaskList = templateTaskLists.find(
          (tl) => tl.id === templateTask.taskListId,
        );

        // Map template task fields to project task fields
        const projectTaskData: any = {
          projectId,
          projectTaskListId,

          taskListName: templateTaskList?.name || "General",
          title: templateTask.title,
          description: templateTask.description,
          priority: templateTask.priority,
          status: "todo", // Always start as todo
          subtasks: templateTask.subtasks,
          requiresCompletionComment: templateTask.requiresCompletionComment,
          startAfter: templateTask.startAfter,
          duration: templateTask.duration,
        };

        // Handle recurrence settings mapping from template to project task
        if (templateTask.recurrence && templateTask.recurrence !== "None") {
          projectTaskData.recurrence = templateTask.recurrence; // Keep original format (Daily, Weekly, etc.)
          projectTaskData.recurrenceFrequency = 1; // Default interval
          projectTaskData.recurrenceEndAfter = templateTask.recurrenceEndAfter;
          projectTaskData.createNextAfterClosing = templateTask.createNextAfterClosing;
          projectTaskData.retainComments = templateTask.retainComments;
          projectTaskData.retainSubtasks = templateTask.retainSubtasks;
          
          // Use the same recurring task creation logic as the routes
          const totalOccurrences = templateTask.recurrenceEndAfter || 1;
          const intervalCount = 1; // Default interval count
          
          if (templateTask.createNextAfterClosing) {
            // Only create the first instance - subsequent ones will be created on completion
            const firstTaskData = {
              ...projectTaskData,
              title: `${projectTaskData.title} (1/${totalOccurrences})`,
              isRecurring: true,
              recurrenceCount: totalOccurrences,
              currentRecurrence: 1,
              parentTaskId: null,
              recurrenceFrequency: templateTask.recurrence.toLowerCase(), // daily, weekly, etc.
            };
            
            await this.createTask(firstTaskData);
          } else {
            // Create all instances upfront
            let firstTaskId = null;
            
            for (let i = 1; i <= totalOccurrences; i++) {
              let taskDueDate = null;
              
              // Calculate due date for each instance based on recurrence
              if (projectTaskData.dueDate) {
                const baseDueDate = new Date(projectTaskData.dueDate);
                const instanceOffset = (i - 1) * intervalCount;
                
                switch (templateTask.recurrence) {
                  case "Daily":
                    taskDueDate = new Date(
                      baseDueDate.getTime() + instanceOffset * 24 * 60 * 60 * 1000,
                    );
                    break;
                  case "Weekly":
                    taskDueDate = new Date(
                      baseDueDate.getTime() + instanceOffset * 7 * 24 * 60 * 60 * 1000,
                    );
                    break;
                  case "Monthly":
                    taskDueDate = new Date(baseDueDate);
                    taskDueDate.setMonth(taskDueDate.getMonth() + instanceOffset);
                    break;
                  default:
                    taskDueDate = baseDueDate;
                }
              }
              
              const instanceTaskData: any = {
                ...projectTaskData,
                title: `${projectTaskData.title} (${i}/${totalOccurrences})`,
                dueDate: taskDueDate ? taskDueDate.toISOString() : null,
                isRecurring: true,
                recurrenceCount: totalOccurrences,
                currentRecurrence: i,
                parentTaskId: firstTaskId,
                recurrenceFrequency: templateTask.recurrence.toLowerCase(), // daily, weekly, etc.
              };
              
              const instanceTask: any = await this.createTask(instanceTaskData);
              
              // Set the first task as the parent for subsequent tasks
              if (i === 1) {
                firstTaskId = instanceTask.id;
                // Update the first task to reference itself correctly
                await this.updateTask(instanceTask.id, { parentTaskId: null });
              }
            }
          }
        } else {
          // Non-recurring task - create normally
          await this.createTask(projectTaskData);
        }
      }
    } catch (error) {
      console.error("Error copying template tasks to project:", error);
      throw error;
    }
  }

  // Task dependency methods (placeholders for now)
  async checkTaskDependencies(taskId: number): Promise<boolean> {
    // For now, return false (not blocked)
    return false;
  }

  async updateTaskBlockedStatus(taskId: number): Promise<void> {
    // Placeholder implementation
  }

  // User Statistics operations
  async getUserStats(userId: number): Promise<UserStats | null> {
    const [stats] = await db
      .select()
      .from(userStats)
      .where(eq(userStats.userId, userId))
      .limit(1);
    
    if (!stats) {
      // Initialize stats for new user
      const now = new Date();
      const [newStats] = await db
        .insert(userStats)
        .values({
          userId,
          currentMonth: now.getMonth() + 1,
          currentYear: now.getFullYear(),
          currentWeek: this.getWeekNumber(now),
        })
        .returning();
      return newStats;
    }
    
    return stats;
  }

  async updateUserStats(
    userId: number,
    updates: Partial<InsertUserStats>
  ): Promise<UserStats> {
    const [updatedStats] = await db
      .update(userStats)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(userStats.userId, userId))
      .returning();
    
    return updatedStats;
  }

  async getAllUserStats(): Promise<UserStats[]> {
    return db.select().from(userStats);
  }

  // Reward system methods
  async addRewardPoints(userId: number, points: number, reason: string): Promise<void> {
    const currentStats = await this.getUserStats(userId);
    if (!currentStats) return;

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const currentWeek = this.getWeekNumber(now);

    let updates: Partial<InsertUserStats> = {
      totalRewardPoints: (currentStats.totalRewardPoints || 0) + points,
      lastActivityDate: now.toISOString().split('T')[0], // Convert to date string
    };

    // Update monthly stats if same month/year
    if (currentStats.currentMonth === currentMonth && currentStats.currentYear === currentYear) {
      updates.monthlyRewardPoints = (currentStats.monthlyRewardPoints || 0) + points;
    } else {
      // Reset monthly stats for new month
      updates.monthlyRewardPoints = points;
      updates.currentMonth = currentMonth;
      updates.currentYear = currentYear;
      updates.monthlyTasksCompleted = 0;
      updates.monthlyTasksOverdue = 0;
    }

    // Update weekly stats if same week
    if (currentStats.currentWeek === currentWeek) {
      updates.weeklyRewardPoints = (currentStats.weeklyRewardPoints || 0) + points;
    } else {
      // Reset weekly stats for new week
      updates.weeklyRewardPoints = points;
      updates.currentWeek = currentWeek;
      updates.weeklyTasksCompleted = 0;
      updates.weeklyTasksOverdue = 0;
    }

    await this.updateUserStats(userId, updates);
  }

  async recordTaskCompletion(userId: number, wasOverdue: boolean = false): Promise<void> {
    const currentStats = await this.getUserStats(userId);
    if (!currentStats) return;

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const currentWeek = this.getWeekNumber(now);

    let updates: Partial<InsertUserStats> = {
      totalTasksCompleted: (currentStats.totalTasksCompleted || 0) + 1,
      lastActivityDate: now.toISOString().split('T')[0],
    };

    // Reward points: +1 for completion, -1 if it was overdue
    const rewardPoints = wasOverdue ? 0 : 1; // Net 0 if overdue, +1 if on time
    updates.totalRewardPoints = (currentStats.totalRewardPoints || 0) + rewardPoints;

    if (wasOverdue) {
      updates.totalTasksOverdue = (currentStats.totalTasksOverdue || 0) + 1;
    }

    // Update streak
    if (!wasOverdue) {
      updates.currentCompletionStreak = (currentStats.currentCompletionStreak || 0) + 1;
      updates.longestCompletionStreak = Math.max(
        currentStats.longestCompletionStreak || 0,
        updates.currentCompletionStreak
      );
    } else {
      updates.currentCompletionStreak = 0; // Break streak if overdue
    }

    // Update monthly stats
    if (currentStats.currentMonth === currentMonth && currentStats.currentYear === currentYear) {
      updates.monthlyTasksCompleted = (currentStats.monthlyTasksCompleted || 0) + 1;
      updates.monthlyRewardPoints = (currentStats.monthlyRewardPoints || 0) + rewardPoints;
      if (wasOverdue) {
        updates.monthlyTasksOverdue = (currentStats.monthlyTasksOverdue || 0) + 1;
      }
    } else {
      // Reset monthly stats for new month
      updates.monthlyTasksCompleted = 1;
      updates.monthlyRewardPoints = rewardPoints;
      updates.monthlyTasksOverdue = wasOverdue ? 1 : 0;
      updates.currentMonth = currentMonth;
      updates.currentYear = currentYear;
    }

    // Update weekly stats
    if (currentStats.currentWeek === currentWeek) {
      updates.weeklyTasksCompleted = (currentStats.weeklyTasksCompleted || 0) + 1;
      updates.weeklyRewardPoints = (currentStats.weeklyRewardPoints || 0) + rewardPoints;
      if (wasOverdue) {
        updates.weeklyTasksOverdue = (currentStats.weeklyTasksOverdue || 0) + 1;
      }
    } else {
      // Reset weekly stats for new week
      updates.weeklyTasksCompleted = 1;
      updates.weeklyRewardPoints = rewardPoints;
      updates.weeklyTasksOverdue = wasOverdue ? 1 : 0;
      updates.currentWeek = currentWeek;
    }

    await this.updateUserStats(userId, updates);
  }

  private getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  }

  // Timer session operations
  async createTimerSession(insertSession: InsertTimerSession): Promise<TimerSession> {
    const [session] = await db
      .insert(timerSessions)
      .values(insertSession)
      .returning();
    return session;
  }

  async getActiveTimerSession(taskId: number, userId: number): Promise<TimerSession | undefined> {
    const [session] = await db
      .select()
      .from(timerSessions)
      .where(
        and(
          eq(timerSessions.taskId, taskId),
          eq(timerSessions.userId, userId),
          eq(timerSessions.isActive, true)
        )
      )
      .orderBy(desc(timerSessions.startedAt))
      .limit(1);
    return session || undefined;
  }

  async updateTimerSession(
    id: number,
    updateData: Partial<InsertTimerSession>,
  ): Promise<TimerSession | undefined> {
    const [session] = await db
      .update(timerSessions)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(timerSessions.id, id))
      .returning();
    return session || undefined;
  }

  async pauseTimerSession(id: number): Promise<TimerSession | undefined> {
    return this.updateTimerSession(id, {
      pausedAt: new Date(),
      isPaused: true,
    });
  }

  async resumeTimerSession(id: number): Promise<TimerSession | undefined> {
    return this.updateTimerSession(id, {
      resumedAt: new Date(),
      isPaused: false,
    });
  }

  async stopTimerSession(id: number): Promise<TimerSession | undefined> {
    return this.updateTimerSession(id, {
      endedAt: new Date(),
      isActive: false,
      isPaused: false,
    });
  }

  async getTimerSessionsByTask(taskId: number): Promise<TimerSession[]> {
    return db
      .select()
      .from(timerSessions)
      .where(eq(timerSessions.taskId, taskId))
      .orderBy(desc(timerSessions.startedAt));
  }

  async getTimerSessionsByUser(userId: number): Promise<TimerSession[]> {
    return db
      .select()
      .from(timerSessions)
      .where(eq(timerSessions.userId, userId))
      .orderBy(desc(timerSessions.startedAt));
  }

  // Email settings operations
  async getEmailSettings(): Promise<EmailSettings | undefined> {
    const settings = await db
      .select()
      .from(emailSettings)
      .where(eq(emailSettings.isActive, true))
      .limit(1);
    return settings[0];
  }

  async createEmailSettings(insertSettings: InsertEmailSettings): Promise<EmailSettings> {
    const [settings] = await db
      .insert(emailSettings)
      .values(insertSettings)
      .returning();
    return settings;
  }

  async updateEmailSettings(id: number, updateSettings: Partial<InsertEmailSettings>): Promise<EmailSettings | undefined> {
    const [settings] = await db
      .update(emailSettings)
      .set({ ...updateSettings, updatedAt: new Date() })
      .where(eq(emailSettings.id, id))
      .returning();
    return settings;
  }

  // Email log operations
  async createEmailLog(insertLog: InsertEmailLog): Promise<EmailLog> {
    const [log] = await db
      .insert(emailLogs)
      .values(insertLog)
      .returning();
    return log;
  }

  async getEmailLogs(limit: number = 100): Promise<EmailLog[]> {
    return db
      .select()
      .from(emailLogs)
      .orderBy(desc(emailLogs.createdAt))
      .limit(limit);
  }

  async getEmailLogsByUser(userId: number): Promise<EmailLog[]> {
    return db
      .select()
      .from(emailLogs)
      .where(eq(emailLogs.userId, userId))
      .orderBy(desc(emailLogs.createdAt));
  }

  async getEmailLogsByProject(projectId: number): Promise<EmailLog[]> {
    return db
      .select()
      .from(emailLogs)
      .where(eq(emailLogs.projectId, projectId))
      .orderBy(desc(emailLogs.createdAt));
  }

  async updateEmailLogStatus(id: number, status: 'sent' | 'failed', errorMessage?: string): Promise<EmailLog | undefined> {
    const [log] = await db
      .update(emailLogs)
      .set({ 
        status, 
        sentAt: status === 'sent' ? new Date() : undefined,
        errorMessage 
      })
      .where(eq(emailLogs.id, id))
      .returning();
    return log;
  }

  // Email subscription operations
  async getEmailSubscription(userId: number): Promise<EmailSubscription | undefined> {
    const subscriptions = await db
      .select()
      .from(emailSubscriptions)
      .where(eq(emailSubscriptions.userId, userId))
      .limit(1);
    return subscriptions[0];
  }

  async createEmailSubscription(insertSubscription: InsertEmailSubscription): Promise<EmailSubscription> {
    const [subscription] = await db
      .insert(emailSubscriptions)
      .values(insertSubscription)
      .returning();
    return subscription;
  }

  async updateEmailSubscription(userId: number, updateSubscription: Partial<InsertEmailSubscription>): Promise<EmailSubscription | undefined> {
    const [subscription] = await db
      .update(emailSubscriptions)
      .set({ ...updateSubscription, updatedAt: new Date() })
      .where(eq(emailSubscriptions.userId, userId))
      .returning();
    return subscription;
  }

  async getAllEmailSubscriptions(): Promise<EmailSubscription[]> {
    return db
      .select()
      .from(emailSubscriptions)
      .orderBy(asc(emailSubscriptions.userId));
  }

  // Daily summary data operations
  async getDailySummaryData(userId: number, projectIds?: number[]): Promise<{
    overdue: Task[];
    today: Task[];
    inProgress: Task[];
    completed: Task[];
  }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Base query conditions
    let whereConditions = [];
    
    // Filter by project IDs if specified, otherwise filter by user's assigned tasks
    if (projectIds && projectIds.length > 0) {
      whereConditions.push(inArray(tasks.projectId, projectIds));
    } else {
      whereConditions.push(eq(tasks.assigneeId, userId));
    }

    // Get overdue tasks
    const overdue = await db
      .select()
      .from(tasks)
      .where(and(
        ...whereConditions,
        sql`${tasks.dueDate} < ${today}`,
        or(
          eq(tasks.status, "todo"),
          eq(tasks.status, "in_progress")
        )
      ))
      .orderBy(asc(tasks.dueDate));

    // Get today's tasks
    const todayTasks = await db
      .select()
      .from(tasks)
      .where(and(
        ...whereConditions,
        sql`${tasks.dueDate} >= ${today}`,
        sql`${tasks.dueDate} < ${tomorrow}`,
        or(
          eq(tasks.status, "todo"),
          eq(tasks.status, "in_progress")
        )
      ))
      .orderBy(asc(tasks.dueDate));

    // Get in-progress tasks
    const inProgress = await db
      .select()
      .from(tasks)
      .where(and(
        ...whereConditions,
        eq(tasks.status, "in_progress")
      ))
      .orderBy(asc(tasks.dueDate));

    // Get completed tasks from today
    const completed = await db
      .select()
      .from(tasks)
      .where(and(
        ...whereConditions,
        eq(tasks.status, "completed"),
        sql`${tasks.completedDate} >= ${today}`,
        sql`${tasks.completedDate} < ${tomorrow}`
      ))
      .orderBy(desc(tasks.completedDate));

    return {
      overdue,
      today: todayTasks,
      inProgress,
      completed
    };
  }
}

export const storage = new DatabaseStorage();
