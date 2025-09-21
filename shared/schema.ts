import {
  pgTable,
  text,
  serial,
  integer,
  boolean,
  timestamp,
  json,
  decimal,
  varchar,
  date,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  profilePictureUrl: text("profile_picture_url"),
  role: text("role").notNull().default("member"), // admin, manager, member
  departments: text("departments").array().default([]),
  isActive: boolean("is_active").notNull().default(true),
  salary: integer("salary"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const templates = pgTable("templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  categories: text("categories").array().default([]), // Changed to support multiple categories
  createdBy: integer("created_by")
    .references(() => users.id)
    .notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const taskLists = pgTable("task_lists", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id")
    .references(() => templates.id)
    .notNull(),
  name: text("name").notNull(),
  description: text("description"),
  order: integer("order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const templateTasks = pgTable("template_tasks", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id")
    .references(() => templates.id)
    .notNull(),
  taskListId: integer("task_list_id").references(() => taskLists.id),
  title: text("title").notNull(), // Task name
  description: text("description"), // Rich text format task description
  subtasks: text("subtasks").array().default([]), // Virtual group of tasks
  attachments: text("attachments").array().default([]), // Task files
  defaultAssigneeId: integer("default_assignee_id").references(() => users.id), // Task owner
  startAfter: integer("start_after").default(0), // Days after project start (day 0)
  duration: decimal("duration", { precision: 10, scale: 3 }).default("1"), // Duration in days (allows decimals)
  priority: text("priority", { enum: ["Low", "Medium", "High"] }).default(
    "Medium"
  ),
  recurrence: text("recurrence", {
    enum: ["None", "Daily", "Weekly", "Monthly"],
  }).default("None"),
  recurrenceFrequency: integer("recurrence_frequency").default(1), // Once every X days/weeks/months
  recurrenceEndAfter: integer("recurrence_end_after"), // End after X occurrences
  retainComments: boolean("retain_comments").default(false),
  retainSubtasks: boolean("retain_subtasks").default(false),
  createNextAfterClosing: boolean("create_next_after_closing").default(false),
  reminders: text("reminders").array().default([]), // Task reminders
  tags: text("tags").array().default([]), // Task tags
  requiresCompletionComment: boolean("requires_completion_comment").default(
    false
  ), // Mandatory comment on task completion
  order: integer("order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  status: text("status", { enum: ["active", "completed", "on_hold"] }).default(
    "active"
  ),
  startDate: timestamp("start_date").defaultNow(),
  endDate: timestamp("end_date"),
  createdBy: integer("created_by")
    .references(() => users.id)
    .notNull(),
  projectManagerId: integer("project_manager_id").references(() => users.id), // Project manager
  clientId: integer("client_id").references(() => clients.id), // Single client selection
  templateId: integer("template_id").references(() => templates.id),
  departments: text("departments").array().default([]),
  teamMembers: integer("team_members").array().default([]), // Array of user IDs
  contactIds: integer("contact_ids").array().default([]), // Multiple contacts from the client

  // Maintenance fields (admin-managed, visible to all)
  isOnMaintenance: boolean("is_on_maintenance").default(false),
  maintenanceStartDate: timestamp("maintenance_start_date"),
  maintenanceEndDate: timestamp("maintenance_end_date"),
  extendMaintenance: boolean("extend_maintenance").default(false),

  // Health monitoring fields
  healthURL: text("health_url"),
  isHostedOnAWS: boolean("is_hosted_on_aws").default(false),
  iamKey: text("iam_key"),
  iamSecret: text("iam_secret"),
  instanceId: text("instance_id"),

  // Status monitoring
  lastMonitoredTimestamp: timestamp("last_monitored_timestamp"),
  overallStatus: text("overall_status", {
    enum: ["up", "down", "warn"],
  }).default("up"),
  systemStatus: text("system_status", { enum: ["up", "down", "warn"] }).default(
    "up"
  ),
  cacheStatus: text("cache_status", { enum: ["up", "down", "warn"] }).default(
    "up"
  ),
  databaseStatus: text("database_status", {
    enum: ["up", "down", "warn"],
  }).default("up"),
  ramStatus: decimal("ram_status", { precision: 5, scale: 2 }).default("0"), // Percentage
  cpuStatus: decimal("cpu_status", { precision: 5, scale: 2 }).default("0"), // Percentage
  diskStatus: decimal("disk_status", { precision: 5, scale: 2 }).default("0"), // Percentage
  sslStatus: text("ssl_status", { enum: ["active", "expired"] }).default(
    "active"
  ),

  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id")
    .references(() => projects.id)
    .notNull(),
  taskListName: text("task_list_name"), // Name of the task list from template
  projectTaskListId: integer("project_task_list_id").references(
    () => projectTaskLists.id
  ), // Reference to project-specific task list
  title: text("title").notNull(),
  description: text("description"),
  assigneeId: integer("assignee_id").references(() => users.id),
  status: text("status", {
    enum: ["todo", "in_progress", "completed", "on_hold"],
  }).default("todo"),
  priority: text("priority", { enum: ["Low", "Medium", "High"] }),
  startDate: timestamp("start_date", { withTimezone: true }),
  dueDate: timestamp("due_date", { withTimezone: true }),
  scheduledDate: timestamp("scheduled_date", { withTimezone: true }), // Project start date + startAfter days
  actualStartDate: timestamp("actual_start_date", { withTimezone: true }), // When status changed from todo
  completedDate: timestamp("completed_date", { withTimezone: true }), // When status changed to completed
  startAfter: integer("start_after").default(0), // Days after project start
  duration: decimal("duration", { precision: 10, scale: 3 }).default("1"), // Duration in days
  subtasks: text("subtasks").array(),
  attachments: text("attachments").array(),
  // Recurrence fields
  isRecurring: boolean("is_recurring").default(false),
  recurrenceFrequency: text("recurrence_frequency", {
    enum: ["daily", "weekly", "monthly"],
  }),
  recurrenceCount: integer("recurrence_count"), // Total number of recurrences
  currentRecurrence: integer("current_recurrence").default(1), // Current iteration
  parentTaskId: integer("parent_task_id"), // Original task for recurring instances
  // Dependencies
  dependsOn: integer("depends_on").array(), // Array of task IDs this task depends on
  isBlocked: boolean("is_blocked").default(false), // Calculated field for UI
  // Template inheritance
  requiresCompletionComment: boolean("requires_completion_comment").default(
    false
  ), // Inherited from template
  // Template settings for recurrence
  recurrenceEndAfter: integer("recurrence_end_after"), // End after X occurrences (from template)
  createNextAfterClosing: boolean("create_next_after_closing").default(false), // Create next instance after completion
  retainComments: boolean("retain_comments").default(false), // Retain comments in next instance
  retainSubtasks: boolean("retain_subtasks").default(false), // Retain subtasks in next instance
  // Store business settings at task creation time for independent calculations
  businessSettings: json("business_settings"), // Store working hours and calendar settings when task is created
  // Due date extension tracking
  dueDateExtended: boolean("due_date_extended").default(false), // Track if due date has been extended
  originalDueDate: timestamp("original_due_date", { withTimezone: true }), // Store original due date before extension
  dueDateExtensionReason: text("due_date_extension_reason"), // Mandatory comment when extending due date
  dueDateExtensionComment: text("due_date_extension_comment"), // Full comment provided for extension
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Project-specific task lists (independent from template task lists)
export const projectTaskLists = pgTable("project_task_lists", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id")
    .references(() => projects.id)
    .notNull(),
  name: text("name").notNull(),
  description: text("description"),
  order: integer("order").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).unique(),
  phone: varchar("phone", { length: 50 }),
  company: varchar("company", { length: 255 }),
  address: text("address"),
  website: varchar("website", { length: 255 }),
  gst: varchar("gst", { length: 50 }),
  notes: text("notes"),
  status: varchar("status", { length: 20 }).default("Active"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const contacts = pgTable("contacts", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").references(() => clients.id),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  position: varchar("position", { length: 255 }),
  department: varchar("department", { length: 255 }),
  isPrimary: boolean("is_primary").default(false),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Task comments table for comment carry-over functionality
export const taskComments = pgTable("task_comments", {
  id: serial("id").primaryKey(),
  taskId: integer("task_id")
    .references(() => tasks.id)
    .notNull(),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull(),
  content: text("content").notNull(),
  isCarriedOver: boolean("is_carried_over").default(false), // Indicates if comment was carried from previous task
  carriedFromTaskId: integer("carried_from_task_id").references(() => tasks.id), // Original task this comment came from
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Holidays table for business calendar
export const holidays = pgTable("holidays", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  date: text("date").notNull(), // Store as YYYY-MM-DD format
  type: text("type", { enum: ["mandatory", "optional"] }).notNull(),
  year: integer("year").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertDepartmentSchema = createInsertSchema(departments).omit({
  id: true,
  createdAt: true,
});

export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
});

export const insertTemplateSchema = createInsertSchema(templates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTaskListSchema = createInsertSchema(taskLists).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTemplateTaskSchema = createInsertSchema(templateTasks).omit({
  id: true,
  createdAt: true,
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertClientSchema = createInsertSchema(clients).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertContactSchema = createInsertSchema(contacts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTaskCommentSchema = createInsertSchema(taskComments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertHolidaySchema = createInsertSchema(holidays).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Department = typeof departments.$inferSelect;
export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;
export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Template = typeof templates.$inferSelect;
export type InsertTemplate = z.infer<typeof insertTemplateSchema>;
export type TaskList = typeof taskLists.$inferSelect;
export type InsertTaskList = z.infer<typeof insertTaskListSchema>;
export type TemplateTask = typeof templateTasks.$inferSelect;
export type InsertTemplateTask = z.infer<typeof insertTemplateTaskSchema>;
export type Project = typeof projects.$inferSelect;
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
export type Client = typeof clients.$inferSelect;
export type InsertClient = z.infer<typeof insertClientSchema>;
export type Contact = typeof contacts.$inferSelect;
export type InsertContact = z.infer<typeof insertContactSchema>;
export type TaskComment = typeof taskComments.$inferSelect;
export type InsertTaskComment = z.infer<typeof insertTaskCommentSchema>;
export type Holiday = typeof holidays.$inferSelect;
export type InsertHoliday = z.infer<typeof insertHolidaySchema>;

// Business Calendar Settings Schema
export const businessCalendarSettings = pgTable("business_calendar_settings", {
  id: serial("id").primaryKey(),
  workingHoursStart: varchar("working_hours_start", { length: 5 })
    .notNull()
    .default("10:00"),
  workingHoursEnd: varchar("working_hours_end", { length: 5 })
    .notNull()
    .default("19:00"),
  workingDays: text("working_days")
    .array()
    .notNull()
    .default(["1", "2", "3", "4", "5", "6"]), // JSON array of day numbers
  offSaturdays: varchar("off_saturdays", { length: 10 })
    .notNull()
    .default("2nd-4th"), // 'none', '2nd-4th', 'all'
  holidays: text("holidays").array().default([]), // JSON array of holiday dates
  timezone: varchar("timezone", { length: 50 }).default("Asia/Kolkata"), // User's timezone
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertBusinessCalendarSettingsSchema = createInsertSchema(
  businessCalendarSettings
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertBusinessCalendarSettings = z.infer<
  typeof insertBusinessCalendarSettingsSchema
>;

// User Statistics Schema
export const userStats = pgTable("user_stats", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull(),
  // Lifetime stats
  totalTasksCompleted: integer("total_tasks_completed").default(0),
  totalTasksOverdue: integer("total_tasks_overdue").default(0),
  totalRewardPoints: integer("total_reward_points").default(0),
  // Current month stats
  monthlyTasksCompleted: integer("monthly_tasks_completed").default(0),
  monthlyTasksOverdue: integer("monthly_tasks_overdue").default(0),
  monthlyRewardPoints: integer("monthly_reward_points").default(0),
  currentMonth: integer("current_month").default(0), // Track which month these stats are for
  currentYear: integer("current_year").default(0),
  // Current week stats
  weeklyTasksCompleted: integer("weekly_tasks_completed").default(0),
  weeklyTasksOverdue: integer("weekly_tasks_overdue").default(0),
  weeklyRewardPoints: integer("weekly_reward_points").default(0),
  currentWeek: integer("current_week").default(0), // Track which week these stats are for
  // Streaks
  currentCompletionStreak: integer("current_completion_streak").default(0),
  longestCompletionStreak: integer("longest_completion_streak").default(0),
  lastActivityDate: date("last_activity_date"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertUserStatsSchema = createInsertSchema(userStats).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type UserStats = typeof userStats.$inferSelect;
export type InsertUserStats = z.infer<typeof insertUserStatsSchema>;

// Timer sessions table for persistent time tracking
export const timerSessions = pgTable("timer_sessions", {
  id: serial("id").primaryKey(),
  taskId: integer("task_id")
    .references(() => tasks.id)
    .notNull(),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  pausedAt: timestamp("paused_at", { withTimezone: true }),
  resumedAt: timestamp("resumed_at", { withTimezone: true }),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  totalTimeSeconds: integer("total_time_seconds").default(0), // Accumulated time in seconds
  isPaused: boolean("is_paused").default(false),
  isActive: boolean("is_active").default(true), // False when session is completed/stopped
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertTimerSessionSchema = createInsertSchema(timerSessions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type TimerSession = typeof timerSessions.$inferSelect;
export type InsertTimerSession = z.infer<typeof insertTimerSessionSchema>;

export const insertProjectTaskListSchema = createInsertSchema(
  projectTaskLists
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertProjectTaskList = z.infer<typeof insertProjectTaskListSchema>;
export type ProjectTaskList = typeof projectTaskLists.$inferSelect;
export type BusinessCalendarSettings =
  typeof businessCalendarSettings.$inferSelect;

// Email settings for SMTP configuration
export const emailSettings = pgTable("email_settings", {
  id: serial("id").primaryKey(),
  smtpHost: text("smtp_host").notNull(),
  smtpPort: integer("smtp_port").notNull().default(587),
  smtpSecure: boolean("smtp_secure").default(false), // true for 465, false for 587
  smtpUser: text("smtp_user").notNull(),
  smtpPassword: text("smtp_password").notNull(), // Will be encrypted
  fromEmail: text("from_email").notNull(),
  fromName: text("from_name").notNull().default("Task Management System"),
  isActive: boolean("is_active").default(true),
  dailySummaryEnabled: boolean("daily_summary_enabled").default(true),
  summaryTime: text("summary_time").default("09:00"), // Time to send daily summary (HH:MM format)
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertEmailSettingsSchema = createInsertSchema(emailSettings).omit(
  {
    id: true,
    createdAt: true,
    updatedAt: true,
  }
);

export type EmailSettings = typeof emailSettings.$inferSelect;
export type InsertEmailSettings = z.infer<typeof insertEmailSettingsSchema>;

// Email logs for tracking sent emails
export const emailLogs = pgTable("email_logs", {
  id: serial("id").primaryKey(),
  recipient: text("recipient").notNull(),
  subject: text("subject").notNull(),
  emailType: text("email_type", {
    enum: ["daily_summary", "task_notification", "manual"],
  }).notNull(),
  status: text("status", { enum: ["sent", "failed", "pending"] }).default(
    "pending"
  ),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  errorMessage: text("error_message"),
  projectId: integer("project_id").references(() => projects.id), // For project-specific emails
  userId: integer("user_id").references(() => users.id), // Recipient user
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertEmailLogSchema = createInsertSchema(emailLogs).omit({
  id: true,
  createdAt: true,
});

export type EmailLog = typeof emailLogs.$inferSelect;
export type InsertEmailLog = z.infer<typeof insertEmailLogSchema>;

// Email subscriptions for users (what emails they want to receive)
export const emailSubscriptions = pgTable("email_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .references(() => users.id)
    .notNull(),
  dailySummary: boolean("daily_summary").default(true),
  taskNotifications: boolean("task_notifications").default(true),
  projectUpdates: boolean("project_updates").default(true),
  overdueAlerts: boolean("overdue_alerts").default(true),
  weeklyReports: boolean("weekly_reports").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertEmailSubscriptionSchema = createInsertSchema(
  emailSubscriptions
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type EmailSubscription = typeof emailSubscriptions.$inferSelect;
export type InsertEmailSubscription = z.infer<
  typeof insertEmailSubscriptionSchema
>;
