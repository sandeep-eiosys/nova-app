import { useState, useMemo, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useSearch, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Filter, FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { startOfDay, endOfDay } from "date-fns";
import { TaskTable } from "@/components/TaskTable";
import type { Task, Project, User as UserType } from "@shared/schema";

export default function AllTasks() {
  const { user } = useAuth();
  const search = useSearch();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  // Parse URL parameters for filters
  const urlParams = new URLSearchParams(search);
  const filterParam = urlParams.get("filter");
  const statusParam = urlParams.get("status");
  const assigneeParam = urlParams.get("assignee");

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // Set initial filters based on URL parameters
  useEffect(() => {
    // Reset filters first
    setStatusFilter("all");
    setPriorityFilter("all");
    setAssigneeFilter("all");

    // Apply filter parameter
    if (filterParam) {
      switch (filterParam) {
        case "overdue":
        case "due-today":
          setStatusFilter(filterParam);
          break;
        case "high-priority":
          setPriorityFilter("High");
          break;
        case "medium-priority":
          setPriorityFilter("Medium");
          break;
        case "low-priority":
          setPriorityFilter("Low");
          break;
        default:
          break;
      }
    }

    // Apply status parameter
    if (statusParam) {
      setStatusFilter(statusParam);
    }

    // Apply assignee parameter
    if (assigneeParam) {
      setAssigneeFilter(assigneeParam);
    }
  }, [filterParam, statusParam, assigneeParam]);

  // Get filter display name for header
  const getFilterDisplayName = () => {
    if (filterParam) {
      switch (filterParam) {
        case "overdue":
          return "Overdue Tasks";
        case "due-today":
          return "Due Today";
        case "high-priority":
          return "High Priority Tasks";
        case "medium-priority":
          return "Medium Priority Tasks";
        case "low-priority":
          return "Low Priority Tasks";
        default:
          return "All Tasks";
      }
    }
    if (statusParam) {
      switch (statusParam) {
        case "todo":
          return "To Do Tasks";
        case "in_progress":
          return "In Progress Tasks";
        case "completed":
          return "Completed Tasks";
        case "on_hold":
          return "On Hold Tasks";
        default:
          return "All Tasks";
      }
    }
    if (assigneeParam) {
      const usersTyped = users as any[];
      const assignee = usersTyped.find(
        (u: any) => u.id.toString() === assigneeParam
      );
      return assignee ? `${assignee.name}'s Tasks` : "Assigned Tasks";
    }
    return "All Tasks";
  };

  // Fetch data
  const { data: projects = [] } = useQuery({
    queryKey: ["/api/projects"],
  });

  const { data: allTasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ["/api/tasks", filterParam, statusParam, assigneeParam],
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    queryFn: async () => {
      const token = localStorage.getItem("auth_token");

      if (!token) {
        return [];
      }

      // Use the new role-based API endpoint
      const res = await fetch("/api/tasks", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (!res.ok) {
        return [];
      }

      const tasks = await res.json();

      // Add project names to tasks
      const tasksWithProjects = tasks.map((task: any) => ({
        ...task,
        projectName:
          (projects as any[]).find((p: any) => p.id === task.projectId)?.name ||
          "Unknown",
      }));
      return tasksWithProjects;
    },
    enabled: true, // Load tasks independently of projects
  });

  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
  });

  const { data: departments = [] } = useQuery({
    queryKey: ["/api/departments"],
  });

  const { data: businessSettings } = useQuery({
    queryKey: ["/api/business-calendar-settings"],
  });

  // Filter tasks based on user role and filters
  const filteredTasks = useMemo(() => {
    let filtered = allTasks;

    // Admin sees all tasks, others see only assigned tasks
    if (user?.role !== "admin") {
      const userTasks = filtered.filter(
        (task: any) => task.assigneeId === user?.id
      );
      filtered = userTasks;
    }
    // Admin sees all tasks (no filtering needed)

    // Apply filters
    const today = new Date();
    const todayStart = startOfDay(today);
    const todayEnd = endOfDay(today);

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (task: any) =>
          task.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (task.description || "")
            .toLowerCase()
            .includes(searchTerm.toLowerCase()) ||
          task.projectName.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by status (including special filters from dashboard) - FIX DASHBOARD FILTERING
    if (statusFilter !== "all") {
      switch (statusFilter) {
        case "overdue":
          filtered = filtered.filter(
            (task: any) =>
              task.dueDate &&
              new Date(task.dueDate) < today &&
              task.status !== "completed"
          );
          break;
        case "due-today":
          filtered = filtered.filter(
            (task: any) =>
              task.dueDate &&
              new Date(task.dueDate) >= todayStart &&
              new Date(task.dueDate) <= todayEnd &&
              task.status !== "completed"
          );
          break;
        default:
          // Handle both formats: database format (in_progress) and URL format (in-progress)
          const dbStatus = statusFilter.replace("-", "_");
          filtered = filtered.filter((task: any) => {
            const matches =
              task.status === statusFilter || task.status === dbStatus;
            
            return matches;
          });
          break;
      }
    }

    // Filter by priority
    if (priorityFilter !== "all") {
      filtered = filtered.filter(
        (task: any) => task.priority === priorityFilter
      );
    }

    // Filter by assignee
    if (assigneeFilter !== "all") {
      if (assigneeFilter === "unassigned") {
        filtered = filtered.filter((task: any) => !task.assigneeId);
      } else {
        filtered = filtered.filter(
          (task: any) => task.assigneeId?.toString() === assigneeFilter
        );
      }
    }

    // Filter by project
    if (projectFilter !== "all") {
      filtered = filtered.filter(
        (task: any) => task.projectId?.toString() === projectFilter
      );
    }

    // Filter by department
    if (departmentFilter !== "all") {
      const departmentProjects = (projects as any[]).filter((project: any) => 
        project.departments && project.departments.includes(departmentFilter)
      );
      const departmentProjectIds = departmentProjects.map((project: any) => project.id);
      filtered = filtered.filter((task: any) => departmentProjectIds.includes(task.projectId));
    }

    return filtered;
  }, [
    allTasks,
    searchTerm,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    projectFilter,
    departmentFilter,
    projects,
    user,
  ]);

  // Pagination logic
  const totalItems = filteredTasks.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedTasks = filteredTasks.slice(startIndex, endIndex);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, priorityFilter, assigneeFilter, projectFilter, departmentFilter]);

  if (tasksLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        Loading tasks...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileText className="h-6 w-6" />
            {getFilterDisplayName()}
            {(filterParam || statusParam || assigneeParam) && (
              <Badge variant="outline" className="ml-2">
                {filteredTasks.length} tasks
              </Badge>
            )}
          </h1>
          <p className="text-muted-foreground">
            {user?.role === "admin"
              ? "All tasks across projects"
              : "Your assigned tasks"}
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-4 w-4" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search tasks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="todo">To Do</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>

            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Low">Low</SelectItem>
              </SelectContent>
            </Select>

            <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Assignee" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Assignees</SelectItem>
                <SelectItem value="unassigned">Unassigned</SelectItem>
                {(users as UserType[]).map((u: UserType) => (
                  <SelectItem key={u.id} value={u.id.toString()}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={projectFilter} onValueChange={setProjectFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Project" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Projects</SelectItem>
                {(projects as any[]).map((project: any) => (
                  <SelectItem key={project.id} value={project.id.toString()}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="text-sm text-muted-foreground flex items-center sm:col-span-2 lg:col-span-1">
              {totalItems} of {allTasks.length} tasks
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tasks Table using reusable component */}
      <TaskTable
        tasks={paginatedTasks}
        users={users as UserType[]}
        projects={projects as any[]}
        showProject={true}
        hideAttachments={true}
        businessSettings={businessSettings}
        onTaskUpdate={(taskId, updates) => {
          // Invalidate all queries to refresh data
          queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
          queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
        }}
        onTaskView={(task) => {
          // Navigate to task detail view
          setLocation(`/tasks/${task.id}`);
        }}
        sortable={true}
      />

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>Items per page:</span>
                <Select
                  value={itemsPerPage.toString()}
                  onValueChange={(value) => {
                    setItemsPerPage(parseInt(value));
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="25">25</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>
                  Showing {startIndex + 1}-{Math.min(endIndex, totalItems)} of {totalItems} tasks
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>

                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }

                    return (
                      <Button
                        key={pageNum}
                        variant={currentPage === pageNum ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(pageNum)}
                        className="w-8 h-8 p-0"
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {filteredTasks.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          {allTasks.length === 0
            ? "No tasks found"
            : "No tasks match your filters"}
        </div>
      )}
    </div>
  );
}
