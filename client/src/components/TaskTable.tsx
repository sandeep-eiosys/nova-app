import { useState, useMemo, useEffect } from "react";
import { format, isPast, startOfDay, endOfDay } from "date-fns";
import {
  User,
  Calendar,
  Clock,
  Paperclip,
  CheckCircle,
  Circle,
  PlayCircle,
  PauseCircle,
  MessageSquare,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  MoreHorizontal,
  Eye,
  CalendarPlus,
  Focus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/use-auth";
import { useRBAC } from "@/hooks/use-rbac";
import { hasPermission, PERMISSIONS } from "@shared/rbac";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { MarkdownDisplay } from "@/components/ui/markdown-display";
import { TimelineDisplay } from "./TimelineDisplay";
import { Label } from "@/components/ui/label";
import { FocusMode } from "@/components/FocusMode";
import type { Task as SharedTask, User as SharedUser } from "@shared/schema";

interface Task {
  id: number;
  title: string;
  description?: string;
  status: "todo" | "in_progress" | "completed" | "on_hold";
  priority: "High" | "Medium" | "Low";
  assigneeId?: number;
  dueDate?: string;
  scheduledDate?: string;
  actualStartDate?: string;
  completedDate?: string;
  subtasks?: string[];
  attachments?: string[];
  projectId: number;
  taskListName?: string;
  requiresCompletionComment?: boolean;
  projectName?: string; // For All Tasks view
  dueDateExtended?: boolean;
  originalDueDate?: string;
  dueDateExtensionReason?: string;
  dueDateExtensionComment?: string;
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
}

interface TaskTableProps {
  tasks: Task[];
  users: User[];
  projects?: Project[];
  showProject?: boolean; // Whether to show project column
  hideAttachments?: boolean; // Whether to hide attachments column
  onTaskUpdate?: (taskId: number, updates: any) => void;
  onTaskView?: (task: Task) => void;
  sortable?: boolean;
  businessSettings?: any; // Business calendar settings for timeline calculations
}

interface Project {
  id: number;
  name: string;
  description?: string;
  startDate?: string;
}

type SortField =
  | "id"
  | "title"
  | "status"
  | "priority"
  | "dueDate"
  | "assignee"
  | "scheduledDate"
  | "project";
type SortDirection = "asc" | "desc";

export function TaskTable({
  tasks,
  users,
  projects = [],
  showProject = false,
  hideAttachments = false,
  onTaskUpdate,
  onTaskView,
  sortable = true,
  businessSettings,
}: TaskTableProps) {
  const { user } = useAuth();
  const { canUpdateResource } = useRBAC();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Sorting state
  const [sortField, setSortField] = useState<SortField>("id");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  // Task viewing state
  const [viewingTask, setViewingTask] = useState<Task | null>(null);
  
  // Due date extension state
  const [isExtensionDialogOpen, setIsExtensionDialogOpen] = useState(false);
  const [extensionTask, setExtensionTask] = useState<Task | null>(null);
  const [extensionData, setExtensionData] = useState({
    newDueDate: "",
    reason: "",
    comment: "",
  });

  // Focus mode state
  const [isFocusModeOpen, setIsFocusModeOpen] = useState(false);
  const [focusTask, setFocusTask] = useState<Task | null>(null);

  // Restore Focus Mode state from localStorage on mount
  useEffect(() => {
    const savedFocusMode = localStorage.getItem('focusMode_isOpen');
    const savedTaskId = localStorage.getItem('focusMode_taskId');
    
    if (savedFocusMode === 'true' && savedTaskId && tasks.length > 0) {
      const taskToFocus = tasks.find(task => task.id.toString() === savedTaskId);
      if (taskToFocus) {
        setFocusTask(taskToFocus);
        setIsFocusModeOpen(true);
      } else {
        // Task not found, clear localStorage
        localStorage.removeItem('focusMode_isOpen');
        localStorage.removeItem('focusMode_taskId');
      }
    }
  }, [tasks]); // Depend on tasks so it runs when tasks are loaded

  // Auto-save mutations
  const updateTaskMutation = useMutation({
    mutationFn: async ({
      taskId,
      updates,
    }: {
      taskId: number;
      updates: any;
    }) => {
      return apiRequest("PUT", `/api/tasks/${taskId}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      if (onTaskUpdate) {
        // onTaskUpdate will be called by parent component
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error updating task",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Due date extension mutation
  const extendDueDateMutation = useMutation({
    mutationFn: async (data: {
      taskId: number;
      newDueDate: string;
      reason: string;
      comment: string;
    }) => {
      const response = await apiRequest(
        "PUT",
        `/api/tasks/${data.taskId}/extend-due-date`,
        {
          newDueDate: data.newDueDate,
          reason: data.reason,
          comment: data.comment,
        }
      );
      return response.json();
    },
    onSuccess: () => {
      // Invalidate all task-related queries to ensure consistency across views
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      setIsExtensionDialogOpen(false);
      setExtensionTask(null);
      setExtensionData({ newDueDate: "", reason: "", comment: "" });
      toast({
        title: "Success",
        description: "Due date extended successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to extend due date",
        variant: "destructive",
      });
    },
  });

  // Handle sorting
  const handleSort = (field: SortField) => {
    if (!sortable) return;

    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Sort tasks
  const sortedTasks = useMemo(() => {
    if (!sortable) return tasks;

    return [...tasks].sort((a, b) => {
      let aValue: any;
      let bValue: any;

      switch (sortField) {
        case "id":
          aValue = a.id;
          bValue = b.id;
          break;
        case "title":
          aValue = a.title?.toLowerCase() || "";
          bValue = b.title?.toLowerCase() || "";
          break;
        case "status":
          aValue = a.status || "todo";
          bValue = b.status || "todo";
          break;
        case "priority":
          const priorityOrder = { High: 3, Medium: 2, Low: 1 };
          aValue = priorityOrder[a.priority as keyof typeof priorityOrder] || 2;
          bValue = priorityOrder[b.priority as keyof typeof priorityOrder] || 2;
          break;
        case "dueDate":
        case "scheduledDate":
          aValue = a[sortField] ? new Date(a[sortField]!).getTime() : 0;
          bValue = b[sortField] ? new Date(b[sortField]!).getTime() : 0;
          break;
        case "assignee":
          const aAssignee = users.find((u) => u.id === a.assigneeId);
          const bAssignee = users.find((u) => u.id === b.assigneeId);
          aValue = aAssignee?.name?.toLowerCase() || "zzz";
          bValue = bAssignee?.name?.toLowerCase() || "zzz";
          break;
        case "project":
          aValue = a.projectName?.toLowerCase() || "";
          bValue = b.projectName?.toLowerCase() || "";
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [tasks, sortField, sortDirection, users, sortable]);

  // Status colors
  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "in_progress":
        return "bg-blue-100 text-blue-800";
      case "on_hold":
        return "bg-yellow-100 text-yellow-800";
      case "todo":
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Priority colors
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-800";
      case "Medium":
        return "bg-yellow-100 text-yellow-800";
      case "Low":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Due date status
  const getDueDateStatus = (dueDate?: string) => {
    if (!dueDate) return null;

    const due = new Date(dueDate);
    const today = new Date();
    const todayStart = startOfDay(today);
    const todayEnd = endOfDay(today);

    if (isPast(due) && due < todayStart) {
      return { label: "Overdue", color: "text-red-600" };
    } else if (due >= todayStart && due <= todayEnd) {
      return { label: "Due Today", color: "text-orange-600" };
    }
    return null;
  };

  // Handle task field updates
  const handleTaskUpdate = (taskId: number, field: string, value: any) => {
    const updates = { [field]: value };
    updateTaskMutation.mutate({ taskId, updates });

    if (onTaskUpdate) {
      onTaskUpdate(taskId, updates);
    }
  };

  // Handle due date extension
  const handleExtendDueDate = () => {
    if (
      !extensionData.newDueDate ||
      !extensionData.reason.trim() ||
      !extensionData.comment.trim()
    ) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (!extensionTask) return;

    // Additional validation for new due date
    const newDueDate = new Date(extensionData.newDueDate);
    const currentDueDate = new Date(extensionTask.dueDate!);
    const now = new Date();

    if (newDueDate <= currentDueDate) {
      toast({
        title: "Error",
        description: "New due date must be after the current due date",
        variant: "destructive",
      });
      return;
    }

    if (newDueDate <= now) {
      toast({
        title: "Error",
        description: "New due date must be in the future",
        variant: "destructive",
      });
      return;
    }

    // Normalize the date to ISO string to ensure consistency
    const normalizedNewDueDate = newDueDate.toISOString();

    extendDueDateMutation.mutate({
      taskId: extensionTask.id,
      newDueDate: normalizedNewDueDate,
      reason: extensionData.reason.trim(),
      comment: extensionData.comment.trim(),
    });
  };

  // Check if user can extend due date (admin/manager only)
  const canExtendDueDate = (task: Task) => {
    if (!user) return false;
    
    // Must have TASKS_UPDATE_ALL permission (admin/manager only)
    if (!hasPermission(user.role as any, PERMISSIONS.TASKS_UPDATE_ALL)) return false;
    
    // Task must have a due date
    if (!task.dueDate) return false;
    
    // Task must not be completed
    if (task.status === "completed") return false;
    
    // Task must not have been extended already
    if (task.dueDateExtended) return false;
    
    return true;
  };

  // Sort icon component
  const SortIcon = ({ field }: { field: SortField }) => {
    if (!sortable || sortField !== field) {
      return <ArrowUpDown className="h-4 w-4 text-gray-400" />;
    }
    return sortDirection === "asc" ? (
      <ArrowUp className="h-4 w-4 text-blue-600" />
    ) : (
      <ArrowDown className="h-4 w-4 text-blue-600" />
    );
  };

  return (
    <>
      <Card>
        <CardContent className="p-0">
          {/* Mobile Card View */}
          <div className="md:hidden space-y-4 p-4">
            {sortedTasks.map((task) => {
              const assignee = users.find(u => u.id === task.assigneeId);
              const dueDateStatus = getDueDateStatus(task.dueDate);
              
              return (
                <Card key={task.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-mono text-xs text-muted-foreground">#{task.id}</span>
                        {showProject && (
                          <Badge 
                            variant="outline" 
                            className="text-xs cursor-pointer hover:bg-blue-50 hover:border-blue-300 transition-colors"
                            onClick={() => {
                              // Navigate to project with task highlighted
                              const projectUrl = `/projects/${task.projectId}/tasks?highlight=${task.id}`;
                              window.location.href = projectUrl;
                            }}
                          >
                            {task.projectName}
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-medium truncate">{task.title}</h3>
                      {task.description && (
                        <div className="text-sm text-muted-foreground mt-1">
                          <MarkdownDisplay content={task.description} />
                        </div>
                      )}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {task.status === 'in_progress' && (
                          <DropdownMenuItem
                            onClick={() => {
                              setFocusTask(task);
                              setIsFocusModeOpen(true);
                            }}
                            data-testid={`focus-mode-trigger-mobile-${task.id}`}
                          >
                            <Focus className="h-4 w-4 mr-2" />
                            Focus Mode
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          onClick={() => {
                            setViewingTask(task);
                            if (onTaskView) onTaskView(task);
                          }}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          View Details
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <span className="text-muted-foreground block mb-1">Status</span>
                      <Select
                        value={task.status || "todo"}
                        onValueChange={(value) => handleTaskUpdate(task.id, "status", value)}
                      >
                        <SelectTrigger className="h-8">
                          <SelectValue>
                            <Badge className={getStatusColor(task.status || "todo")}>
                              {task.status?.replace("_", " ") || "todo"}
                            </Badge>
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="todo">To Do</SelectItem>
                          <SelectItem value="in_progress">In Progress</SelectItem>
                          <SelectItem value="on_hold">On Hold</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div>
                      <span className="text-muted-foreground block mb-1">Priority</span>
                      <Select
                        value={task.priority || "Medium"}
                        onValueChange={(value) => handleTaskUpdate(task.id, "priority", value)}
                      >
                        <SelectTrigger className="h-8">
                          <SelectValue>
                            <Badge className={getPriorityColor(task.priority || "Medium")}>
                              {task.priority || "Medium"}
                            </Badge>
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="High">High</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Low">Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div>
                    <span className="text-muted-foreground block mb-1 text-sm">Assignee</span>
                    <Select
                      value={task.assigneeId?.toString() || "unassigned"}
                      onValueChange={(value) => 
                        handleTaskUpdate(task.id, "assigneeId", value === "unassigned" ? null : parseInt(value))
                      }
                    >
                      <SelectTrigger className="h-8">
                        <SelectValue placeholder="Assign to...">
                          {assignee ? (
                            <div className="flex items-center gap-2">
                              <User className="h-3 w-3 text-muted-foreground" />
                              <span className="text-sm">{assignee.name}</span>
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">Unassigned</span>
                          )}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unassigned">Unassigned</SelectItem>
                        {users
                          .filter(u => u.isActive)
                          .map(u => (
                            <SelectItem key={u.id} value={u.id.toString()}>
                              {u.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <button 
                    className="w-full text-left pt-2 border-t border-border hover:bg-gray-50 p-1 rounded transition-colors cursor-pointer"
                    onClick={() => onTaskView?.(task)}
                  >
                    <div className="space-y-1">
                      {task.dueDate && (
                        <div className="flex items-center gap-1 text-sm">
                          <Calendar className="h-3 w-3 text-muted-foreground" />
                          <span>Due: {format(new Date(task.dueDate), "MMM d")}</span>
                          {dueDateStatus && (
                            <Badge variant="outline" className={dueDateStatus.color}>
                              {dueDateStatus.label}
                            </Badge>
                          )}
                        </div>
                      )}
                      {task.scheduledDate && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground mt-1">
                          <Clock className="h-3 w-3" />
                          <span>Scheduled: {format(new Date(task.scheduledDate), "MMM d, h:mm a")}</span>
                        </div>
                      )}
                      {!task.dueDate && !task.scheduledDate && (
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          <span>No timeline set</span>
                        </div>
                      )}
                    </div>
                  </button>
                  
                  {task.attachments && task.attachments.length > 0 && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground pt-2">
                      <Paperclip className="h-3 w-3" />
                      <span>{task.attachments.length} attachments</span>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          {/* Desktop Table View */}
          <Table className="hidden md:table">
            <TableHeader>
              <TableRow>
                <TableHead
                  className={sortable ? "cursor-pointer hover:bg-gray-50" : ""}
                  onClick={() => handleSort("id")}
                >
                  <div className="flex items-center gap-2">
                    ID
                    <SortIcon field="id" />
                  </div>
                </TableHead>
                <TableHead
                  className={sortable ? "cursor-pointer hover:bg-gray-50" : ""}
                  onClick={() => handleSort("title")}
                >
                  <div className="flex items-center gap-2">
                    Title
                    <SortIcon field="title" />
                  </div>
                </TableHead>
                {showProject && (
                  <TableHead
                    className={
                      sortable ? "cursor-pointer hover:bg-gray-50" : ""
                    }
                    onClick={() => handleSort("project")}
                  >
                    <div className="flex items-center gap-2">
                      Project
                      <SortIcon field="project" />
                    </div>
                  </TableHead>
                )}
                <TableHead
                  className={sortable ? "cursor-pointer hover:bg-gray-50" : ""}
                  onClick={() => handleSort("status")}
                >
                  <div className="flex items-center gap-2">
                    Status
                    <SortIcon field="status" />
                  </div>
                </TableHead>
                <TableHead
                  className={sortable ? "cursor-pointer hover:bg-gray-50" : ""}
                  onClick={() => handleSort("priority")}
                >
                  <div className="flex items-center gap-2">
                    Priority
                    <SortIcon field="priority" />
                  </div>
                </TableHead>
                <TableHead
                  className={sortable ? "cursor-pointer hover:bg-gray-50" : ""}
                  onClick={() => handleSort("assignee")}
                >
                  <div className="flex items-center gap-2">
                    Assignee
                    <SortIcon field="assignee" />
                  </div>
                </TableHead>
                <TableHead
                  className={sortable ? "cursor-pointer hover:bg-gray-50" : ""}
                  onClick={() => handleSort("dueDate")}
                >
                  <div className="flex items-center gap-2">
                    Timeline
                    <SortIcon field="dueDate" />
                  </div>
                </TableHead>
                {!hideAttachments && <TableHead>Attachments</TableHead>}
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedTasks.map((task) => {
                const assignee = users.find((u) => u.id === task.assigneeId);
                const dueDateStatus = getDueDateStatus(task.dueDate);

                return (
                  <TableRow key={task.id} className="hover:bg-gray-50">
                    <TableCell className="font-mono text-sm">
                      #{task.id}
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs">
                        <div className="font-medium truncate">{task.title}</div>
                        {task.description && (
                          <div className="text-sm text-muted-foreground truncate">
                            <MarkdownDisplay content={task.description} />
                          </div>
                        )}
                      </div>
                    </TableCell>
                    {showProject && (
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className="cursor-pointer hover:bg-blue-50 hover:border-blue-300 transition-colors"
                          onClick={() => {
                            // Navigate to project with task highlighted
                            const projectUrl = `/projects/${task.projectId}/tasks?highlight=${task.id}`;
                            window.location.href = projectUrl;
                          }}
                        >
                          {task.projectName}
                        </Badge>
                      </TableCell>
                    )}
                    <TableCell>
                      <Select
                        value={task.status || "todo"}
                        onValueChange={(value) =>
                          handleTaskUpdate(task.id, "status", value)
                        }
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue>
                            <Badge
                              className={getStatusColor(task.status || "todo")}
                            >
                              {task.status?.replace("_", " ") || "todo"}
                            </Badge>
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="todo">To Do</SelectItem>
                          <SelectItem value="in_progress">
                            In Progress
                          </SelectItem>
                          <SelectItem value="on_hold">On Hold</SelectItem>
                          <SelectItem value="completed">
                            <div className="flex items-center justify-between w-full">
                              <span>Completed</span>
                              {task.requiresCompletionComment && (
                                <div className="flex items-center gap-1 ml-2">
                                  <MessageSquare className="h-3 w-3 text-amber-500" />
                                  <span className="text-xs text-amber-600">
                                    *required
                                  </span>
                                </div>
                              )}
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={task.priority || "Medium"}
                        onValueChange={(value) =>
                          handleTaskUpdate(task.id, "priority", value)
                        }
                      >
                        <SelectTrigger className="w-24">
                          <SelectValue>
                            <Badge
                              className={getPriorityColor(
                                task.priority || "Medium"
                              )}
                            >
                              {task.priority || "Medium"}
                            </Badge>
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="High">High</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Low">Low</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={task.assigneeId?.toString() || "unassigned"}
                        onValueChange={(value) =>
                          handleTaskUpdate(
                            task.id,
                            "assigneeId",
                            value === "unassigned" ? null : parseInt(value)
                          )
                        }
                      >
                        <SelectTrigger className="w-40">
                          <SelectValue placeholder="Assign to...">
                            {assignee ? (
                              <div className="flex items-center gap-2">
                                <User className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm">{assignee.name}</span>
                              </div>
                            ) : (
                              <span className="text-sm text-muted-foreground">
                                Unassigned
                              </span>
                            )}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unassigned">Unassigned</SelectItem>
                          {users
                            .filter((u) => u.isActive)
                            .map((u) => (
                              <SelectItem key={u.id} value={u.id.toString()}>
                                {u.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <TimelineDisplay
                        task={task}
                        project={projects.find(p => p.id === task.projectId) || null}
                        businessSettings={businessSettings}
                      />
                    </TableCell>
                    {!hideAttachments && (
                      <TableCell>
                        {task.attachments && task.attachments.length > 0 && (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Paperclip className="h-3 w-3" />
                            <span>{task.attachments.length}</span>
                          </div>
                        )}
                      </TableCell>
                    )}
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {/* Direct Focus Mode button for in_progress tasks */}
                        {task.status === 'in_progress' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            onClick={() => {
                              setFocusTask(task);
                              setIsFocusModeOpen(true);
                            }}
                            data-testid={`focus-mode-button-${task.id}`}
                            title="Enter Focus Mode"
                          >
                            <Focus className="h-4 w-4" />
                          </Button>
                        )}
                        
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {task.status === 'in_progress' && (
                            <DropdownMenuItem
                              onClick={() => {
                                setFocusTask(task);
                                setIsFocusModeOpen(true);
                              }}
                              data-testid={`focus-mode-trigger-${task.id}`}
                            >
                              <Focus className="h-4 w-4 mr-2" />
                              Focus Mode
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => {
                              setViewingTask(task);
                              if (onTaskView) onTaskView(task);
                            }}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          {canExtendDueDate(task) && (
                            <DropdownMenuItem
                              onClick={() => {
                                setExtensionTask(task);
                                setExtensionData({
                                  newDueDate: "",
                                  reason: "",
                                  comment: "",
                                });
                                setIsExtensionDialogOpen(true);
                              }}
                            >
                              <CalendarPlus className="h-4 w-4 mr-2" />
                              Extend Due Date
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Task Details Dialog */}
      {viewingTask && (
        <Dialog open={!!viewingTask} onOpenChange={() => setViewingTask(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Task Details - #{viewingTask.id}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <h3 className="font-medium">{viewingTask.title}</h3>
                {viewingTask.description && (
                  <div className="mt-2 text-sm text-muted-foreground">
                    <MarkdownDisplay content={viewingTask.description} />
                  </div>
                )}
              </div>

              {/* Date Information */}
              <div className="grid grid-cols-2 gap-4">
                {viewingTask.startDate && (
                  <div>
                    <span className="text-sm font-medium">Start Date:</span>
                    <div className="ml-2 text-sm text-muted-foreground">
                      {format(new Date(viewingTask.startDate), "MMM d, yyyy h:mm a")}
                    </div>
                  </div>
                )}
                {viewingTask.dueDate && (
                  <div>
                    <span className="text-sm font-medium">Due Date:</span>
                    <div className="ml-2 text-sm text-muted-foreground">
                      {format(new Date(viewingTask.dueDate), "MMM d, yyyy h:mm a")}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-sm font-medium">Status:</span>
                  <Badge
                    className={`ml-2 ${getStatusColor(
                      viewingTask.status || "todo"
                    )}`}
                  >
                    {viewingTask.status?.replace("_", " ") || "todo"}
                  </Badge>
                </div>
                <div>
                  <span className="text-sm font-medium">Priority:</span>
                  <Badge
                    className={`ml-2 ${getPriorityColor(
                      viewingTask.priority || "Medium"
                    )}`}
                  >
                    {viewingTask.priority || "Medium"}
                  </Badge>
                </div>
              </div>

              {viewingTask.subtasks && viewingTask.subtasks.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Subtasks:</h4>
                  <ul className="list-disc list-inside space-y-1">
                    {viewingTask.subtasks.map((subtask, index) => (
                      <li key={index} className="text-sm text-muted-foreground">
                        {subtask}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {viewingTask.attachments &&
                viewingTask.attachments.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium mb-2">Attachments:</h4>
                    <div className="space-y-2">
                      {viewingTask.attachments.map((attachment, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-2 text-sm"
                        >
                          <Paperclip className="h-4 w-4 text-muted-foreground" />
                          <span>{attachment}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Due Date Extension Dialog */}
      <Dialog open={isExtensionDialogOpen} onOpenChange={setIsExtensionDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Extend Due Date</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {extensionTask && (
              <div className="bg-gray-50 p-3 rounded-md">
                <h4 className="font-medium">Task: {extensionTask.title}</h4>
                <p className="text-sm text-muted-foreground">
                  Current Due Date: {extensionTask.dueDate ? format(new Date(extensionTask.dueDate), "MMM d, yyyy 'at' h:mm a") : "None"}
                </p>
              </div>
            )}

            <div>
              <Label htmlFor="newDueDate">New Due Date (Required)</Label>
              <Input
                id="newDueDate"
                type="datetime-local"
                value={extensionData.newDueDate}
                onChange={(e) =>
                  setExtensionData((prev) => ({
                    ...prev,
                    newDueDate: e.target.value,
                  }))
                }
                className="mt-1"
                min={extensionTask?.dueDate ? new Date(new Date(extensionTask.dueDate).getTime() + 60000).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16)}
              />
            </div>

            <div>
              <Label htmlFor="extensionReason">Reason (Required)</Label>
              <Select
                value={extensionData.reason}
                onValueChange={(value) =>
                  setExtensionData((prev) => ({ ...prev, reason: value }))
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select a reason" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="resource_unavailable">Resource Unavailable</SelectItem>
                  <SelectItem value="scope_change">Scope Change</SelectItem>
                  <SelectItem value="external_dependency">External Dependency</SelectItem>
                  <SelectItem value="technical_complexity">Technical Complexity</SelectItem>
                  <SelectItem value="client_request">Client Request</SelectItem>
                  <SelectItem value="team_capacity">Team Capacity Issues</SelectItem>
                  <SelectItem value="unforeseen_circumstances">Unforeseen Circumstances</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="extensionComment">Detailed Comment (Required)</Label>
              <Textarea
                id="extensionComment"
                value={extensionData.comment}
                onChange={(e) =>
                  setExtensionData((prev) => ({
                    ...prev,
                    comment: e.target.value,
                  }))
                }
                placeholder="Please provide a detailed explanation for why the due date needs to be extended..."
                className="mt-1"
                rows={3}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsExtensionDialogOpen(false);
                setExtensionTask(null);
                setExtensionData({ newDueDate: "", reason: "", comment: "" });
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleExtendDueDate}
              disabled={extendDueDateMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700 text-white"
              data-testid="button-extend-due-date"
            >
              <CalendarPlus className="h-4 w-4 mr-2" />
              {extendDueDateMutation.isPending ? "Extending..." : "Extend Due Date"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Focus Mode Component */}
      <FocusMode
        task={focusTask as SharedTask | null}
        users={users as SharedUser[]}
        isOpen={isFocusModeOpen}
        onClose={() => {
          setIsFocusModeOpen(false);
          setFocusTask(null);
        }}
        onTaskView={onTaskView ? (task) => onTaskView(task as Task) : undefined}
      />
    </>
  );
}
