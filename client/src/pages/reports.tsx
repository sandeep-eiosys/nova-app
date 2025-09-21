import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Download,
  Filter,
  RefreshCw,
  Calendar,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Clock,
  Users,
  FolderOpen,
  ChevronDown,
  Target,
  Timer,
  BarChart3,
  PieChart as PieChartIcon,
} from "lucide-react";
import { format, subDays, startOfMonth, endOfMonth, startOfWeek, endOfWeek, startOfDay, endOfDay, subMonths } from "date-fns";
import { useAuth } from "@/hooks/use-auth";
import { useRBAC } from "@/hooks/use-rbac";


interface ReportFilters {
  startDate: string;
  endDate: string;
  projectIds: number[];
  clientIds: number[];
  userIds: number[];
  priorities: string[];
  departmentIds: number[];
  statuses: string[];
}

interface TaskReportData {
  id: number;
  title: string;
  status: string;
  priority: string;
  assigneeName: string;
  projectName: string;
  clientName: string;
  departmentName: string;
  dueDate: string | null;
  completedDate: string | null;
  createdDate: string;
  overdueDays: number;
  isOverdue: boolean;
}

interface ReportSummary {
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  completionRate: number;
  avgCompletionTime: number;
  avgOverdueDays: number;
}

const PRIORITY_COLORS = {
  High: "#ef4444",
  Medium: "#f59e0b", 
  Low: "#22c55e"
};

const STATUS_COLORS = {
  completed: "#22c55e",
  overdue: "#ef4444",
  "in_progress": "#3b82f6",
  todo: "#6b7280",
  "on_hold": "#f59e0b",
};

export default function Reports() {
  const { user } = useAuth();
  const { canViewPage, isAdmin, isManager } = useRBAC();
  const [activeTab, setActiveTab] = useState("completion");
  const [filters, setFilters] = useState<ReportFilters>({
    startDate: format(subDays(new Date(), 30), "yyyy-MM-dd"),
    endDate: format(new Date(), "yyyy-MM-dd"),
    projectIds: [],
    clientIds: [],
    userIds: [],
    priorities: [],
    departmentIds: [],
    statuses: [],
  });

  // Fetch base data for filters
  const { data: projects = [] } = useQuery({ queryKey: ["/api/projects"] });
  const { data: clients = [] } = useQuery({ queryKey: ["/api/clients"] });
  const { data: users = [] } = useQuery({ queryKey: ["/api/users"] });
  const { data: departments = [] } = useQuery({ queryKey: ["/api/departments"] });

  // Type-safe accessors
  const typedProjects = projects as Array<{ id: number; name: string; status: string }>;
  const typedClients = clients as Array<{ id: number; name: string }>;
  const typedUsers = users as Array<{ id: number; name: string; role: string; isActive: boolean }>;
  const typedDepartments = departments as Array<{ id: number; name: string }>;

  // Fetch report data
  const { data: reportData, isLoading, refetch } = useQuery({
    queryKey: ["/api/reports", activeTab, filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append("type", activeTab);
      params.append("startDate", filters.startDate);
      params.append("endDate", filters.endDate);
      
      if (filters.projectIds.length > 0) {
        filters.projectIds.forEach(id => params.append("projectIds", id.toString()));
      }
      if (filters.clientIds.length > 0) {
        filters.clientIds.forEach(id => params.append("clientIds", id.toString()));
      }
      if (filters.userIds.length > 0) {
        filters.userIds.forEach(id => params.append("userIds", id.toString()));
      }
      if (filters.priorities.length > 0) {
        filters.priorities.forEach(p => params.append("priorities", p));
      }
      if (filters.departmentIds.length > 0) {
        filters.departmentIds.forEach(id => params.append("departmentIds", id.toString()));
      }
      if (filters.statuses.length > 0) {
        filters.statuses.forEach(s => params.append("statuses", s));
      }

      const token = localStorage.getItem("auth_token");
      const headers: Record<string, string> = {};
      
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/reports?${params}`, {
        headers,
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to fetch report data");
      return response.json();
    },
  });

  const reportSummary: ReportSummary = reportData?.summary || {
    totalTasks: 0,
    completedTasks: 0,
    overdueTasks: 0,
    completionRate: 0,
    avgCompletionTime: 0,
    avgOverdueDays: 0,
  };

  const tasks: TaskReportData[] = reportData?.tasks || [];

  // Date preset handlers
  const setDatePreset = (preset: string) => {
    const today = new Date();
    let start: Date;
    let end: Date = today;

    switch (preset) {
      case "today":
        start = startOfDay(today);
        end = endOfDay(today);
        break;
      case "yesterday":
        const yesterday = subDays(today, 1);
        start = startOfDay(yesterday);
        end = endOfDay(yesterday);
        break;
      case "7d":
        start = subDays(today, 7);
        break;
      case "30d":
        start = subDays(today, 30);
        break;
      case "90d":
        start = subDays(today, 90);
        break;
      case "thisWeek":
        start = startOfWeek(today);
        end = endOfWeek(today);
        break;
      case "thisMonth":
        start = startOfMonth(today);
        end = endOfMonth(today);
        break;
      case "lastMonth":
        const lastMonth = subMonths(today, 1);
        start = startOfMonth(lastMonth);
        end = endOfMonth(lastMonth);
        break;
      case "lastWeek":
        const lastWeekStart = subDays(startOfWeek(today), 7);
        start = startOfWeek(lastWeekStart);
        end = endOfWeek(lastWeekStart);
        break;
      default:
        start = subDays(today, 30);
    }

    setFilters(prev => ({
      ...prev,
      startDate: format(start, "yyyy-MM-dd"),
      endDate: format(end, "yyyy-MM-dd"),
    }));
  };

  // Chart data preparation
  const chartData = useMemo(() => {
    if (!tasks.length) return [];

    const dailyData: { [key: string]: { completed: number; overdue: number; date: string; displayDate: string; isoDate: string } } = {};
    
    tasks.forEach(task => {
      const date = task.completedDate || task.dueDate || task.createdDate;
      if (!date) return;

      const taskDate = new Date(date);
      const isoKey = format(taskDate, "yyyy-MM-dd");
      const displayKey = format(taskDate, "MMM dd, yyyy");
      
      if (!dailyData[isoKey]) {
        dailyData[isoKey] = { completed: 0, overdue: 0, date: displayKey, displayDate: displayKey, isoDate: isoKey };
      }

      if (activeTab === "completion" && task.status === "completed") {
        dailyData[isoKey].completed++;
      } else if (activeTab === "overdue" && task.isOverdue) {
        dailyData[isoKey].overdue++;
      } else if (activeTab === "todo" && task.status === "todo") {
        dailyData[isoKey].completed++;
      } else if (activeTab === "in_progress" && task.status === "in_progress") {
        dailyData[isoKey].completed++;
      }
    });

    return Object.values(dailyData).sort((a, b) => new Date(a.isoDate).getTime() - new Date(b.isoDate).getTime());
  }, [tasks, activeTab]);

  const priorityData = useMemo(() => {
    const counts = { High: 0, Medium: 0, Low: 0 };
    let filteredTasks;
    switch (activeTab) {
      case "completion":
        filteredTasks = tasks.filter(t => t.status === "completed");
        break;
      case "overdue":
        filteredTasks = tasks.filter(t => t.isOverdue);
        break;
      case "todo":
        filteredTasks = tasks.filter(t => t.status === "todo");
        break;
      case "in_progress":
        filteredTasks = tasks.filter(t => t.status === "in_progress");
        break;
      default:
        filteredTasks = tasks.filter(t => t.status === "completed");
    }

    filteredTasks.forEach(task => {
      if (task.priority in counts) {
        counts[task.priority as keyof typeof counts]++;
      }
    });

    return Object.entries(counts).map(([priority, count]) => ({
      name: priority,
      value: count,
      color: PRIORITY_COLORS[priority as keyof typeof PRIORITY_COLORS],
    }));
  }, [tasks, activeTab]);

  const projectData = useMemo(() => {
    const projectStats: { [key: string]: { name: string; completed: number; total: number } } = {};
    
    tasks.forEach(task => {
      const projectName = task.projectName || "No Project";
      if (!projectStats[projectName]) {
        projectStats[projectName] = { name: projectName, completed: 0, total: 0 };
      }
      
      projectStats[projectName].total++;
      if (task.status === "completed") {
        projectStats[projectName].completed++;
      }
    });

    return Object.values(projectStats).slice(0, 10); // Top 10 projects
  }, [tasks]);

  const teamData = useMemo(() => {
    const teamStats: { [key: string]: { name: string; completed: number; overdue: number } } = {};
    
    tasks.forEach(task => {
      const assigneeName = task.assigneeName || "Unassigned";
      if (!teamStats[assigneeName]) {
        teamStats[assigneeName] = { name: assigneeName, completed: 0, overdue: 0 };
      }
      
      if (task.status === "completed") {
        teamStats[assigneeName].completed++;
      } else if (task.isOverdue) {
        teamStats[assigneeName].overdue++;
      }
    });

    return Object.values(teamStats).slice(0, 10); // Top 10 team members
  }, [tasks]);

  // Export functionality
  const handleExport = async (format: "pdf" | "excel" | "csv") => {
    try {
      const params = new URLSearchParams();
      params.append("type", activeTab);
      params.append("format", format);
      params.append("startDate", filters.startDate);
      params.append("endDate", filters.endDate);
      
      Object.entries(filters).forEach(([key, value]) => {
        if (Array.isArray(value) && value.length > 0) {
          value.forEach(v => params.append(key, v.toString()));
        }
      });

      const token = localStorage.getItem("auth_token");
      const headers: Record<string, string> = {};
      
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/reports/export?${params}`, {
        headers,
        credentials: "include",
      });
      if (!response.ok) throw new Error(`Export failed: ${response.statusText}`);

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${activeTab}_report_${format}.${format === "excel" ? "xlsx" : format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Export failed:", error);
    }
  };

  const resetFilters = () => {
    setFilters({
      startDate: format(subDays(new Date(), 30), "yyyy-MM-dd"),
      endDate: format(new Date(), "yyyy-MM-dd"),
      projectIds: [],
      clientIds: [],
      userIds: [],
      priorities: [],
      departmentIds: [],
      statuses: [],
    });
  };

  if (!canViewPage("reports")) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">You don't have permission to view reports.</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-gray-600 mt-1">
            Comprehensive task completion and overdue analysis
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
            data-testid="button-refresh-reports"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" data-testid="button-export-dropdown">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => handleExport("pdf")} data-testid="export-pdf">
                Export as PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport("excel")} data-testid="export-excel">
                Export as Excel
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport("csv")} data-testid="export-csv">
                Export as CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Report Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {/* Date Range - Single Button Dropdown */}
            <div className="space-y-2">
              <Label>Date Range</Label>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="w-full justify-between" data-testid="filter-date-range">
                    <span>
                      {format(new Date(filters.startDate), "MMM dd")} - {format(new Date(filters.endDate), "MMM dd, yyyy")}
                    </span>
                    <ChevronDown className="h-4 w-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-48">
                  <DropdownMenuItem onClick={() => setDatePreset("today")} data-testid="preset-today">
                    Today
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setDatePreset("yesterday")} data-testid="preset-yesterday">
                    Yesterday
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setDatePreset("thisWeek")} data-testid="preset-this-week">
                    This Week
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setDatePreset("lastWeek")} data-testid="preset-last-week">
                    Last Week
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setDatePreset("thisMonth")} data-testid="preset-this-month">
                    This Month
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setDatePreset("lastMonth")} data-testid="preset-last-month">
                    Last Month
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setDatePreset("7d")} data-testid="preset-7d">
                    Last 7 Days
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setDatePreset("30d")} data-testid="preset-30d">
                    Last 30 Days
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setDatePreset("90d")} data-testid="preset-90d">
                    Last 90 Days
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Project Filter */}
            <div className="space-y-2">
              <Label>Projects</Label>
              <Select
                value={filters.projectIds.length === 1 ? filters.projectIds[0].toString() : "all"}
                onValueChange={(value) => {
                  setFilters(prev => ({
                    ...prev,
                    projectIds: value === "all" ? [] : [parseInt(value)]
                  }));
                }}
              >
                <SelectTrigger data-testid="filter-projects">
                  <SelectValue placeholder="All Projects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Projects</SelectItem>
                  {typedProjects.map((project) => (
                    <SelectItem key={project.id} value={project.id.toString()}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Client Filter */}
            <div className="space-y-2">
              <Label>Clients</Label>
              <Select
                value={filters.clientIds.length === 1 ? filters.clientIds[0].toString() : "all"}
                onValueChange={(value) => {
                  setFilters(prev => ({
                    ...prev,
                    clientIds: value === "all" ? [] : [parseInt(value)]
                  }));
                }}
              >
                <SelectTrigger data-testid="filter-clients">
                  <SelectValue placeholder="All Clients" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Clients</SelectItem>
                  {typedClients.map((client) => (
                    <SelectItem key={client.id} value={client.id.toString()}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* User Filter - Only show for Admin/Manager */}
            {(isAdmin && isAdmin() || isManager && isManager()) && (
              <div className="space-y-2">
                <Label>Assignee</Label>
                <Select
                  value={filters.userIds.length === 1 ? filters.userIds[0].toString() : "all"}
                  onValueChange={(value) => {
                    setFilters(prev => ({
                      ...prev,
                      userIds: value === "all" ? [] : [parseInt(value)]
                    }));
                  }}
                >
                  <SelectTrigger data-testid="filter-users">
                    <SelectValue placeholder="All Users" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Users</SelectItem>
                    {typedUsers.filter(u => u.isActive).map((user) => (
                      <SelectItem key={user.id} value={user.id.toString()}>
                        {user.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Priority Filter */}
            <div className="space-y-2">
              <Label>Priority</Label>
              <div className="flex gap-2">
                {["High", "Medium", "Low"].map(priority => (
                  <div key={priority} className="flex items-center space-x-2">
                    <Checkbox
                      id={`priority-${priority}`}
                      checked={filters.priorities.includes(priority)}
                      onCheckedChange={(checked) => {
                        setFilters(prev => ({
                          ...prev,
                          priorities: checked
                            ? [...prev.priorities, priority]
                            : prev.priorities.filter(p => p !== priority)
                        }));
                      }}
                      data-testid={`filter-priority-${priority.toLowerCase()}`}
                    />
                    <Label htmlFor={`priority-${priority}`} className="text-sm">
                      {priority}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Reset Filters */}
            <div className="flex items-end">
              <Button
                variant="outline"
                size="sm"
                onClick={resetFilters}
                data-testid="button-reset-filters"
              >
                Reset Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Tasks</p>
                <p className="text-3xl font-bold text-gray-900">{reportSummary.totalTasks}</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-full">
                <FolderOpen className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Completed</p>
                <p className="text-3xl font-bold text-green-600">{reportSummary.completedTasks}</p>
              </div>
              <div className="p-3 bg-green-50 rounded-full">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Overdue</p>
                <p className="text-3xl font-bold text-red-600">{reportSummary.overdueTasks}</p>
              </div>
              <div className="p-3 bg-red-50 rounded-full">
                <AlertTriangle className="h-6 w-6 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Completion Rate</p>
                <p className="text-3xl font-bold text-blue-600">{reportSummary.completionRate}%</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-full">
                <TrendingUp className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content - Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="completion" data-testid="tab-completion">
            <CheckCircle className="h-4 w-4 mr-2" />
            Completion Reports
          </TabsTrigger>
          <TabsTrigger value="overdue" data-testid="tab-overdue">
            <AlertTriangle className="h-4 w-4 mr-2" />
            Overdue Reports
          </TabsTrigger>
          <TabsTrigger value="todo" data-testid="tab-todo">
            <Clock className="h-4 w-4 mr-2" />
            Todos
          </TabsTrigger>
          <TabsTrigger value="in_progress" data-testid="tab-in-progress">
            <Timer className="h-4 w-4 mr-2" />
            In Progress
          </TabsTrigger>
        </TabsList>

        <TabsContent value="completion">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 mb-6">
            {/* Completion Trend Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Completion Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="completed" stroke="#22c55e" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Priority Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Tasks by Priority
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={priorityData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {priorityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Project Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FolderOpen className="h-5 w-5" />
                  Project Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={projectData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="completed" fill="#22c55e" />
                    <Bar dataKey="total" fill="#e5e7eb" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Additional Analytics Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Team Performance */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Team Performance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={teamData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="completed" fill="#3b82f6" />
                    <Bar dataKey="overdue" fill="#ef4444" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Completion Time Analysis */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Timer className="h-5 w-5" />
                  Completion Time Analysis
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Average Completion Time</span>
                    <span className="text-2xl font-bold text-blue-600">{reportSummary.avgCompletionTime} days</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Average Overdue Days</span>
                    <span className="text-2xl font-bold text-red-600">{reportSummary.avgOverdueDays} days</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Fast (&le; 2 days)</span>
                      <span>{tasks.filter(t => t.completedDate && t.createdDate && 
                        Math.ceil((new Date(t.completedDate).getTime() - new Date(t.createdDate).getTime()) / (1000 * 60 * 60 * 24)) <= 2).length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Medium (3-7 days)</span>
                      <span>{tasks.filter(t => {
                        if (!t.completedDate || !t.createdDate) return false;
                        const days = Math.ceil((new Date(t.completedDate).getTime() - new Date(t.createdDate).getTime()) / (1000 * 60 * 60 * 24));
                        return days >= 3 && days <= 7;
                      }).length}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Slow (&gt; 7 days)</span>
                      <span>{tasks.filter(t => t.completedDate && t.createdDate && 
                        Math.ceil((new Date(t.completedDate).getTime() - new Date(t.createdDate).getTime()) / (1000 * 60 * 60 * 24)) > 7).length}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Completed Tasks Table */}
          <Card>
            <CardHeader>
              <CardTitle>Completed Tasks Details</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Assignee</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Completed Date</TableHead>
                    <TableHead>Completion Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.filter(task => task.status === "completed").map((task) => (
                    <TableRow key={task.id}>
                      <TableCell className="font-medium">{task.title}</TableCell>
                      <TableCell>
                        <Badge
                          className={`${
                            task.priority === "High" ? "bg-red-100 text-red-800" :
                            task.priority === "Medium" ? "bg-yellow-100 text-yellow-800" :
                            "bg-green-100 text-green-800"
                          }`}
                        >
                          {task.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>{task.assigneeName}</TableCell>
                      <TableCell>{task.projectName}</TableCell>
                      <TableCell>{task.clientName}</TableCell>
                      <TableCell>
                        {task.completedDate ? format(new Date(task.completedDate), "MMM d, yyyy") : "N/A"}
                      </TableCell>
                      <TableCell>
                        {task.completedDate && task.createdDate ? 
                          `${Math.ceil((new Date(task.completedDate).getTime() - new Date(task.createdDate).getTime()) / (1000 * 60 * 60 * 24))} days` :
                          "N/A"
                        }
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="overdue">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Overdue Trend Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Overdue Tasks Trend</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="overdue" fill="#ef4444" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Overdue Priority Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Overdue Tasks by Priority</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={priorityData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {priorityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Overdue Tasks Table */}
          <Card>
            <CardHeader>
              <CardTitle>Overdue Tasks Details</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Assignee</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead>Days Overdue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.filter(task => task.isOverdue).map((task) => (
                    <TableRow key={task.id}>
                      <TableCell className="font-medium">{task.title}</TableCell>
                      <TableCell>
                        <Badge
                          className={`${
                            task.priority === "High" ? "bg-red-100 text-red-800" :
                            task.priority === "Medium" ? "bg-yellow-100 text-yellow-800" :
                            "bg-green-100 text-green-800"
                          }`}
                        >
                          {task.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>{task.assigneeName}</TableCell>
                      <TableCell>{task.projectName}</TableCell>
                      <TableCell>{task.clientName}</TableCell>
                      <TableCell>
                        {task.dueDate ? format(new Date(task.dueDate), "MMM d, yyyy") : "N/A"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="destructive">
                          {task.overdueDays} {task.overdueDays === 1 ? "day" : "days"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="todo">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Todo Priority Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Todo Tasks by Priority</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={priorityData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {priorityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Todo Tasks by Project */}
            <Card>
              <CardHeader>
                <CardTitle>Todo Tasks by Project</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={projectData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total" fill="#6b7280" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Todo Tasks Table */}
          <Card>
            <CardHeader>
              <CardTitle>Todo Tasks Details</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Assignee</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Due Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.filter(task => task.status === "todo").map((task) => (
                    <TableRow key={task.id}>
                      <TableCell className="font-medium">{task.title}</TableCell>
                      <TableCell>
                        <Badge
                          className={`${
                            task.priority === "High" ? "bg-red-100 text-red-800" :
                            task.priority === "Medium" ? "bg-yellow-100 text-yellow-800" :
                            "bg-green-100 text-green-800"
                          }`}
                        >
                          {task.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>{task.assigneeName}</TableCell>
                      <TableCell>{task.projectName}</TableCell>
                      <TableCell>{task.clientName}</TableCell>
                      <TableCell>{task.departmentName}</TableCell>
                      <TableCell>
                        {task.dueDate ? format(new Date(task.dueDate), "MMM d, yyyy") : "N/A"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="in_progress">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* In Progress Priority Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>In Progress Tasks by Priority</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={priorityData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {priorityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* In Progress Tasks by Team */}
            <Card>
              <CardHeader>
                <CardTitle>In Progress Tasks by Team</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={teamData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="completed" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* In Progress Tasks Table */}
          <Card>
            <CardHeader>
              <CardTitle>In Progress Tasks Details</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Task</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Assignee</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Due Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.filter(task => task.status === "in_progress").map((task) => (
                    <TableRow key={task.id}>
                      <TableCell className="font-medium">{task.title}</TableCell>
                      <TableCell>
                        <Badge
                          className={`${
                            task.priority === "High" ? "bg-red-100 text-red-800" :
                            task.priority === "Medium" ? "bg-yellow-100 text-yellow-800" :
                            "bg-green-100 text-green-800"
                          }`}
                        >
                          {task.priority}
                        </Badge>
                      </TableCell>
                      <TableCell>{task.assigneeName}</TableCell>
                      <TableCell>{task.projectName}</TableCell>
                      <TableCell>{task.clientName}</TableCell>
                      <TableCell>{task.departmentName}</TableCell>
                      <TableCell>
                        {task.dueDate ? format(new Date(task.dueDate), "MMM d, yyyy") : "N/A"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}