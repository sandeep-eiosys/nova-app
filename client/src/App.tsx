import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import ProtectedRoute from "@/components/layout/protected-route";
import Header from "@/components/layout/header";
import Sidebar from "@/components/layout/sidebar";
import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Users from "@/pages/users";
import Profile from "@/pages/profile";
import Departments from "@/pages/departments";
import Templates from "@/pages/templates";
import TemplateTasks from "@/pages/template-tasks";
import TaskForm from "@/pages/task-form";
import Clients from "@/pages/clients";
import Settings from "@/pages/settings";
import BusinessCalendarSettings from "@/pages/settings/business-calendar";
import Projects from "@/pages/projects";
import ProjectTasks from "@/pages/project-tasks";
import AllTasks from "@/pages/all-tasks";
import TaskDetail from "@/pages/task-detail";
import ProjectTaskForm from "@/pages/project-task-form";
import Reports from "@/pages/reports";
import EisenhowerMatrix from "@/pages/eisenhower-matrix";

import UserProfileDialog from "@/components/users/user-profile-dialog";
import { useState, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";

function AppLayout({ children }: { children: React.ReactNode }) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Auto-collapse sidebar on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setSidebarCollapsed(true);
      }
    };
    
    handleResize(); // Check on mount
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="min-h-screen bg-background transition-all-smooth">
      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      
      <Sidebar 
        isCollapsed={sidebarCollapsed} 
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        isMobileOpen={mobileMenuOpen}
        onMobileToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
      />
      <Header 
        onProfileClick={() => setIsProfileOpen(true)} 
        sidebarCollapsed={sidebarCollapsed}
        onMobileMenuToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
      />
      <main className={cn(
        "main-content transition-all-smooth animate-fade-in",
        // Desktop margins
        "md:ml-64 md:p-6",
        // Mobile padding and no margin
        "p-4 pt-20", // pt-20 to account for mobile header height
        // Collapsed sidebar on desktop
        sidebarCollapsed && "md:ml-16"
      )}>
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
      <UserProfileDialog
        open={isProfileOpen}
        onOpenChange={setIsProfileOpen}
      />
    </div>
  );
}

function LoginRoute() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && user) {
      setLocation('/dashboard');
    }
  }, [user, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (user) {
    return null; // Will redirect via useEffect
  }

  return <Login />;
}

function RootRoute() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  const shouldRedirect = useMemo(() => !isLoading, [isLoading]);

  useEffect(() => {
    if (shouldRedirect) {
      const targetPath = user ? '/dashboard' : '/login';
      setLocation(targetPath);
    }
  }, [shouldRedirect, user, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return null;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginRoute} />
      <Route path="/" component={RootRoute} />
      <Route path="/dashboard" component={() => <ProtectedRoute><AppLayout><Dashboard /></AppLayout></ProtectedRoute>} />
      <Route path="/users">
        <ProtectedRoute requiredRole="manager">
          <AppLayout>
            <Users />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/profile">
        <ProtectedRoute>
          <AppLayout>
            <Profile />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/departments">
        <ProtectedRoute requiredRole="admin">
          <AppLayout>
            <Departments />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/templates">
        <ProtectedRoute requiredRole="manager">
          <AppLayout>
            <Templates />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/templates/:id/tasks">
        <ProtectedRoute requiredRole="manager">
          <AppLayout>
            <TemplateTasks />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/templates/:templateId/tasks/new">
        <ProtectedRoute requiredRole="manager">
          <AppLayout>
            <TaskForm />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/templates/:templateId/tasks/:taskId/edit">
        <ProtectedRoute requiredRole="manager">
          <AppLayout>
            <TaskForm />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/projects">
        <ProtectedRoute>
          <AppLayout>
            <Projects />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/projects/:projectId/tasks">
        {(params) => (
          <ProtectedRoute>
            <AppLayout>
              <ProjectTasks projectId={params.projectId} />
            </AppLayout>
          </ProtectedRoute>
        )}
      </Route>
      <Route path="/projects/:projectId/tasks/new">
        <ProtectedRoute>
          <AppLayout>
            <ProjectTaskForm />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/projects/:projectId/tasks/:taskId/edit">
        <ProtectedRoute>
          <AppLayout>
            <ProjectTaskForm />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/tasks/:taskId">
        {(params) => (
          <ProtectedRoute>
            <AppLayout>
              <TaskDetail taskId={params.taskId} />
            </AppLayout>
          </ProtectedRoute>
        )}
      </Route>
      <Route path="/tasks">
        <ProtectedRoute>
          <AppLayout>
            <AllTasks />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/clients">
        <ProtectedRoute>
          <AppLayout>
            <Clients />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/settings/business-calendar">
        <ProtectedRoute requiredRole="admin">
          <AppLayout>
            <BusinessCalendarSettings />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/settings">
        <ProtectedRoute requiredRole="admin">
          <AppLayout>
            <Settings />
          </AppLayout>
        </ProtectedRoute>
      </Route>

      <Route path="/tasks">
        <ProtectedRoute>
          <AppLayout>
            <div className="text-center py-12">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Tasks</h2>
              <p className="text-gray-600">Task management coming soon...</p>
            </div>
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/reports">
        <ProtectedRoute>
          <AppLayout>
            <Reports />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/eisenhower-matrix">
        <ProtectedRoute>
          <AppLayout>
            <EisenhowerMatrix />
          </AppLayout>
        </ProtectedRoute>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider storageKey="eiox-ui-theme">
        <TooltipProvider>
          <AuthProvider>
            <Toaster />
            <Router />
          </AuthProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}