import { useAuth } from "@/hooks/use-auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Leaderboard } from "@/components/Leaderboard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getQuoteForCurrentHour } from "@/lib/utils";
import { Lightbulb, LayoutDashboard } from "lucide-react";
import {
  FileText,
  Plus,
  Check,
  AlertTriangle,
  Users,
  Building,
  Calendar,
  ArrowRight,
  Target,
  BarChart3,
  Activity,
  Folder,
  UserCheck,
  AlertCircle,
  Star,
  Eye,
  Edit,
  Trash2,
  RefreshCcw,
} from "lucide-react";
import {
  formatDistanceToNow,
  isAfter,
  isBefore,
  addDays,
  format,
  subDays,
} from "date-fns";
import { useLocation } from "wouter";
import { useEffect, useState } from "react";

export default function Dashboard() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [selectedUserId, setSelectedUserId] = useState<number | "all">("all");
  const [selectedDepartment, setSelectedDepartment] = useState<string | "all">(
    "all",
  );

  // Force refresh all data when dashboard loads
  useEffect(() => {
    queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
    queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
    queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
    queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
    queryClient.invalidateQueries({ queryKey: ["/api/users"] });
  }, [queryClient]);

  // Reset user selection when department changes
  useEffect(() => {
    setSelectedUserId("all");
    // Debug log to verify filtered users
    console.log(
      "Filtered Users for department",
      selectedDepartment,
      filteredUsers,
    );
  }, [selectedDepartment]);

  // Fetch comprehensive data with real-time updates
  const { data: projects = [] } = useQuery({
    queryKey: ["/api/projects"],
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    refetchIntervalInBackground: true,
  });

  const { data: allTasks = [] } = useQuery({
    queryKey: ["/api/tasks"],
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    refetchIntervalInBackground: true,
  }) as { data: any[] };

  const { data: clients = [] } = useQuery({
    queryKey: ["/api/clients"],
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: true,
  });

  const { data: templates = [] } = useQuery({
    queryKey: ["/api/templates"],
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: true,
  });

  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: true,
  });

  const { data: departments = [] } = useQuery({
    queryKey: ["/api/departments"],
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
    refetchIntervalInBackground: true,
  });

  // Advanced Statistics Calculations
  const today = new Date();
  const weekAgo = subDays(today, 7);

  // Filter users by department name based on the departments array
  const filteredUsers =
    selectedDepartment === "all"
      ? (users as any[])
      : (users as any[]).filter((user: any) => {
          // Check if departments is an array and includes the selected department name
          return (
            Array.isArray(user.departments) &&
            user.departments.includes(selectedDepartment)
          );
        });

  // Filter tasks based on user and department selection (only for Admin/Manager)
  const canViewAllUsers = user?.role === "admin" || user?.role === "manager";
  let filteredTasks = allTasks;

  // Apply department filter first
  if (selectedDepartment !== "all") {
    const departmentUserIds = filteredUsers.map((u: any) => u.id);
    filteredTasks = filteredTasks.filter((task: any) => {
      const isAssigneeInDepartment = departmentUserIds.includes(
        task.assigneeId,
      );
      const taskProject = (projects as any[]).find(
        (p: any) => p.id === task.projectId,
      );
      const isProjectInDepartment =
        taskProject &&
        (taskProject.department === selectedDepartment ||
          (taskProject.departments &&
            (Array.isArray(taskProject.departments)
              ? taskProject.departments.includes(selectedDepartment)
              : taskProject.departments === selectedDepartment)));
      return isAssigneeInDepartment || isProjectInDepartment;
    });
  }

  // Apply user filter
  if (canViewAllUsers && selectedUserId !== "all") {
    filteredTasks = filteredTasks.filter(
      (task: any) => task.assigneeId === selectedUserId,
    );
  }

  // Task analytics
  const myTasks = allTasks.filter((task: any) => task.assigneeId === user?.id);
  const activeTasks = filteredTasks.filter(
    (task: any) => task.status !== "completed",
  );
  const completedTasks = filteredTasks.filter(
    (task: any) => task.status === "completed",
  );
  const totalTasks = filteredTasks.length;

  // Priority distribution
  const highPriorityTasks = activeTasks.filter(
    (task: any) => task.priority === "High",
  ).length;
  const mediumPriorityTasks = activeTasks.filter(
    (task: any) => task.priority === "Medium",
  ).length;
  const lowPriorityTasks = activeTasks.filter(
    (task: any) => task.priority === "Low",
  ).length;

  // Status distribution
  const todoTasks = filteredTasks.filter(
    (task: any) => task.status === "todo",
  ).length;
  const inProgressTasks = filteredTasks.filter(
    (task: any) => task.status === "in_progress",
  ).length;
  const onHoldTasks = filteredTasks.filter(
    (task: any) => task.status === "on_hold",
  ).length;

  // Time-based analytics
  const dueToday = filteredTasks.filter((task: any) => {
    if (!task.dueDate) return false;
    const dueDate = new Date(task.dueDate);
    return format(dueDate, "yyyy-MM-dd") === format(today, "yyyy-MM-dd");
  });

  const overdueTasks = filteredTasks.filter((task: any) => {
    if (!task.dueDate) return false;
    return isBefore(new Date(task.dueDate), today);
  });

  const recentTasks = filteredTasks.filter((task: any) => {
    if (!task.createdAt) return false;
    return isAfter(new Date(task.createdAt), weekAgo);
  });

  // Project analytics
  let filteredProjects = projects as any[];
  if (selectedDepartment !== "all") {
    filteredProjects = filteredProjects.filter((project: any) => {
      return (
        project.department === selectedDepartment ||
        (project.departments &&
          (Array.isArray(project.departments)
            ? project.departments.includes(selectedDepartment)
            : project.departments === selectedDepartment))
      );
    });
  }
  if (canViewAllUsers && selectedUserId !== "all") {
    filteredProjects = filteredProjects.filter((project: any) => {
      return (filteredTasks as any[]).some(
        (task: any) => task.projectId === project.id,
      );
    });
  }

  const activeProjects = filteredProjects.filter(
    (p: any) => p.status === "active",
  );

  const projectStats = filteredProjects
    .map((project: any) => {
      const projectTasks = (filteredTasks as any[]).filter(
        (task: any) => task.projectId === project.id,
      );
      const completedProjectTasks = projectTasks.filter(
        (task: any) => task.status === "completed",
      );
      const completion =
        projectTasks.length > 0
          ? (completedProjectTasks.length / projectTasks.length) * 100
          : 0;
      return {
        ...project,
        totalTasks: projectTasks.length,
        completedTasks: completedProjectTasks.length,
        completion: Math.round(completion),
      };
    })
    .filter((project: any) => project.totalTasks > 0)
    .sort((a: any, b: any) => b.totalTasks - a.totalTasks);

  // Team analytics
  const teamStats = (
    canViewAllUsers && selectedUserId !== "all"
      ? filteredUsers.filter((u: any) => u.id === selectedUserId)
      : filteredUsers
  )
    .map((u: any) => {
      const userTasks = (allTasks as any[]).filter(
        (task: any) => task.assigneeId === u.id,
      );
      const userCompleted = userTasks.filter(
        (task: any) => task.status === "completed",
      );
      return {
        ...u,
        totalTasks: userTasks.length,
        completedTasks: userCompleted.length,
        activeTasksCount: userTasks.filter(
          (task: any) => task.status !== "completed",
        ).length,
        completionRate:
          userTasks.length > 0
            ? Math.round((userCompleted.length / userTasks.length) * 100)
            : 0,
      };
    })
    .sort((a: any, b: any) => b.totalTasks - a.totalTasks);

  // Main statistics cards
  const selectedUser =
    canViewAllUsers && selectedUserId !== "all"
      ? filteredUsers.find((u: any) => u.id === selectedUserId)
      : null;

  const selectedDepartmentName =
    selectedDepartment !== "all"
      ? (departments as any[]).find((d: any) => d.name === selectedDepartment)
          ?.name || selectedDepartment
      : null;

  const getContextualTitle = (baseTitle: string) => {
    if (selectedUser && selectedDepartmentName) {
      return `${selectedUser.name}'s ${baseTitle} (${selectedDepartmentName})`;
    } else if (selectedUser) {
      return `${selectedUser.name}'s ${baseTitle}`;
    } else if (selectedDepartmentName) {
      return `${baseTitle} (${selectedDepartmentName})`;
    }
    return baseTitle;
  };

  const buildNavigationParams = (
    additionalParams: Record<string, string> = {},
  ) => {
    const params = new URLSearchParams();
    if (selectedUserId !== "all")
      params.set("assignee", selectedUserId.toString());
    if (selectedDepartment !== "all")
      params.set("department", selectedDepartment);
    Object.entries(additionalParams).forEach(([key, value]) => {
      params.set(key, value);
    });
    return params.toString() ? "?" + params.toString() : "";
  };

  const mainStats = [
    {
      key: "tasks",
      title: getContextualTitle("Tasks"),
      value: totalTasks.toString(),
      icon: FileText,
      color: "bg-blue-50 text-blue-600 border-blue-200",
      change: `+${recentTasks.length} this week`,
      changeColor: "text-green-600",
      onClick: () => setLocation(`/tasks${buildNavigationParams()}`),
    },
    {
      key: "projects",
      title: getContextualTitle("Active Projects"),
      value: activeProjects.length.toString(),
      icon: Target,
      color: "bg-purple-50 text-purple-600 border-purple-200",
      change: `${filteredProjects.length} total`,
      changeColor: "text-gray-500",
      onClick: () => setLocation(`/projects${buildNavigationParams()}`),
    },
    {
      key: "team",
      title: selectedUser
        ? "Completion Rate"
        : getContextualTitle("Team Members"),
      value: selectedUser
        ? `${teamStats[0]?.completionRate || 0}%`
        : filteredUsers.length.toString(),
      icon: selectedUser ? UserCheck : Users,
      color: "bg-green-50 text-green-600 border-green-200",
      change: selectedUser
        ? `${teamStats[0]?.completedTasks || 0} completed`
        : selectedDepartmentName
          ? selectedDepartmentName
          : "All departments",
      changeColor: "text-gray-500",
      onClick: () => setLocation("/users"),
    },
    {
      key: "clients",
      title: selectedUser ? "Active Tasks" : "Clients",
      value: selectedUser
        ? activeTasks.length.toString()
        : (clients as any[]).length.toString(),
      icon: selectedUser ? Activity : Building,
      color: "bg-orange-50 text-orange-600 border-orange-200",
      change: selectedUser
        ? `${overdueTasks.length} overdue`
        : "Active accounts",
      changeColor:
        selectedUser && overdueTasks.length > 0
          ? "text-red-600"
          : "text-gray-500",
      onClick: () => setLocation(selectedUser ? "/tasks" : "/clients"),
    },
  ];

  // Recent activity
  const recentActivity = [
    ...completedTasks.slice(-5).map((task: any) => {
      const assignedUser = (users as any[]).find(
        (u: any) => u.id === task.assigneeId,
      );
      const completedBy = assignedUser ? assignedUser.name : "Unknown User";
      return {
        id: `completed-${task.id}`,
        type: "completion",
        title: task.title,
        description: `Completed by ${completedBy}`,
        time: task.updatedAt
          ? formatDistanceToNow(new Date(task.updatedAt), { addSuffix: true })
          : "Recently",
        icon: Check,
        color: "bg-green-100 text-green-700",
        projectName:
          (projects as any[]).find((p: any) => p.id === task.projectId)?.name ||
          "Unknown Project",
      };
    }),
    ...recentTasks.slice(-3).map((task: any) => ({
      id: `created-${task.id}`,
      type: "creation",
      title: task.title,
      description: "New task created",
      time: task.createdAt
        ? formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })
        : "Recently",
      icon: Plus,
      color: "bg-blue-100 text-blue-700",
      projectName:
        (projects as any[]).find((p: any) => p.id === task.projectId)?.name ||
        "Unknown Project",
    })),
  ].slice(0, 8);

  const quote = getQuoteForCurrentHour();

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-indigo-600" />
            Dashboard Overview
          </h1>
          <div className="mt-1 flex items-start gap-2 p-1 bg-yellow-50 border border-yellow-200 rounded-xl shadow-sm">
            <Lightbulb className="w-6 h-6 text-yellow-600 mt-1" />
            <p className="text-gray-700 italic">{quote}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={selectedDepartment}
            onValueChange={(value) => setSelectedDepartment(value)}
          >
            <SelectTrigger className="w-48">
              <SelectValue placeholder="All Departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {(departments as any[]).map((dept: any) => (
                <SelectItem key={dept.name} value={dept.name}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {canViewAllUsers && (
            <Select
              value={selectedUserId.toString()}
              onValueChange={(value) =>
                setSelectedUserId(value === "all" ? "all" : parseInt(value))
              }
            >
              <SelectTrigger className="w-48">
                <SelectValue
                  placeholder={
                    selectedDepartment !== "all"
                      ? `Users in ${selectedDepartmentName || selectedDepartment}`
                      : "All Users"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  {selectedDepartment !== "all"
                    ? `All Users in ${selectedDepartmentName || selectedDepartment}`
                    : "All Users"}
                </SelectItem>
                {filteredUsers.map((u: any) => (
                  <SelectItem key={u.id} value={u.id.toString()}>
                    {u.name} ({u.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => queryClient.invalidateQueries()}
            className="bg-white hover:bg-gray-50"
          >
            <RefreshCcw className="h-4 w-4 mr-2" />
            Refresh Data
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {mainStats.map((stat, index) => (
          <Card
            key={stat.key}
            className="hover:shadow-lg transition-all duration-300 animate-fade-in border-2 cursor-pointer hover:border-blue-300"
            style={{ animationDelay: `${index * 100}ms` }}
            onClick={stat.onClick}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">
                    {stat.title}
                  </p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">
                    {stat.value}
                  </p>
                  <p className={`text-sm mt-1 ${stat.changeColor}`}>
                    {stat.change}
                  </p>
                </div>
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <stat.icon className="h-6 w-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="animate-fade-in" style={{ animationDelay: "400ms" }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Task Priority Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div
                className="flex items-center justify-between cursor-pointer hover:bg-gray-50 p-2 rounded transition-colors"
                onClick={() =>
                  setLocation(
                    `/tasks${buildNavigationParams({ filter: "high-priority" })}`,
                  )
                }
              >
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-sm font-medium">High Priority</span>
                </div>
                <span className="text-sm text-gray-600">
                  {highPriorityTasks} tasks
                </span>
              </div>
              <Progress
                value={
                  activeTasks.length > 0
                    ? (highPriorityTasks / activeTasks.length) * 100
                    : 0
                }
                className="h-2"
              />
              <div
                className="flex items-center justify-between cursor-pointer hover:bg-gray-50 p-2 rounded transition-colors"
                onClick={() =>
                  setLocation(
                    `/tasks${buildNavigationParams({ filter: "medium-priority" })}`,
                  )
                }
              >
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <span className="text-sm font-medium">Medium Priority</span>
                </div>
                <span className="text-sm text-gray-600">
                  {mediumPriorityTasks} tasks
                </span>
              </div>
              <Progress
                value={
                  activeTasks.length > 0
                    ? (mediumPriorityTasks / activeTasks.length) * 100
                    : 0
                }
                className="h-2"
              />
              <div
                className="flex items-center justify-between cursor-pointer hover:bg-gray-50 p-2 rounded transition-colors"
                onClick={() =>
                  setLocation(
                    `/tasks${buildNavigationParams({ filter: "low-priority" })}`,
                  )
                }
              >
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-sm font-medium">Low Priority</span>
                </div>
                <span className="text-sm text-gray-600">
                  {lowPriorityTasks} tasks
                </span>
              </div>
              <Progress
                value={
                  activeTasks.length > 0
                    ? (lowPriorityTasks / activeTasks.length) * 100
                    : 0
                }
                className="h-2"
              />
            </div>
          </CardContent>
        </Card>
        <Card className="animate-fade-in" style={{ animationDelay: "500ms" }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Task Status Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div
                className="text-center p-4 bg-blue-50 rounded-lg cursor-pointer hover:bg-blue-100 transition-colors"
                onClick={() =>
                  setLocation(
                    `/tasks${buildNavigationParams({ status: "todo" })}`,
                  )
                }
              >
                <p className="text-2xl font-bold text-blue-600">{todoTasks}</p>
                <p className="text-sm text-blue-600">To Do</p>
              </div>
              <div
                className="text-center p-4 bg-orange-50 rounded-lg cursor-pointer hover:bg-orange-100 transition-colors"
                onClick={() =>
                  setLocation(
                    `/tasks${buildNavigationParams({ status: "in_progress" })}`,
                  )
                }
              >
                <p className="text-2xl font-bold text-orange-600">
                  {inProgressTasks}
                </p>
                <p className="text-sm text-orange-600">In Progress</p>
              </div>
              <div
                className="text-center p-4 bg-purple-50 rounded-lg cursor-pointer hover:bg-purple-100 transition-colors"
                onClick={() =>
                  setLocation(
                    `/tasks${buildNavigationParams({ status: "on_hold" })}`,
                  )
                }
              >
                <p className="text-2xl font-bold text-purple-600">
                  {onHoldTasks}
                </p>
                <p className="text-sm text-purple-600">On Hold</p>
              </div>
              <div
                className="text-center p-4 bg-green-50 rounded-lg cursor-pointer hover:bg-green-100 transition-colors"
                onClick={() =>
                  setLocation(
                    `/tasks${buildNavigationParams({ status: "completed" })}`,
                  )
                }
              >
                <p className="text-2xl font-bold text-green-600">
                  {completedTasks.length}
                </p>
                <p className="text-sm text-green-600">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card
          className="animate-fade-in border-l-4 border-l-red-500"
          style={{ animationDelay: "600ms" }}
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Urgent Attention
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div
              className="flex items-center justify-between p-3 bg-red-50 rounded-lg cursor-pointer hover:bg-red-100 transition-colors"
              onClick={() =>
                setLocation(
                  `/tasks${buildNavigationParams({ filter: "overdue" })}`,
                )
              }
            >
              <div>
                <p className="font-medium text-red-900">Overdue Tasks</p>
                <p className="text-sm text-red-600">
                  {overdueTasks.length} tasks need attention
                </p>
              </div>
              <div className="text-2xl font-bold text-red-600">
                {overdueTasks.length}
              </div>
            </div>
            <div
              className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg cursor-pointer hover:bg-yellow-100 transition-colors"
              onClick={() =>
                setLocation(
                  `/tasks${buildNavigationParams({ filter: "due-today" })}`,
                )
              }
            >
              <div>
                <p className="font-medium text-yellow-900">Due Today</p>
                <p className="text-sm text-yellow-600">
                  {dueToday.length} tasks due today
                </p>
              </div>
              <div className="text-2xl font-bold text-yellow-600">
                {dueToday.length}
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="animate-fade-in" style={{ animationDelay: "700ms" }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Resources
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <div>
                <p className="font-medium text-blue-900">Templates</p>
                <p className="text-sm text-blue-600">Ready to use</p>
              </div>
              <div className="text-2xl font-bold text-blue-600">
                {(templates as any[]).length}
              </div>
            </div>
            <Button
              onClick={() => setLocation("/templates")}
              size="sm"
              className="w-full"
              variant="outline"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create New Template
            </Button>
          </CardContent>
        </Card>
        <Card className="animate-fade-in" style={{ animationDelay: "800ms" }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              onClick={() => setLocation("/projects/new")}
              size="sm"
              className="w-full justify-start"
              variant="outline"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Project
            </Button>
            <Button
              onClick={() => setLocation("/clients")}
              size="sm"
              className="w-full justify-start"
              variant="outline"
            >
              <Building className="h-4 w-4 mr-2" />
              Manage Clients
            </Button>
            <Button
              onClick={() => setLocation("/users")}
              size="sm"
              className="w-full justify-start"
              variant="outline"
            >
              <Users className="h-4 w-4 mr-2" />
              Team Management
            </Button>
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="animate-fade-in" style={{ animationDelay: "900ms" }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Folder className="h-5 w-5" />
              Project Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {projectStats.slice(0, 5).map((project: any, index: number) => (
              <div
                key={project.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                onClick={() => setLocation(`/projects/${project.id}/tasks`)}
              >
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-gray-900 truncate">
                      {project.name}
                    </h4>
                    <Badge
                      variant={
                        project.status === "active" ? "default" : "secondary"
                      }
                      className="ml-2"
                    >
                      {project.status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                    <span>
                      {project.completedTasks}/{project.totalTasks} tasks
                    </span>
                    <span>{project.completion}%</span>
                  </div>
                  <Progress value={project.completion} className="h-2" />
                </div>
              </div>
            ))}
            {projectStats.length === 0 && (
              <p className="text-center text-gray-500 py-4">No projects yet</p>
            )}
          </CardContent>
        </Card>
        <Card className="animate-fade-in" style={{ animationDelay: "1000ms" }}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCheck className="h-5 w-5" />
              Team Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {teamStats.slice(0, 5).map((member: any, index: number) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                onClick={() => setLocation(`/tasks?assignee=${member.id}`)}
              >
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs">
                      {member.name
                        ?.split(" ")
                        .map((n: string) => n[0])
                        .join("")
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-gray-900">{member.name}</p>
                    <p className="text-sm text-gray-600">
                      {member.activeTasksCount} active tasks
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">
                    {member.completionRate}%
                  </p>
                  <p className="text-xs text-gray-600">
                    {member.completedTasks}/{member.totalTasks}
                  </p>
                </div>
              </div>
            ))}
            {teamStats.length === 0 && (
              <p className="text-center text-gray-500 py-4">No team data yet</p>
            )}
          </CardContent>
        </Card>
      </div>
      <Card className="animate-fade-in" style={{ animationDelay: "1100ms" }}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentActivity.map((activity, index) => (
              <div
                key={activity.id}
                className="flex items-center gap-4 p-3 hover:bg-gray-50 rounded-lg transition-colors"
              >
                <div className={`p-2 rounded-full ${activity.color}`}>
                  <activity.icon className="h-4 w-4" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-gray-900">
                      {activity.title}
                    </h4>
                    <span className="text-xs text-gray-500">
                      {activity.time}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    {activity.description} • {activity.projectName}
                  </p>
                </div>
              </div>
            ))}
            {recentActivity.length === 0 && (
              <p className="text-center text-gray-500 py-8">
                No recent activity
              </p>
            )}
          </div>
        </CardContent>
      </Card>
      <div className="col-span-1 lg:col-span-3">
        <Leaderboard
          selectedUserId={selectedUserId}
          canViewAllUsers={canViewAllUsers}
        />
      </div>
    </div>
  );
}
