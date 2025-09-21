import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useRBAC } from "@/hooks/use-rbac";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextDisplay } from "@/components/ui/rich-text-display";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  Plus,
  Edit,
  Trash2,
  User,
  MoreVertical,
  ArrowLeft,
  CheckSquare,
  Search,
  SortAsc,
  SortDesc,
  Repeat,
  MessageSquare,
  ChevronDown,
  ChevronRight,
  List,
  LayoutGrid,
  BarChart3,
  Calendar,
  Clock,
  Paperclip,
  MoreHorizontal,
  Copy,
  FileText,
  Settings,
  GripVertical,
} from "lucide-react";
import { format, isAfter, isBefore, addDays, isToday, isPast } from "date-fns";
import { calculateBusinessDueDate } from "@shared/business-date-calculator";
import { KanbanBoard } from "@/components/KanbanBoard";
import { GanttChart } from "@/components/GanttChart";
import {
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  DragOverlay,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import type {
  Task,
  Project,
  ProjectTaskList,
  User as UserType,
  BusinessCalendarSettings,
} from "@shared/schema";

// Utility function to strip HTML tags and get plain text for compact displays
const stripHtmlTags = (html: string): string => {
  if (!html) return "";
  // Create a temporary div element to parse HTML
  const tempDiv = document.createElement("div");
  tempDiv.innerHTML = html;
  return tempDiv.textContent || tempDiv.innerText || "";
};

// Get timeline dates from task data (use stored dates if available, otherwise calculate)
const getTimelineDates = (
  task: Task,
  project: Project,
  businessSettings?: BusinessCalendarSettings
) => {
  // Priority: Use actual stored dates from task if available
  // Check both scheduledDate/dueDate (legacy) and startDate/dueDate (current)
  if ((task.scheduledDate || task.startDate) && task.dueDate) {
    // Return stored dates directly - they should already be in correct timezone
    return {
      scheduled: task.scheduledDate
        ? new Date(task.scheduledDate)
        : task.startDate
        ? new Date(task.startDate)
        : null,
      due: task.dueDate ? new Date(task.dueDate) : null,
      started: task.actualStartDate ? new Date(task.actualStartDate) : null,
      completed: task.completedDate ? new Date(task.completedDate) : null,
    };
  }

  // Fallback: Calculate if dates are not stored (legacy tasks)
  // Use task creation time instead of project start date for independent scheduling
  const taskCreationTime = task.createdAt
    ? new Date(task.createdAt)
    : new Date(); // Use current time as fallback
  const taskBusinessSettings = task.businessSettings || businessSettings;

  if (taskBusinessSettings && Object.keys(taskBusinessSettings).length > 0) {
    const startAfterDays = task.startAfter || 0;
    const scheduledDate =
      startAfterDays > 0
        ? calculateBusinessDueDate(
            taskCreationTime,
            startAfterDays,
            taskBusinessSettings as BusinessCalendarSettings
          )
        : taskCreationTime;

    const durationInDays = parseFloat(task.duration?.toString() || "1");
    const dueDate = calculateBusinessDueDate(
      scheduledDate,
      durationInDays,
      taskBusinessSettings as BusinessCalendarSettings
    );

    return {
      scheduled: scheduledDate,
      due: dueDate,
      started: task.actualStartDate ? new Date(task.actualStartDate) : null,
      completed: task.completedDate ? new Date(task.completedDate) : null,
    };
  } else {
    const startAfterDays = task.startAfter || 0;
    const scheduledDate = new Date(
      taskCreationTime.getTime() + startAfterDays * 24 * 60 * 60 * 1000
    );

    const durationInDays = parseFloat(task.duration?.toString() || "1");
    const dueDate = new Date(
      scheduledDate.getTime() + durationInDays * 24 * 60 * 60 * 1000
    );

    return {
      scheduled: scheduledDate,
      due: dueDate,
      started: task.actualStartDate ? new Date(task.actualStartDate) : null,
      completed: task.completedDate ? new Date(task.completedDate) : null,
    };
  }
};

// Get timeline status and colors
const getTimelineStatus = (dates: any, taskStatus: string) => {
  const now = new Date();

  if (taskStatus === "completed" && dates.completed) {
    // Green if completed before or on due date, red if after
    if (dates.due && isBefore(dates.completed, dates.due)) {
      return {
        status: "completed-early",
        color: "text-green-600",
        bgColor: "bg-green-50",
      };
    } else if (dates.due && isAfter(dates.completed, dates.due)) {
      return {
        status: "completed-late",
        color: "text-red-600",
        bgColor: "bg-red-50",
      };
    }
    return {
      status: "completed",
      color: "text-green-600",
      bgColor: "bg-green-50",
    };
  }

  if (taskStatus === "in_progress") {
    // Red if overdue
    if (dates.due && isPast(dates.due)) {
      return {
        status: "overdue",
        color: "text-red-600",
        bgColor: "bg-red-50",
      };
    }
    // Orange if due today
    if (dates.due && isToday(dates.due)) {
      return {
        status: "due-today",
        color: "text-orange-600",
        bgColor: "bg-orange-50",
      };
    }
    // Default plain color for in progress
    return {
      status: "in-progress",
      color: "text-gray-600",
      bgColor: "bg-gray-50",
    };
  }

  if (taskStatus === "todo") {
    // Red if overdue
    if (dates.due && isPast(dates.due)) {
      return {
        status: "overdue",
        color: "text-red-600",
        bgColor: "bg-red-50",
      };
    }
    // Orange if due today
    if (dates.due && isToday(dates.due)) {
      return {
        status: "due-today",
        color: "text-orange-600",
        bgColor: "bg-orange-50",
      };
    }
    // Default plain color for future tasks
    return {
      status: "scheduled",
      color: "text-gray-600",
      bgColor: "bg-gray-50",
    };
  }

  return {
    status: "unknown",
    color: "text-gray-600",
    bgColor: "bg-gray-50",
  };
};

// Get node colors based on performance timing
const getNodePerformanceColor = (nodeType: string, task: Task, dates: any) => {
  const now = new Date();

  switch (nodeType) {
    case "scheduled":
      // Orange if scheduled today, otherwise gray
      if (dates.scheduled && isToday(dates.scheduled)) {
        return {
          bg: "bg-orange-500",
          border: "border-orange-500",
          text: "text-orange-600",
        };
      }
      return {
        bg: "bg-gray-500",
        border: "border-gray-500",
        text: "text-gray-600",
      };

    case "started":
      if (dates.started && dates.scheduled) {
        // Green if started before or on scheduled date, red if after
        const startedBeforeScheduled =
          isBefore(dates.started, dates.scheduled) ||
          Math.abs(dates.started.getTime() - dates.scheduled.getTime()) < 60000; // Within 1 minute tolerance
        return startedBeforeScheduled
          ? {
              bg: "bg-green-500",
              border: "border-green-500",
              text: "text-green-600",
            }
          : {
              bg: "bg-red-500",
              border: "border-red-500",
              text: "text-red-600",
            };
      }
      return {
        bg: "bg-blue-500",
        border: "border-blue-500",
        text: "text-blue-600",
      };

    case "due":
      // Orange if due today, otherwise gray (keep rest of functionality same)
      if (dates.due && isToday(dates.due)) {
        return {
          bg: "bg-orange-500",
          border: "border-orange-500",
          text: "text-orange-600",
        };
      } else if (task.status === "completed") {
        return {
          bg: "bg-green-500",
          border: "border-green-500",
          text: "text-green-600",
        };
      } else if (dates.due && isPast(dates.due)) {
        return {
          bg: "bg-red-500",
          border: "border-red-500",
          text: "text-red-600",
        };
      }
      return {
        bg: "bg-gray-500",
        border: "border-gray-500",
        text: "text-gray-600",
      };

    case "completed":
      if (dates.completed && dates.due) {
        // Green if completed before due date, red if after
        const completedBeforeDue = isBefore(dates.completed, dates.due);
        return completedBeforeDue
          ? {
              bg: "bg-green-500",
              border: "border-green-500",
              text: "text-green-600",
            }
          : {
              bg: "bg-red-500",
              border: "border-red-500",
              text: "text-red-600",
            };
      }
      return {
        bg: "bg-green-500",
        border: "border-green-500",
        text: "text-green-600",
      };

    default:
      return {
        bg: "bg-gray-500",
        border: "border-gray-500",
        text: "text-gray-600",
      };
  }
};

// Horizontal Timeline display component
const TimelineDisplay = ({
  task,
  project,
  businessSettings,
}: {
  task: Task;
  project: Project | null;
  businessSettings?: any;
}) => {
  if (!project)
    return (
      <span className="text-sm text-muted-foreground">No project data</span>
    );

  const dates = getTimelineDates(task, project, businessSettings);
  const currentStatus = task.status || "todo";

  // Define timeline nodes with their status progression
  const timelineNodes = [
    {
      key: "scheduled",
      label: "Scheduled",
      date: dates.scheduled,
      isActive: true, // Always show scheduled
      isPassed: currentStatus !== "todo",
      isCurrent: false,
    },
    {
      key: "started",
      label: "Started",
      date: dates.started,
      isActive:
        currentStatus === "in_progress" ||
        currentStatus === "completed" ||
        currentStatus === "on_hold",
      isPassed: currentStatus === "completed",
      isCurrent: currentStatus === "in_progress" || currentStatus === "on_hold",
    },
    {
      key: "due",
      label: "Due",
      date: dates.due,
      isActive: true, // Always show due date
      isPassed: currentStatus === "completed",
      isCurrent: false,
      isOverdue: isPast(dates.due) && currentStatus !== "completed",
    },
    {
      key: "completed",
      label: "Completed",
      date: dates.completed,
      isActive: currentStatus === "completed",
      isPassed: false,
      isCurrent: currentStatus === "completed",
    },
  ];

  return (
    <div className="p-2 min-w-[300px]">
      {/* Timeline Line with Nodes */}
      <div className="relative">
        {/* Base horizontal line - positioned to connect node centers */}
        <div
          className="absolute top-3 h-0.5 bg-gray-300"
          style={{
            left: `calc(${100 / (timelineNodes.length - 1) / 2}% - 4px)`,
            width: `calc(${100 - 100 / (timelineNodes.length - 1)}% + 8px)`,
          }}
        ></div>

        {/* Timeline nodes */}
        <div className="flex justify-between relative">
          {timelineNodes.map((node, index) => {
            const colors = node.isActive
              ? getNodePerformanceColor(node.key, task, dates)
              : {
                  bg: "bg-gray-50",
                  border: "border-gray-200",
                  text: "text-gray-400",
                };

            return (
              <div
                key={node.key}
                className="flex flex-col items-center relative z-10"
              >
                {/* Node circle with performance-based colors */}
                <div
                  className={`
                  w-6 h-6 rounded-full border-2 transition-all
                  ${colors.bg} ${colors.border}
                `}
                ></div>

                {/* Node label */}
                <div
                  className={`
                  mt-1 text-xs font-medium text-center
                  ${node.isActive ? colors.text : "text-gray-400"}
                `}
                >
                  {node.label}
                </div>

                {/* Date/time display */}
                <div
                  className={`
                  mt-0.5 text-xs text-center w-18
                  ${
                    node.isActive
                      ? `${colors.text} font-medium`
                      : "text-gray-400"
                  }
                `}
                >
                  {node.date ? (
                    <>
                      <div>{format(node.date, "MMM d")}</div>
                      <div>{format(node.date, "h:mm a")}</div>
                    </>
                  ) : (
                    <div>NA</div>
                  )}
                </div>

                {/* Overdue indicator */}
                {node.isOverdue && (
                  <div className="mt-1 text-xs bg-red-100 text-red-700 px-1 py-0.5 rounded">
                    OVERDUE
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// RichTextDisplay component is imported from @/components/ui/rich-text-display

// Helper component for completed select item in project task table (always enabled)
const CompletedSelectItem = ({ task }: { task: Task }) => {
  return (
    <SelectItem value="completed">
      <div className="flex items-center justify-between w-full">
        <span>Completed</span>
        {task.requiresCompletionComment && (
          <div className="flex items-center gap-1 ml-2">
            <MessageSquare className="h-3 w-3 text-amber-500" />
            <span className="text-xs text-amber-600">*required</span>
          </div>
        )}
      </div>
    </SelectItem>
  );
};

interface ProjectTasksProps {
  projectId: string;
}

type SortField =
  | "id"
  | "title"
  | "status"
  | "priority"
  | "dueDate"
  | "assignee"
  | "scheduledDate";
type SortDirection = "asc" | "desc";

export default function ProjectTasks({ projectId }: ProjectTasksProps) {
  const { user } = useAuth();
  const { canCreateResource, userRole } = useRBAC();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Task list mutations
  const createTaskListMutation = useMutation({
    mutationFn: async (data: {
      name: string;
      description?: string;
      projectId: number;
    }) => {
      return apiRequest("POST", "/api/project-task-lists", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/projects", projectIdNum, "task-lists"],
      });
      setShowTaskListDialog(false);
      setEditingTaskList(null);
      toast({ title: "Task list created successfully" });
    },
    onError: () => {
      toast({ title: "Failed to create task list", variant: "destructive" });
    },
  });

  const updateTaskListMutation = useMutation({
    mutationFn: async (data: {
      id: number;
      name: string;
      description?: string;
    }) => {
      return apiRequest("PUT", `/api/project-task-lists/${data.id}`, {
        name: data.name,
        description: data.description,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/projects", projectIdNum, "task-lists"],
      });
      setShowTaskListDialog(false);
      setEditingTaskList(null);
      toast({ title: "Task list updated successfully" });
    },
    onError: () => {
      toast({ title: "Failed to update task list", variant: "destructive" });
    },
  });

  const deleteTaskListMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/project-task-lists/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/projects", projectIdNum, "task-lists"],
      });
      toast({ title: "Task list deleted successfully" });
    },
    onError: () => {
      toast({ title: "Failed to delete task list", variant: "destructive" });
    },
  });
  const [, setLocation] = useLocation();

  // Filters and sorting
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("todo_in_progress");
  const [priorityFilter, setPriorityFilter] = useState<string>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");

  // View mode state
  const [viewMode, setViewMode] = useState<"table" | "kanban" | "gantt">(
    "table"
  );
  const [sortField, setSortField] = useState<SortField>("id");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  // Collapsible task lists state - all expanded by default so users can see dropdowns
  const [collapsedLists, setCollapsedLists] = useState<Set<string>>(new Set());

  // Dialog states
  const [showAssigneeDialog, setShowAssigneeDialog] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState<{
    taskId: number;
    status: string;
  } | null>(null);
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [pendingCompletionTask, setPendingCompletionTask] =
    useState<Task | null>(null);
  const [showTaskListDialog, setShowTaskListDialog] = useState(false);
  const [editingTaskList, setEditingTaskList] =
    useState<ProjectTaskList | null>(null);

  // No form states needed - using dedicated form pages

  const projectIdNum = parseInt(projectId);

  // Queries
  const { data: project } = useQuery({
    queryKey: ["/api/projects", projectIdNum],
    enabled: !!projectIdNum,
  }) as { data: Project | null };

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ["/api/projects", projectIdNum, "tasks"],
    enabled: !!projectIdNum,
  }) as { data: Task[]; isLoading: boolean };

  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
  }) as { data: UserType[] };

  const { data: businessSettings } = useQuery({
    queryKey: ["/api/business-calendar-settings"],
  });

  // Fetch project task lists
  const { data: projectTaskLists = [] } = useQuery({
    queryKey: ["/api/projects", projectIdNum, "task-lists"],
    enabled: !!projectIdNum,
  }) as { data: ProjectTaskList[] };

  // Compute unique task lists and initialize collapsed state directly
  const uniqueTaskLists = useMemo(() => {
    if (tasks.length === 0) return [];
    return Array.from(
      new Set(tasks.map((task: Task) => task.taskListName || "Default"))
    );
  }, [tasks]);

  // Initialize collapsed lists with useMemo - no useEffect needed
  const initialCollapsedLists = useMemo(() => {
    if (uniqueTaskLists.length <= 1) return new Set<string>();
    // Keep first list expanded, collapse the rest
    return new Set(uniqueTaskLists.slice(1));
  }, [uniqueTaskLists.join(",")]);

  // Only use initialCollapsedLists if collapsedLists hasn't been manually changed
  const [hasManuallyChanged, setHasManuallyChanged] = useState(false);
  const currentCollapsedLists = hasManuallyChanged
    ? collapsedLists
    : initialCollapsedLists;

  // Group tasks by Task List
  const tasksByList = useMemo(() => {
    const grouped: { [key: string]: Task[] } = {};

    tasks.forEach((task: Task) => {
      const listName = task.taskListName || "General Tasks";
      if (!grouped[listName]) {
        grouped[listName] = [];
      }
      grouped[listName].push(task);
    });

    return grouped;
  }, [tasks]);

  // Helper function to get due date status (moved up for availability)
  const getDueDateStatus = (dueDate: string | null | undefined) => {
    if (!dueDate) return null;

    // Convert to Indian Standard Time for comparison
    const due = new Date(dueDate);
    const nowIST = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
    );

    // Calculate difference in milliseconds
    const timeDiff = due.getTime() - nowIST.getTime();
    const daysDiff = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
    const hoursDiff = Math.floor(Math.abs(timeDiff) / (1000 * 60 * 60));
    const minutesDiff = Math.floor(Math.abs(timeDiff) / (1000 * 60));

    if (timeDiff < 0) {
      // Overdue - calculate how long
      if (daysDiff < -1) {
        return { status: "overdue", overdue: `${Math.abs(daysDiff)} days` };
      } else if (hoursDiff >= 1) {
        return { status: "overdue", overdue: `${hoursDiff} hours` };
      } else {
        return { status: "overdue", overdue: `${minutesDiff} minutes` };
      }
    }

    if (daysDiff === 0) return { status: "due-today", overdue: null };
    if (daysDiff <= 3) return { status: "due-soon", overdue: null };
    return { status: "normal", overdue: null };
  };

  // Filter and sort tasks
  const filteredAndSortedTasks = useMemo(() => {
    let filtered = tasks.filter((task: Task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (task.description || "")
          .toLowerCase()
          .includes(searchTerm.toLowerCase());

      // Handle status filters with overdue combinations
      let matchesStatus = true;
      const dueDateInfo = getDueDateStatus(task.dueDate);
      const isOverdue = dueDateInfo?.status === "overdue";

      if (statusFilter === "open") {
        matchesStatus = task.status === "todo";
      } else if (statusFilter === "todo_in_progress") {
        matchesStatus = task.status === "todo" || task.status === "in_progress";
      } else if (statusFilter === "todo_overdue") {
        matchesStatus = task.status === "todo" && isOverdue;
      } else if (statusFilter === "in_progress_overdue") {
        matchesStatus = task.status === "in_progress" && isOverdue;
      } else if (statusFilter === "completed_overdue") {
        matchesStatus = task.status === "completed" && isOverdue;
      } else if (statusFilter !== "all") {
        matchesStatus = task.status === statusFilter;
      }

      const matchesPriority =
        priorityFilter === "all" || task.priority === priorityFilter;
      const matchesAssignee =
        assigneeFilter === "all" ||
        (assigneeFilter === "general-tasks" && !task.assigneeId) ||
        (assigneeFilter === "me" && task.assigneeId === user?.id) ||
        task.assigneeId?.toString() === assigneeFilter;

      return (
        matchesSearch && matchesStatus && matchesPriority && matchesAssignee
      );
    });

    // Sort tasks
    filtered.sort((a: Task, b: Task) => {
      let comparison = 0;

      switch (sortField) {
        case "id":
          comparison = a.id - b.id;
          break;
        case "title":
          comparison = a.title.localeCompare(b.title);
          break;
        case "status":
          comparison = (a.status || "").localeCompare(b.status || "");
          break;
        case "priority":
          const priorityOrder = { Low: 1, Medium: 2, High: 3 };
          comparison =
            (priorityOrder[a.priority as keyof typeof priorityOrder] || 2) -
            (priorityOrder[b.priority as keyof typeof priorityOrder] || 2);
          break;
        case "dueDate":
          const aDate = a.dueDate ? new Date(a.dueDate) : new Date(0);
          const bDate = b.dueDate ? new Date(b.dueDate) : new Date(0);
          comparison = aDate.getTime() - bDate.getTime();
          break;
        case "assignee":
          const aAssignee =
            users.find((u: UserType) => u.id === a.assigneeId)?.name || "";
          const bAssignee =
            users.find((u: UserType) => u.id === b.assigneeId)?.name || "";
          comparison = aAssignee.localeCompare(bAssignee);
          break;
      }

      return sortDirection === "asc" ? comparison : -comparison;
    });

    return filtered;
  }, [
    tasks,
    searchTerm,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    sortField,
    sortDirection,
    users,
  ]);

  // Group filtered tasks by Task List (preserving order)
  const filteredTasksByList = useMemo(() => {
    const grouped: { [key: string]: Task[] } = {};

    // Preserve exact order when grouping
    filteredAndSortedTasks.forEach((task: Task) => {
      const listName = task.taskListName || "General Tasks";
      if (!grouped[listName]) {
        grouped[listName] = [];
      }
      grouped[listName].push(task);
    });

    return grouped;
  }, [filteredAndSortedTasks]);

  // Mutations
  // Task creation and editing handled by dedicated form pages - mutations removed

  const updateTaskMutation = useMutation({
    mutationFn: ({ taskId, taskData }: { taskId: number; taskData: any }) =>
      apiRequest("PUT", `/api/tasks/${taskId}`, taskData),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/projects", projectIdNum, "tasks"],
      });
      toast({
        title: "Task updated successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to update task",
        description: error?.message || "Unknown error",
        variant: "destructive",
      });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: number) =>
      apiRequest("DELETE", `/api/projects/${projectIdNum}/tasks/${taskId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/projects", projectIdNum, "tasks"],
      });
      toast({
        title: "Task deleted successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: () => {
      toast({ title: "Failed to delete task", variant: "destructive" });
    },
  });

  const createRecurringTaskMutation = useMutation({
    mutationFn: (taskId: number) =>
      apiRequest("POST", `/api/tasks/${taskId}/recur`),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/projects", projectIdNum, "tasks"],
      });
      toast({
        title: "Recurring task created successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Failed to create recurring task",
        description:
          error?.message || "Task may not be eligible for recurrence",
        variant: "destructive",
      });
    },
  });

  // Handlers
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const toggleTaskList = (listName: string) => {
    setHasManuallyChanged(true);
    const newCollapsed = new Set(currentCollapsedLists);
    if (newCollapsed.has(listName)) {
      newCollapsed.delete(listName);
    } else {
      newCollapsed.add(listName);
    }
    setCollapsedLists(newCollapsed);
  };

  // Task creation and editing handled by dedicated form pages

  const handleDeleteTask = (taskId: number) => {
    if (confirm("Are you sure you want to delete this task?")) {
      deleteTaskMutation.mutate(taskId);
    }
  };

  const handleCreateRecurringTask = (taskId: number) => {
    createRecurringTaskMutation.mutate(taskId);
  };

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

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-800 border border-red-300 font-bold shadow-sm";
      case "Medium":
        return "bg-yellow-100 text-yellow-800 border border-yellow-300 font-medium shadow-sm";
      case "Low":
        return "bg-blue-100 text-blue-800 border border-blue-300 font-medium shadow-sm";
      default:
        return "bg-gray-100 text-gray-800 border border-gray-300 font-medium shadow-sm";
    }
  };

  const handleEditTask = (task: Task) => {
    setLocation(`/projects/${projectIdNum}/tasks/${task.id}/edit`);
  };

  // Handle quick status change
  const handleQuickStatusChange = async (taskId: number, newStatus: string) => {
    const task = tasks.find((t: Task) => t.id === taskId);
    if (!task) return;

    // Check if task is unassigned and needs assignee for active statuses (not on_hold)
    if (
      !task.assigneeId &&
      (newStatus === "in_progress" || newStatus === "completed")
    ) {
      setPendingStatusChange({ taskId, status: newStatus });
      setShowAssigneeDialog(true);
      return;
    }

    // Show confirmation dialog for completion (only if task is assigned)
    if (newStatus === "completed") {
      setPendingCompletionTask(task);
      setShowCompletionDialog(true);
      return;
    }

    // Prepare task data with automatic timeline date setting
    const taskData: any = { ...task, status: newStatus };
    const nowIST = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
    );

    // Set actualStartDate when status changes from 'todo' to any active status
    if (
      task.status === "todo" &&
      (newStatus === "in_progress" || newStatus === "completed") &&
      !task.actualStartDate
    ) {
      taskData.actualStartDate = nowIST.toISOString();
    }

    // Set completedDate when status changes to 'completed'
    if (newStatus === "completed" && !task.completedDate) {
      taskData.completedDate = nowIST.toISOString();
      // If going directly from todo to completed, also set actualStartDate
      if (task.status === "todo" && !task.actualStartDate) {
        taskData.actualStartDate = nowIST.toISOString();
      }
    }

    // Calculate and set scheduledDate using business calendar if not already set
    if (!task.scheduledDate && project && businessSettings) {
      const projectStart = project.startDate
        ? new Date(project.startDate)
        : new Date();
      const taskBusinessSettings = task.businessSettings || businessSettings;

      if (taskBusinessSettings && task.startAfter) {
        const scheduledDate = calculateBusinessDueDate(
          projectStart,
          task.startAfter,
          taskBusinessSettings
        );
        taskData.scheduledDate = scheduledDate.toISOString();
      } else {
        const scheduledDate = addDays(projectStart, task.startAfter || 0);
        taskData.scheduledDate = scheduledDate.toISOString();
      }
    }

    // Legacy startDate/dueDate for backwards compatibility
    if (
      task.status === "todo" &&
      (newStatus === "in_progress" || newStatus === "completed") &&
      !task.startDate
    ) {
      taskData.startDate = nowIST.toISOString();
    }

    updateTaskMutation.mutate({
      taskId,
      taskData,
    });

    // Note: Recurring task creation is now handled automatically by the backend
    // when status is changed to "completed" for recurring tasks with createNextAfterClosing=true
  };

  // Handle assignee selection in dialog
  const handleAssigneeSelection = (assigneeId: number) => {
    if (!pendingStatusChange) return;

    const task = tasks.find((t: Task) => t.id === pendingStatusChange.taskId);
    if (!task) return;

    // Prepare task data with both assignee and status change
    const taskData = {
      ...task,
      assigneeId: assigneeId,
      status: pendingStatusChange.status,
    };

    const nowIST = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
    );

    // Set timeline dates based on status change
    if (
      task.status === "todo" &&
      (pendingStatusChange.status === "in_progress" ||
        pendingStatusChange.status === "completed") &&
      !task.actualStartDate
    ) {
      taskData.actualStartDate = nowIST.toISOString();
    }

    if (pendingStatusChange.status === "completed" && !task.completedDate) {
      taskData.completedDate = nowIST.toISOString();
      if (task.status === "todo" && !task.actualStartDate) {
        taskData.actualStartDate = nowIST.toISOString();
      }
    }

    // Calculate scheduledDate if not set
    if (!task.scheduledDate && project) {
      const projectStart = project.startDate
        ? new Date(project.startDate)
        : new Date();
      const scheduledDate = addDays(projectStart, task.startAfter || 0);
      taskData.scheduledDate = scheduledDate.toISOString();
    }

    // Legacy dates for backwards compatibility
    if (
      task.status === "todo" &&
      (pendingStatusChange.status === "in_progress" ||
        pendingStatusChange.status === "completed") &&
      !task.startDate
    ) {
      taskData.startDate = nowIST.toISOString();
    }

    // If status is completion, show confirmation dialog after assignment
    if (pendingStatusChange.status === "completed") {
      // First update assignee only
      updateTaskMutation.mutate({
        taskId: pendingStatusChange.taskId,
        taskData: { ...task, assigneeId: assigneeId },
      });

      // Close assignee dialog and show completion confirmation
      setShowAssigneeDialog(false);
      const updatedTask = { ...task, assigneeId };
      setPendingCompletionTask(updatedTask);
      setShowCompletionDialog(true);
      setPendingStatusChange(null);
    } else {
      // For non-completion status changes, update both assignee and status
      updateTaskMutation.mutate({
        taskId: pendingStatusChange.taskId,
        taskData,
      });

      // Close assignee dialog
      setShowAssigneeDialog(false);
      setPendingStatusChange(null);
    }
  };

  const handleTaskAssignment = (taskId: number, assigneeId: number) => {
    const task = tasks.find((t: Task) => t.id === taskId);
    if (!task) return;

    // Check RBAC - user can only assign to themselves if they're a Member
    const canAssign =
      user?.role === "admin" ||
      user?.role === "manager" ||
      (user?.role === "member" && assigneeId === user?.id);

    if (!canAssign) {
      toast({
        title: "Permission Denied",
        description: "You can only assign tasks to yourself.",
        variant: "destructive",
      });
      return;
    }

    updateTaskMutation.mutate({
      taskId,
      taskData: { ...task, assigneeId },
    });
  };

  // Handle completion confirmation
  const handleCompletionConfirm = async () => {
    if (!pendingCompletionTask) return;

    // Check if task requires comment
    if (pendingCompletionTask.requiresCompletionComment) {
      try {
        const response = await apiRequest(
          "GET",
          `/api/tasks/${pendingCompletionTask.id}/comments`
        );
        const comments = await response.json();
        if (!comments || comments.length === 0) {
          setShowCompletionDialog(false);
          setPendingCompletionTask(null);
          // Redirect to task detail page
          setLocation(`/tasks/${pendingCompletionTask.id}`);
          return;
        }
      } catch (error) {
        toast({
          title: "Error checking comments",
          variant: "destructive",
        });
        setShowCompletionDialog(false);
        setPendingCompletionTask(null);
        return;
      }
    }

    // Proceed with completion
    const taskData = { ...pendingCompletionTask, status: "completed" };
    const nowIST = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
    );

    // Set timeline dates
    if (!pendingCompletionTask.completedDate) {
      taskData.completedDate = nowIST.toISOString();
    }

    if (
      pendingCompletionTask.status === "todo" &&
      !pendingCompletionTask.actualStartDate
    ) {
      taskData.actualStartDate = nowIST.toISOString();
    }

    // Calculate scheduledDate if not set
    if (!pendingCompletionTask.scheduledDate && project) {
      const projectStart = project.startDate
        ? new Date(project.startDate)
        : new Date();
      const scheduledDate = addDays(
        projectStart,
        pendingCompletionTask.startAfter || 0
      );
      taskData.scheduledDate = scheduledDate.toISOString();
    }

    // Legacy dates for backwards compatibility
    if (
      pendingCompletionTask.status === "todo" &&
      !pendingCompletionTask.startDate
    ) {
      taskData.startDate = nowIST.toISOString();
    }

    updateTaskMutation.mutate({
      taskId: pendingCompletionTask.id,
      taskData,
    });

    setShowCompletionDialog(false);
    setPendingCompletionTask(null);
  };

  const handleCompletionCancel = () => {
    setShowCompletionDialog(false);
    setPendingCompletionTask(null);
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortDirection === "asc" ? (
      <SortAsc className="h-4 w-4" />
    ) : (
      <SortDesc className="h-4 w-4" />
    );
  };

  // Helper function to get status breakdown for a list
  const getListStatusBreakdown = (listTasks: Task[]) => {
    const breakdown = {
      todo: 0,
      in_progress: 0,
      completed: 0,
      on_hold: 0,
      overdue: 0,
      total: listTasks.length,
    };

    listTasks.forEach((task) => {
      if (task.status === "todo") {
        // Check if it's overdue
        const dueDateInfo = getDueDateStatus(task.dueDate);
        if (dueDateInfo?.status === "overdue") {
          breakdown.overdue++;
        } else {
          breakdown.todo++;
        }
      } else if (task.status === "in_progress") {
        breakdown.in_progress++;
      } else if (task.status === "completed") {
        breakdown.completed++;
      } else if (task.status === "on_hold") {
        breakdown.on_hold++;
      }
    });

    return breakdown;
  };

  // Check if any task lists are expanded (not collapsed)
  const hasExpandedLists = useMemo(() => {
    const uniqueLists = Array.from(
      new Set(tasks.map((task: Task) => task.taskListName || "Default"))
    );
    return uniqueLists.some((listName) => !currentCollapsedLists.has(listName));
  }, [tasks, currentCollapsedLists]);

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
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center space-x-2 md:space-x-4 min-w-0 flex-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setLocation("/projects")}
            className="flex-shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl md:text-2xl font-bold truncate">
              {project && project.name}
            </h1>
          </div>
        </div>

        {(canCreateResource("tasks") || userRole === "member") && (
          <Button
            onClick={() => {
              setLocation(`/projects/${projectIdNum}/tasks/new`);
            }}
            className="flex-shrink-0"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Task
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-3 h-4 w-2 text-muted-foreground" />
              <Input
                placeholder="Search tasks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Status Filter Dropdown */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[250px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todo_in_progress">
                  To Do and In Progress
                </SelectItem>
                <SelectItem value="all">All Tasks</SelectItem>
                <SelectItem value="open">Todo</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="on_hold">On Hold</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="todo_overdue">Todo and Overdue</SelectItem>
                <SelectItem value="in_progress_overdue">
                  In Progress and Overdue
                </SelectItem>
                <SelectItem value="completed_overdue">
                  Completed and Overdue
                </SelectItem>
              </SelectContent>
            </Select>

            {/* Assignee Filter */}
            <Select value={assigneeFilter} onValueChange={setAssigneeFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Assignee" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Assignees</SelectItem>
                <SelectItem value="general-tasks">Unassigned</SelectItem>
                <SelectItem value="me">My Tasks</SelectItem>
                {users.map((u: UserType) => (
                  <SelectItem key={u.id} value={u.id.toString()}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Priority Filter */}
            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-[120px]">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Low">Low</SelectItem>
              </SelectContent>
            </Select>

            {/* View Mode Selector */}
            <div className="flex items-center gap-1 border rounded-md p-1">
              <Button
                variant={viewMode === "table" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("table")}
                className="h-8 px-2"
                title="Table View"
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "kanban" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("kanban")}
                className="h-8 px-2"
                title="Kanban Board"
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === "gantt" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("gantt")}
                className="h-8 px-2"
                title="Gantt Chart"
              >
                <BarChart3 className="h-4 w-4" />
              </Button>
            </div>

            {/* Task Count */}
            <div className="text-sm text-muted-foreground whitespace-nowrap">
              {filteredAndSortedTasks.length} of {tasks.length} tasks
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Conditional View Rendering */}
      {viewMode === "table" && (
        <Card>
          <CardContent className="p-0">
            <Table>
              {hasExpandedLists && (
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12"></TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/50 w-16 text-center"
                      onClick={() => handleSort("id")}
                    >
                      <div className="flex items-center justify-center gap-1">
                        ID
                        <SortIcon field="id" />
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/50 w-48 text-center"
                      onClick={() => handleSort("title")}
                    >
                      <div className="flex items-center justify-center gap-1">
                        Title
                        <SortIcon field="title" />
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/50 w-32 text-center"
                      onClick={() => handleSort("status")}
                    >
                      <div className="flex items-center justify-center gap-1">
                        Status
                        <SortIcon field="status" />
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/50 w-24 text-center"
                      onClick={() => handleSort("priority")}
                    >
                      <div className="flex items-center justify-center gap-1">
                        Priority
                        <SortIcon field="priority" />
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/50 w-32 text-center"
                      onClick={() => handleSort("assignee")}
                    >
                      <div className="flex items-center justify-center gap-1">
                        Assignee
                        <SortIcon field="assignee" />
                      </div>
                    </TableHead>
                    <TableHead
                      className="cursor-pointer hover:bg-muted/50 text-center"
                      onClick={() => handleSort("scheduledDate")}
                    >
                      <div className="flex items-center justify-center gap-1">
                        Timeline
                        <SortIcon field="scheduledDate" />
                      </div>
                    </TableHead>
                    <TableHead className="w-24 text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
              )}
              <TableBody>
                {Object.entries(filteredTasksByList).length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={8}
                      className="h-32 text-center text-muted-foreground"
                    >
                      {tasks.length === 0
                        ? "No tasks found"
                        : "No tasks match your filters"}
                    </TableCell>
                  </TableRow>
                ) : (
                  Object.entries(filteredTasksByList).map(
                    ([listName, listTasks]) => (
                      <React.Fragment key={listName}>
                        {/* Task List Header Row */}
                        <TableRow
                          className="bg-muted/30 hover:bg-muted/50 cursor-pointer border-b-2"
                          onClick={() => toggleTaskList(listName)}
                        >
                          <TableCell className="font-semibold">
                            {currentCollapsedLists.has(listName) ? (
                              <ChevronRight className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </TableCell>
                          <TableCell colSpan={7} className="font-semibold">
                            <div className="flex items-center justify-between w-full">
                              <div className="flex items-center gap-2">
                                <CheckSquare className="h-4 w-4" />
                                {listName}
                              </div>
                              <div className="flex items-center gap-2">
                                {(() => {
                                  const breakdown =
                                    getListStatusBreakdown(listTasks);
                                  return (
                                    <>
                                      {breakdown.todo > 0 && (
                                        <Badge
                                          variant="outline"
                                          className="text-xs bg-blue-50 text-blue-700"
                                        >
                                          Todo: {breakdown.todo}
                                        </Badge>
                                      )}
                                      {breakdown.in_progress > 0 && (
                                        <Badge
                                          variant="outline"
                                          className="text-xs bg-blue-50 text-blue-700"
                                        >
                                          In Progress: {breakdown.in_progress}
                                        </Badge>
                                      )}
                                      {breakdown.completed > 0 && (
                                        <Badge
                                          variant="outline"
                                          className="text-xs bg-green-50 text-green-700"
                                        >
                                          Completed: {breakdown.completed}
                                        </Badge>
                                      )}
                                      {breakdown.on_hold > 0 && (
                                        <Badge
                                          variant="outline"
                                          className="text-xs bg-orange-50 text-orange-700"
                                        >
                                          On Hold: {breakdown.on_hold}
                                        </Badge>
                                      )}
                                      {breakdown.overdue > 0 && (
                                        <Badge
                                          variant="outline"
                                          className="text-xs bg-red-50 text-red-700"
                                        >
                                          Overdue: {breakdown.overdue}
                                        </Badge>
                                      )}
                                      <Badge
                                        variant="secondary"
                                        className="text-xs"
                                      >
                                        Total: {breakdown.total}
                                      </Badge>
                                    </>
                                  );
                                })()}
                                {/* Task List Management Buttons */}
                                {(() => {
                                  const projectTaskList = projectTaskLists.find(
                                    (ptl) => ptl.name === listName
                                  );
                                  return (
                                    <div className="flex items-center gap-1">
                                      {projectTaskList &&
                                        (user?.role === "admin" ||
                                          user?.role === "manager") && (
                                          <>
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              className="h-6 w-6 p-0"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setEditingTaskList(
                                                  projectTaskList
                                                );
                                                setShowTaskListDialog(true);
                                              }}
                                            >
                                              <Edit className="h-3 w-3" />
                                            </Button>
                                            <Button
                                              size="sm"
                                              variant="ghost"
                                              className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                if (
                                                  confirm(
                                                    `Are you sure you want to delete the task list "${listName}"?`
                                                  )
                                                ) {
                                                  deleteTaskListMutation.mutate(
                                                    projectTaskList.id
                                                  );
                                                }
                                              }}
                                            >
                                              <Trash2 className="h-3 w-3" />
                                            </Button>
                                          </>
                                        )}
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-6 px-2 text-xs"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setLocation(
                                            `/projects/${projectIdNum}/tasks/new?taskListName=${encodeURIComponent(
                                              listName
                                            )}`
                                          );
                                        }}
                                      >
                                        <Plus className="h-3 w-3 mr-1" />
                                        Add Task
                                      </Button>
                                    </div>
                                  );
                                })()}
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>

                        {/* Task Rows (only show if not collapsed) */}
                        {!currentCollapsedLists.has(listName) &&
                          listTasks.map((task: Task) => {
                            const assignee = users.find(
                              (u: UserType) => u.id === task.assigneeId
                            );
                            const dueDateInfo = getDueDateStatus(task.dueDate);

                            return (
                              <TableRow
                                key={task.id}
                                className="hover:bg-muted/30"
                              >
                                <TableCell></TableCell>
                                <TableCell className="font-mono text-sm">
                                  <span
                                    className="text-blue-600 hover:underline cursor-pointer"
                                    onClick={() =>
                                      setLocation(`/tasks/${task.id}`)
                                    }
                                  >
                                    #{task.id}
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <div className="max-w-xs">
                                    <div
                                      className="font-medium truncate hover:text-blue-600 cursor-pointer"
                                      onClick={() =>
                                        setLocation(`/tasks/${task.id}`)
                                      }
                                    >
                                      {task.title}
                                    </div>
                                    {task.description && (
                                      <div className="text-sm text-muted-foreground truncate">
                                        <RichTextDisplay
                                          content={task.description}
                                          compact={true}
                                        />
                                      </div>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <Select
                                    value={task.status || "todo"}
                                    onValueChange={(value) =>
                                      handleQuickStatusChange(
                                        task.id,
                                        value as any
                                      )
                                    }
                                  >
                                    <SelectTrigger className="w-32">
                                      <SelectValue>
                                        <Badge
                                          className={getStatusColor(
                                            task.status || "todo"
                                          )}
                                        >
                                          {task.status === "todo"
                                            ? "Todo"
                                            : task.status === "in_progress"
                                            ? "In Progress"
                                            : task.status === "completed"
                                            ? "Completed"
                                            : task.status === "on_hold"
                                            ? "On Hold"
                                            : (task.status || "todo").replace(
                                                "_",
                                                " "
                                              )}
                                        </Badge>
                                      </SelectValue>
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="todo">Todo</SelectItem>
                                      <SelectItem value="in_progress">
                                        In Progress
                                      </SelectItem>
                                      <SelectItem value="on_hold">
                                        On Hold
                                      </SelectItem>
                                      <CompletedSelectItem task={task} />
                                    </SelectContent>
                                  </Select>
                                </TableCell>
                                <TableCell>
                                  <Badge
                                    className={getPriorityColor(
                                      task.priority || "Medium"
                                    )}
                                  >
                                    {task.priority || "Medium"}
                                  </Badge>
                                </TableCell>
                                <TableCell>
                                  {assignee ? (
                                    <div className="flex items-center gap-2">
                                      <User className="h-4 w-4 text-muted-foreground" />
                                      <span className="text-sm">
                                        {assignee.name}
                                      </span>
                                    </div>
                                  ) : (
                                    <Select
                                      value=""
                                      onValueChange={(value) =>
                                        handleTaskAssignment(
                                          task.id,
                                          parseInt(value)
                                        )
                                      }
                                    >
                                      <SelectTrigger className="w-[140px] h-8">
                                        <SelectValue placeholder="Assign to...">
                                          <span className="text-sm text-muted-foreground">
                                            Unassigned
                                          </span>
                                        </SelectValue>
                                      </SelectTrigger>
                                      <SelectContent>
                                        {users
                                          .filter((u: UserType) => u.isActive)
                                          .map((user: UserType) => (
                                            <SelectItem
                                              key={user.id}
                                              value={user.id.toString()}
                                            >
                                              <div className="flex items-center gap-2">
                                                <User className="h-3 w-3" />
                                                {user.name}
                                              </div>
                                            </SelectItem>
                                          ))}
                                      </SelectContent>
                                    </Select>
                                  )}
                                </TableCell>
                                <TableCell className="min-w-[320px]">
                                  <TimelineDisplay
                                    task={task}
                                    project={project}
                                    businessSettings={businessSettings}
                                  />
                                </TableCell>
                                <TableCell>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="hover:bg-gray-100"
                                      >
                                        <MoreVertical className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent
                                      align="end"
                                      className="z-50"
                                    >
                                      <DropdownMenuItem
                                        onClick={() => {
                                          handleEditTask(task);
                                        }}
                                      >
                                        <Edit className="h-4 w-4 mr-2" />
                                        Edit
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        onClick={() => {
                                          setLocation(`/tasks/${task.id}`);
                                        }}
                                      >
                                        <MessageSquare className="h-4 w-4 mr-2" />
                                        Add Comments
                                      </DropdownMenuItem>
                                      {task.isRecurring && (
                                        <DropdownMenuItem
                                          onClick={() => {
                                            handleCreateRecurringTask(task.id);
                                          }}
                                        >
                                          <Repeat className="h-4 w-4 mr-2" />
                                          Create Next Occurrence
                                        </DropdownMenuItem>
                                      )}
                                      <DropdownMenuItem
                                        onClick={() => {
                                          handleDeleteTask(task.id);
                                        }}
                                        className="text-red-600"
                                      >
                                        <Trash2 className="h-4 w-4 mr-2" />
                                        Delete
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                      </React.Fragment>
                    )
                  )
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Kanban Board View */}
      {viewMode === "kanban" && (
        <KanbanBoard
          tasks={filteredAndSortedTasks}
          users={users}
          onTaskView={(task) =>
            setLocation(`/projects/${projectIdNum}/tasks/${task.id}`)
          }
          onTaskUpdate={(taskId, updates) => {
            updateTaskMutation.mutate({ taskId, updates });
          }}
        />
      )}

      {/* Gantt Chart View */}
      {viewMode === "gantt" && (
        <GanttChart
          tasks={filteredAndSortedTasks}
          users={users}
          projects={[project]}
          businessSettings={businessSettings}
          onTaskView={(task) =>
            setLocation(`/projects/${projectIdNum}/tasks/${task.id}`)
          }
        />
      )}

      {/* Assignee Selection Dialog */}
      <Dialog open={showAssigneeDialog} onOpenChange={setShowAssigneeDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Task</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              This task needs to be assigned before changing status to "
              {pendingStatusChange?.status?.replace("_", " ")}".
            </p>

            <div className="space-y-2">
              <Label>Select Assignee</Label>
              <div className="space-y-2">
                {Array.isArray(users) &&
                  users.map((user: UserType) => (
                    <Button
                      key={user.id}
                      variant="outline"
                      className="w-full justify-start"
                      onClick={() => handleAssigneeSelection(user.id)}
                    >
                      <User className="h-4 w-4 mr-2" />
                      {user.name}
                      <span className="ml-auto text-xs text-green-600">
                        {pendingStatusChange?.status === "completed"
                          ? "Assign & Confirm"
                          : "Assign & Update"}
                      </span>
                    </Button>
                  ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowAssigneeDialog(false);
                  setPendingStatusChange(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Completion Confirmation Dialog */}
      <Dialog
        open={showCompletionDialog}
        onOpenChange={setShowCompletionDialog}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Complete Task</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Are you sure you want to mark this task as completed?
            </p>
            {pendingCompletionTask && (
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-gray-800">
                  #{pendingCompletionTask.id} {pendingCompletionTask.title}
                </p>
                {pendingCompletionTask.requiresCompletionComment && (
                  <p className="text-xs text-amber-600 mt-1">
                    ⚠️ This task requires a completion comment. You'll be
                    redirected to add one if needed.
                  </p>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={handleCompletionCancel}>
                Cancel
              </Button>
              <Button
                onClick={handleCompletionConfirm}
                className="bg-green-600 hover:bg-green-700"
              >
                Yes, Complete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Task List Creation/Edit Dialog */}
      <Dialog open={showTaskListDialog} onOpenChange={setShowTaskListDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingTaskList ? "Edit Task List" : "Create New Task List"}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const name = formData.get("name") as string;
              const description = formData.get("description") as string;

              if (editingTaskList) {
                updateTaskListMutation.mutate({
                  id: editingTaskList.id,
                  name,
                  description: description || undefined,
                });
              } else {
                createTaskListMutation.mutate({
                  name,
                  description: description || undefined,
                  projectId: projectIdNum,
                });
              }
            }}
            className="space-y-4"
          >
            <div>
              <Label htmlFor="taskListName">Task List Name</Label>
              <Input
                id="taskListName"
                name="name"
                placeholder="Enter task list name"
                defaultValue={editingTaskList?.name || ""}
                required
              />
            </div>
            <div>
              <Label htmlFor="taskListDescription">
                Description (Optional)
              </Label>
              <Textarea
                id="taskListDescription"
                name="description"
                placeholder="Enter task list description"
                defaultValue={editingTaskList?.description || ""}
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowTaskListDialog(false);
                  setEditingTaskList(null);
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createTaskListMutation.isPending ||
                  updateTaskListMutation.isPending
                }
              >
                {createTaskListMutation.isPending ||
                updateTaskListMutation.isPending
                  ? "Saving..."
                  : editingTaskList
                  ? "Update"
                  : "Create"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
