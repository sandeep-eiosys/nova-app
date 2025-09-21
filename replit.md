# replit.md

## Overview
This is a full-stack employee management application designed as a project task manager for Eiosys. It provides user authentication, role-based access control, and comprehensive employee management functionalities, specifically tailored for @eiosys.com domain users. The application aims to streamline project and task management within an organizational context with configurable business calendar settings for flexible working hours management.

## User Preferences
Preferred communication style: Simple, everyday language.

## Recent Changes
- **Database Migration (2024)**: Successfully migrated from in-memory storage to PostgreSQL database using 'pg' library instead of '@neondatabase/serverless'. All data now persists to actual database.
- **Code Cleanup (2024)**: Removed all console.log statements from application while preserving console.error and console.warn for proper error handling.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **State Management**: React Query (@tanstack/react-query) for server state
- **UI Components**: Radix UI primitives with shadcn/ui component library
- **Styling**: Tailwind CSS with custom CSS variables for theming, exclusively light mode with unified color scheme and responsive design (mobile-first).
- **Build Tool**: Vite with React plugin
- **Accessibility**: ARIA labels and keyboard navigation support.
- **Form Handling**: react-hook-form with zod validation.
- **Rich Text Editor**: React Quill WYSIWYG editor for description fields.

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Authentication**: Google OAuth with JWT-like session tokens, restricted to @eiosys.com email addresses.
- **API Design**: RESTful endpoints under `/api` prefix.
- **Session Management**: Token-based authentication with in-memory session storage (development) or persistent storage (production).
- **Middleware**: Custom logging, error handling, authentication middleware, and permission-based authorization middleware.
- **Role-Based Access Control**: Comprehensive RBAC system with permission-based middleware (`requirePermission`), task assignment validation (`canAssignTaskTo`), and resource ownership checks. Permissions defined in `shared/rbac.ts` with role mappings for Admin, Manager, and Member roles.

### Data Storage
- **Database**: PostgreSQL with standard 'pg' library (replaced '@neondatabase/serverless').
- **ORM**: Drizzle ORM with node-postgres dialect.
- **Production Storage**: `DatabaseStorage` class implementing persistent PostgreSQL storage.
- **Schema**: Shared TypeScript schema definitions using Drizzle.

### Key Features & Implementations
- **Authentication System**: Real Google OAuth, domain restriction, token-based sessions, role-based access (Admin, Manager, Member).
- **Role-Based Access Control (RBAC)**: Comprehensive permission system with Admin (full access), Manager (assign/see all project tasks), Member (assign to self only, see all tasks, no create/delete templates/projects). Implements fine-grained permissions for users, projects, tasks, templates, departments, clients, and settings with middleware enforcement on backend and UI conditional rendering on frontend.
- **User Management**: CRUD operations for users (Admin only), role/department assignment, profile management, department assignment, self-edit prevention.
- **Template Management**: Admin/Manager can create, view, duplicate, delete templates. Templates support categorization, dedicated task management pages with detailed task properties (title, description, subtasks, attachments, owner, timeline, priority, recurrence, reminders, tags). Tasks include start/due dates with time, recurrence options, assignees, and priority color coding. Task organization using TaskLists with drag-and-drop.
- **Project Task Management**: Professional table view for tasks with ID, Title, Status, Priority, Assignee, Due Date columns, sorting, advanced filtering, and search. Real-time auto-save for task fields. Task assignment validation based on user roles (Members can only assign to themselves).
- **Dashboard**: Real-time statistics, project progress charts, recent activity feed, task alerts, quick actions.
- **Notification Center**: Real-time task, due date, completion notifications with badge counts.
- **Contact Management**: Dialog for adding, viewing, and deleting contacts.
- **Autocomplete/Select Components**: Reusable Combobox and Select components for categories, tags, etc.
- **Business Calendar Settings**: Fully configurable working hours (editable start/end times), working days, Saturday exceptions, and holidays management integrated into Settings tab. Auto-populates with 2025 holiday data from company PDF without import toast notifications. Tasks maintain independence by storing creation-time business settings. Fixed timezone conversion bugs - task creation time now displays correctly in IST without adding 5.30 hours, and due date calculation properly accounts for working hours (10:00-19:00), weekends, and holidays using business calendar logic.
- **Data Flow**: Client-server authentication flow, API request flow with token validation and role-based permissions, React Query for server state management.

## External Dependencies

### Frontend Dependencies
- **UI Framework**: React, Radix UI components
- **Data Fetching**: @tanstack/react-query
- **Form Handling**: react-hook-form, zod
- **Styling**: Tailwind CSS, class-variance-authority
- **Icons**: Lucide React
- **Utilities**: date-fns, clsx, tailwind-merge
- **Rich Text Editor**: React Quill

### Backend Dependencies
- **Server**: Express.js
- **Database**: Drizzle ORM, @neondatabase/serverless
- **Validation**: Zod
- **Development**: tsx

### Development Tools
- **Build**: Vite (frontend), esbuild (backend)
- **Type Checking**: TypeScript
- **Development**: Hot reload, Replit Cartographer, runtime error modal