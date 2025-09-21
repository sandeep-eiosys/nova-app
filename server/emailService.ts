import nodemailer from 'nodemailer';
import cron from 'node-cron';
import { storage } from './storage';
import type { EmailSettings, Task, User, Project, EmailLog } from '@shared/schema';

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private settings: EmailSettings | null = null;

  async initialize(): Promise<void> {
    this.settings = (await storage.getEmailSettings()) ?? null;
    if (this.settings && this.settings.isActive) {
      await this.createTransporter();
      if (this.settings.dailySummaryEnabled) {
        this.scheduleDailySummary();
      }
    }
  }

  private async createTransporter(): Promise<void> {
    if (!this.settings) return;

    this.transporter = nodemailer.createTransport({
      host: this.settings.smtpHost,
      port: this.settings.smtpPort,
      secure: !!this.settings.smtpSecure, // true for 465, false for other ports
      auth: {
        user: this.settings.smtpUser,
        pass: this.settings.smtpPassword,
      },
    });

    // Verify connection
    try {
      await this.transporter.verify();
      
    } catch (error) {
      console.error('SMTP server connection failed:', error);
      this.transporter = null;
    }
  }

  private scheduleDailySummary(): void {
    if (!this.settings || !this.settings.dailySummaryEnabled) return;

    const summaryTime = this.settings.summaryTime || '09:00';
    const [hour, minute] = summaryTime.split(':').map(Number);
    
    // Schedule daily summary at specified time
    cron.schedule(`${minute} ${hour} * * *`, async () => {
      
      await this.sendDailySummariesToAllUsers();
    }, {
      timezone: 'Asia/Kolkata' // IST timezone
    });

    
  }

  async sendDailySummariesToAllUsers(): Promise<void> {
    try {
      // Get all users with email subscriptions enabled
      const subscriptions = await storage.getAllEmailSubscriptions();
      const users = await storage.getAllUsers();

      for (const subscription of subscriptions) {
        if (!subscription.dailySummary) continue;

        const user = users.find(u => u.id === subscription.userId);
        if (!user || !user.isActive) continue;

        // Determine projects to include based on user role
        let projectIds: number[] | undefined;
        
        if (user.role === 'admin') {
          // Admin gets summary for all projects
          projectIds = undefined;
        } else if (user.role === 'manager') {
          // Manager gets summary for projects they manage
          const projects = await storage.getAllProjects();
          const managedProjects = projects.filter(p => 
            (p.teamMembers || []).includes(user.id) || p.projectManagerId === user.id
          );
          projectIds = managedProjects.map(p => p.id);
        } else {
          // Member gets summary for projects they're assigned to
          const projects = await storage.getAllProjects();
          const memberProjects = projects.filter(p => (p.teamMembers || []).includes(user.id));
          projectIds = memberProjects.map(p => p.id);
        }

        await this.sendDailySummary(user, projectIds);
      }
    } catch (error) {
      console.error('Failed to send daily summaries:', error);
    }
  }

  async sendDailySummary(user: User, projectIds?: number[]): Promise<boolean> {
    if (!this.transporter || !this.settings) {
      console.error('Email service not properly initialized');
      return false;
    }

    try {
      // Get daily summary data
      const summaryData = await storage.getDailySummaryData(user.id, projectIds);
      
      // Create email log entry
      const emailLog = await storage.createEmailLog({
        recipient: user.email,
        subject: `Daily Task Summary - ${new Date().toLocaleDateString()}`,
        emailType: 'daily_summary',
        status: 'pending',
        userId: user.id,
      });

      // Generate email content
      const emailContent = this.generateDailySummaryTemplate(user, summaryData);

      // Send email
      const mailOptions = {
        from: `"${this.settings.fromName}" <${this.settings.fromEmail}>`,
        to: user.email,
        subject: emailContent.subject,
        html: emailContent.html,
        text: emailContent.text,
      };

      await this.transporter.sendMail(mailOptions);
      
      // Update email log as sent
      await storage.updateEmailLogStatus(emailLog.id, 'sent');
      
      
      return true;
    } catch (error) {
      console.error(`Failed to send daily summary to ${user.email}:`, error);
      
      // Update email log as failed
      try {
        const emailLog = await storage.createEmailLog({
          recipient: user.email,
          subject: `Daily Task Summary - ${new Date().toLocaleDateString()}`,
          emailType: 'daily_summary',
          status: 'failed',
          userId: user.id,
        });
        await storage.updateEmailLogStatus(emailLog.id, 'failed', error instanceof Error ? error.message : 'Unknown error');
      } catch (logError) {
        console.error('Failed to log email error:', logError);
      }
      
      return false;
    }
  }

  private generateDailySummaryTemplate(user: User, data: {
    overdue: Task[];
    today: Task[];
    inProgress: Task[];
    completed: Task[];
  }): { subject: string; html: string; text: string } {
    const today = new Date().toLocaleDateString('en-IN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const subject = `Daily Task Summary - ${today}`;

    // Generate HTML content
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${subject}</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
          .section { margin-bottom: 20px; }
          .section-title { color: #495057; font-size: 18px; font-weight: bold; margin-bottom: 10px; padding-bottom: 5px; border-bottom: 2px solid #e9ecef; }
          .task-list { list-style: none; padding: 0; }
          .task-item { background: #f8f9fa; margin: 8px 0; padding: 12px; border-radius: 4px; border-left: 4px solid #dee2e6; }
          .overdue { border-left-color: #dc3545; }
          .today { border-left-color: #fd7e14; }
          .in-progress { border-left-color: #0d6efd; }
          .completed { border-left-color: #198754; }
          .task-title { font-weight: bold; margin-bottom: 4px; }
          .task-meta { font-size: 12px; color: #6c757d; }
          .summary-stats { display: flex; justify-content: space-around; background: #e9ecef; padding: 15px; border-radius: 8px; margin: 20px 0; }
          .stat { text-align: center; }
          .stat-number { font-size: 24px; font-weight: bold; color: #495057; }
          .stat-label { font-size: 12px; color: #6c757d; text-transform: uppercase; }
          .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6; font-size: 12px; color: #6c757d; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Daily Task Summary</h1>
          <p>Hello ${user.name},</p>
          <p>Here's your task summary for ${today}:</p>
        </div>

        <div class="summary-stats">
          <div class="stat">
            <div class="stat-number">${data.overdue.length}</div>
            <div class="stat-label">Overdue</div>
          </div>
          <div class="stat">
            <div class="stat-number">${data.today.length}</div>
            <div class="stat-label">Due Today</div>
          </div>
          <div class="stat">
            <div class="stat-number">${data.inProgress.length}</div>
            <div class="stat-label">In Progress</div>
          </div>
          <div class="stat">
            <div class="stat-number">${data.completed.length}</div>
            <div class="stat-label">Completed</div>
          </div>
        </div>

        ${data.overdue.length > 0 ? `
        <div class="section">
          <div class="section-title">🚨 Overdue Tasks (${data.overdue.length})</div>
          <ul class="task-list">
            ${data.overdue.map(task => `
              <li class="task-item overdue">
                <div class="task-title">${task.title}</div>
                <div class="task-meta">
                  Due: ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}
                  ${task.priority ? `• Priority: ${task.priority}` : ''}
                </div>
              </li>
            `).join('')}
          </ul>
        </div>
        ` : ''}

        ${data.today.length > 0 ? `
        <div class="section">
          <div class="section-title">📅 Due Today (${data.today.length})</div>
          <ul class="task-list">
            ${data.today.map(task => `
              <li class="task-item today">
                <div class="task-title">${task.title}</div>
                <div class="task-meta">
                  ${task.priority ? `Priority: ${task.priority}` : ''}
                  ${task.status ? `• Status: ${task.status.replace('_', ' ')}` : ''}
                </div>
              </li>
            `).join('')}
          </ul>
        </div>
        ` : ''}

        ${data.inProgress.length > 0 ? `
        <div class="section">
          <div class="section-title">⚡ In Progress (${data.inProgress.length})</div>
          <ul class="task-list">
            ${data.inProgress.map(task => `
              <li class="task-item in-progress">
                <div class="task-title">${task.title}</div>
                <div class="task-meta">
                  ${task.dueDate ? `Due: ${new Date(task.dueDate).toLocaleDateString()}` : 'No due date'}
                  ${task.priority ? `• Priority: ${task.priority}` : ''}
                </div>
              </li>
            `).join('')}
          </ul>
        </div>
        ` : ''}

        ${data.completed.length > 0 ? `
        <div class="section">
          <div class="section-title">✅ Completed Today (${data.completed.length})</div>
          <ul class="task-list">
            ${data.completed.map(task => `
              <li class="task-item completed">
                <div class="task-title">${task.title}</div>
                <div class="task-meta">
                  Completed: ${task.completedDate ? new Date(task.completedDate).toLocaleTimeString() : 'Today'}
                  ${task.priority ? `• Priority: ${task.priority}` : ''}
                </div>
              </li>
            `).join('')}
          </ul>
        </div>
        ` : ''}

        <div class="footer">
          <p>This is an automated email from the Task Management System.</p>
          <p>You can manage your email preferences in your account settings.</p>
        </div>
      </body>
      </html>
    `;

    // Generate plain text version
    const text = `
Daily Task Summary - ${today}

Hello ${user.name},

Here's your task summary for ${today}:

SUMMARY:
- Overdue: ${data.overdue.length} tasks
- Due Today: ${data.today.length} tasks  
- In Progress: ${data.inProgress.length} tasks
- Completed Today: ${data.completed.length} tasks

${data.overdue.length > 0 ? `
OVERDUE TASKS (${data.overdue.length}):
${data.overdue.map(task => `• ${task.title} (Due: ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'})`).join('\n')}
` : ''}

${data.today.length > 0 ? `
DUE TODAY (${data.today.length}):
${data.today.map(task => `• ${task.title} (Priority: ${task.priority || 'Not set'})`).join('\n')}
` : ''}

${data.inProgress.length > 0 ? `
IN PROGRESS (${data.inProgress.length}):
${data.inProgress.map(task => `• ${task.title} (Due: ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'})`).join('\n')}
` : ''}

${data.completed.length > 0 ? `
COMPLETED TODAY (${data.completed.length}):
${data.completed.map(task => `• ${task.title}`).join('\n')}
` : ''}

---
This is an automated email from the Task Management System.
You can manage your email preferences in your account settings.
    `.trim();

    return { subject, html, text };
  }

  async updateSettings(newSettings: EmailSettings): Promise<void> {
    this.settings = newSettings;
    if (this.settings.isActive) {
      await this.createTransporter();
      if (this.settings.dailySummaryEnabled) {
        this.scheduleDailySummary();
      }
    } else {
      this.transporter = null;
    }
  }

  async testConnection(): Promise<boolean> {
    if (!this.transporter) return false;
    
    try {
      await this.transporter.verify();
      return true;
    } catch (error) {
      console.error('SMTP test failed:', error);
      return false;
    }
  }
}

export const emailService = new EmailService();