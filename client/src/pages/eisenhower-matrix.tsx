import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Clock, AlertTriangle, Calendar, Target, Eye, Focus, Filter } from "lucide-react";
import { isToday, isPast, format } from "date-fns";
import { FocusMode } from "@/components/FocusMode";
import { useState } from "react";
import { useLocation } from "wouter";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent, DragOverlay } from '@dnd-kit/core';
import { SortableContext, useSortable, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { apiRequest } from "@/lib/queryClient";
import type { Task as SharedTask, User as SharedUser } from "@shared/schema";

// Use shared types directly
type LocalTask = SharedTask;
type LocalUser = SharedUser;

interface DraggableTaskProps {
  task: LocalTask;
  users: LocalUser[];
  onTaskView?: (task: LocalTask) => void;
  onFocusMode: (task: LocalTask) => void;
}

const DraggableTask = ({ task, users, onTaskView, onFocusMode }: DraggableTaskProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    id: task.id.toString(),
    data: {
      type: 'task',
      task,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const getStatusColor = (status: string | null) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800 border-green-200";
      case "in_progress":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "on_hold":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getPriorityColor = (priority: string | null) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-800 border-red-200";
      case "Medium":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "Low":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const formatDueDate = (dueDate: Date | string | null) => {
    if (!dueDate) return null;
    const date = typeof dueDate === 'string' ? new Date(dueDate) : dueDate;
    if (isToday(date)) return "Today";
    if (isPast(date)) return `Overdue (${format(date, "MMM d")})`;
    return format(date, "MMM d, yyyy");
  };

  const assignee = users.find(u => u.id === task.assigneeId);
  const dueDate = formatDueDate(task.dueDate);

  return (
    <Card 
      ref={setNodeRef} 
      style={style}
      {...attributes}
      {...listeners}
      key={task.id} 
      className="p-3 bg-white/80 shadow-sm hover:shadow-md transition-shadow cursor-grab active:cursor-grabbing"
    >
      <div className="space-y-2">
        {/* Header with ID and actions */}
        <div className="flex items-start justify-between">
          <span className="font-mono text-xs text-muted-foreground">#{task.id}</span>
          <div className="flex gap-1">
            {task.status === 'in_progress' && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onFocusMode(task);
                }}
                data-testid={`focus-mode-matrix-${task.id}`}
              >
                <Focus className="h-3 w-3" />
              </Button>
            )}
            {onTaskView && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onTaskView(task);
                }}
                data-testid={`view-task-matrix-${task.id}`}
              >
                <Eye className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>

        {/* Task title */}
        <h4 className="font-medium text-sm leading-5 line-clamp-2">{task.title}</h4>

        {/* Assignee */}
        <div className="flex items-center gap-2 text-xs">
          {assignee && (
            <span className="text-muted-foreground">
              → {assignee.name}
            </span>
          )}
        </div>

        {/* Status, Priority, Due Date */}
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={`text-xs py-0 ${getStatusColor(task.status)}`}>
            {task.status?.replace("_", " ") || "todo"}
          </Badge>
          {task.priority && (
            <Badge className={`text-xs py-0 ${getPriorityColor(task.priority)}`}>
              {task.priority}
            </Badge>
          )}
          {dueDate && (
            <div className={`text-xs flex items-center gap-1 ${
              dueDate.includes("Overdue") ? "text-red-600" : 
              dueDate === "Today" ? "text-orange-600" : "text-muted-foreground"
            }`}>
              <Clock className="h-3 w-3" />
              {dueDate}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

interface QuadrantProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  tasks: LocalTask[];
  users: LocalUser[];
  bgColor: string;
  borderColor: string;
  onTaskView?: (task: LocalTask) => void;
  onFocusMode: (task: LocalTask) => void;
  quadrantId: string;
}

const Quadrant = ({ 
  title, 
  description, 
  icon, 
  tasks, 
  users, 
  bgColor, 
  borderColor,
  onTaskView,
  onFocusMode
}: QuadrantProps) => {
  const getStatusColor = (status: string | null) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800 border-green-200";
      case "in_progress":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "on_hold":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getPriorityColor = (priority: string | null) => {
    switch (priority) {
      case "High":
        return "bg-red-100 text-red-800 border-red-200";
      case "Medium":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "Low":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const formatDueDate = (dueDate: Date | string | null) => {
    if (!dueDate) return null;
    const date = typeof dueDate === 'string' ? new Date(dueDate) : dueDate;
    if (isToday(date)) return "Today";
    if (isPast(date)) return `Overdue (${format(date, "MMM d")})`;
    return format(date, "MMM d, yyyy");
  };

  return (
    <Card className={`h-full ${bgColor} ${borderColor} border-2`}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          {icon}
          <div>
            <div className="font-semibold">{title}</div>
            <div className="text-sm font-normal text-muted-foreground">{description}</div>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {tasks.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p>No tasks in this category</p>
          </div>
        ) : (
          tasks.map((task) => {
            const assignee = users.find(u => u.id === task.assigneeId);
            const dueDate = formatDueDate(task.dueDate);
            
            return (
              <Card key={task.id} className="p-3 bg-white/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="space-y-2">
                  {/* Header with ID and actions */}
                  <div className="flex items-start justify-between">
                    <span className="font-mono text-xs text-muted-foreground">#{task.id}</span>
                    <div className="flex gap-1">
                      {task.status === 'in_progress' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => onFocusMode(task)}
                          data-testid={`focus-mode-matrix-${task.id}`}
                        >
                          <Focus className="h-3 w-3" />
                        </Button>
                      )}
                      {onTaskView && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0"
                          onClick={() => onTaskView(task)}
                          data-testid={`view-task-matrix-${task.id}`}
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Task title */}
                  <h4 className="font-medium text-sm leading-5 line-clamp-2">{task.title}</h4>

                  {/* Assignee */}
                  <div className="flex items-center gap-2 text-xs">
                    {assignee && (
                      <span className="text-muted-foreground">
                        → {assignee.name}
                      </span>
                    )}
                  </div>

                  {/* Status, Priority, Due Date */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={`text-xs py-0 ${getStatusColor(task.status)}`}>
                      {task.status?.replace("_", " ") || "todo"}
                    </Badge>
                    {task.priority && (
                      <Badge className={`text-xs py-0 ${getPriorityColor(task.priority)}`}>
                        {task.priority}
                      </Badge>
                    )}
                    {dueDate && (
                      <div className={`text-xs flex items-center gap-1 ${
                        dueDate.includes("Overdue") ? "text-red-600" : 
                        dueDate === "Today" ? "text-orange-600" : "text-muted-foreground"
                      }`}>
                        <Clock className="h-3 w-3" />
                        {dueDate}
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </CardContent>
    </Card>
  );
};

export default function EisenhowerMatrix() {
  const [isFocusModeOpen, setIsFocusModeOpen] = useState(false);
  const [focusTask, setFocusTask] = useState<LocalTask | null>(null);
  const [viewingTask, setViewingTask] = useState<LocalTask | null>(null);

  // Fetch tasks and users
  const { data: tasks = [], isLoading: tasksLoading } = useQuery<LocalTask[]>({
    queryKey: ["/api/tasks"],
  });

  const { data: users = [], isLoading: usersLoading } = useQuery<LocalUser[]>({
    queryKey: ["/api/users"],
  });

  const isLoading = tasksLoading || usersLoading;

  // Categorize tasks into quadrants
  const categorizedTasks = {
    urgentImportant: [] as LocalTask[],
    importantNotUrgent: [] as LocalTask[],
    urgentNotImportant: [] as LocalTask[],
    neitherUrgentNorImportant: [] as LocalTask[]
  };

  // Filter tasks to only show overdue, today, or in-progress tasks
  const filteredTasks = tasks.filter(task => {
    const dueDate = task.dueDate ? (typeof task.dueDate === 'string' ? new Date(task.dueDate) : task.dueDate) : null;
    const isOverdue = dueDate && isPast(dueDate) && !isToday(dueDate);
    const isDueToday = dueDate && isToday(dueDate);
    const isInProgress = task.status === "in_progress";
    
    // Only show tasks that are overdue, due today, or in progress
    return isOverdue || isDueToday || isInProgress;
  });

  filteredTasks.forEach(task => {
    const dueDate = task.dueDate ? (typeof task.dueDate === 'string' ? new Date(task.dueDate) : task.dueDate) : null;
    const isOverdue = dueDate && isPast(dueDate) && !isToday(dueDate);
    const isDueToday = dueDate && isToday(dueDate);
    const isInProgress = task.status === "in_progress";
    const isHighPriority = task.priority === "High";
    const isMediumPriority = task.priority === "Medium";
    
    // Determine urgency: overdue, due today, or in progress
    const isUrgent = isOverdue || isDueToday || isInProgress;
    
    // Determine importance: high priority or medium priority tasks
    const isImportant = isHighPriority || isMediumPriority;

    if (isUrgent && isImportant) {
      categorizedTasks.urgentImportant.push(task);
    } else if (isImportant && !isUrgent) {
      categorizedTasks.importantNotUrgent.push(task);
    } else if (isUrgent && !isImportant) {
      categorizedTasks.urgentNotImportant.push(task);
    } else {
      categorizedTasks.neitherUrgentNorImportant.push(task);
    }
  });

  const handleFocusMode = (task: LocalTask) => {
    setFocusTask(task);
    setIsFocusModeOpen(true);
  };

  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const handleTaskView = (task: LocalTask) => {
    setViewingTask(task);
    // Navigate to task detail page using proper routing
    setLocation(`/tasks/${task.id}`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="eisenhower-matrix-page">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground">Eisenhower Matrix</h1>
        <p className="text-muted-foreground">
          Prioritize your tasks based on urgency and importance. Focus on what matters most.
        </p>
      </div>

      <Separator />

      {/* Matrix Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[600px]">
        {/* Quadrant 1: Urgent & Important (Do First) */}
        <Quadrant
          title="Do First"
          description="Urgent & Important"
          icon={<AlertTriangle className="h-5 w-5 text-red-600" />}
          tasks={categorizedTasks.urgentImportant}
          users={users}
          bgColor="bg-red-50"
          borderColor="border-red-200"
          onTaskView={handleTaskView}
          onFocusMode={handleFocusMode}
          quadrantId="urgent-important"
        />

        {/* Quadrant 2: Important but Not Urgent (Schedule) */}
        <Quadrant
          title="Schedule"
          description="Important but Not Urgent"
          icon={<Calendar className="h-5 w-5 text-blue-600" />}
          tasks={categorizedTasks.importantNotUrgent}
          users={users}
          bgColor="bg-blue-50"
          borderColor="border-blue-200"
          onTaskView={handleTaskView}
          onFocusMode={handleFocusMode}
          quadrantId="important-not-urgent"
        />

        {/* Quadrant 3: Urgent but Not Important (Delegate) */}
        <Quadrant
          title="Delegate"
          description="Urgent but Not Important"
          icon={<Clock className="h-5 w-5 text-orange-600" />}
          tasks={categorizedTasks.urgentNotImportant}
          users={users}
          bgColor="bg-orange-50"
          borderColor="border-orange-200"
          onTaskView={handleTaskView}
          onFocusMode={handleFocusMode}
          quadrantId="urgent-not-important"
        />

        {/* Quadrant 4: Neither Urgent nor Important (Eliminate) */}
        <Quadrant
          title="Eliminate"
          description="Neither Urgent nor Important"
          icon={<Target className="h-5 w-5 text-gray-600" />}
          tasks={categorizedTasks.neitherUrgentNorImportant}
          users={users}
          bgColor="bg-gray-50"
          borderColor="border-gray-200"
          onTaskView={handleTaskView}
          onFocusMode={handleFocusMode}
          quadrantId="neither-urgent-nor-important"
        />
      </div>

      {/* Summary */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-lg">Matrix Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div>
              <div className="text-2xl font-bold text-red-600">{categorizedTasks.urgentImportant.length}</div>
              <div className="text-sm text-muted-foreground">Do First</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600">{categorizedTasks.importantNotUrgent.length}</div>
              <div className="text-sm text-muted-foreground">Schedule</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-600">{categorizedTasks.urgentNotImportant.length}</div>
              <div className="text-sm text-muted-foreground">Delegate</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-gray-600">{categorizedTasks.neitherUrgentNorImportant.length}</div>
              <div className="text-sm text-muted-foreground">Eliminate</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Focus Mode Component */}
      <FocusMode
        task={focusTask as SharedTask | null}
        users={users as SharedUser[]}
        isOpen={isFocusModeOpen}
        onClose={() => {
          setIsFocusModeOpen(false);
          setFocusTask(null);
        }}
        onTaskView={handleTaskView ? (task) => handleTaskView(task as LocalTask) : undefined}
      />
    </div>
  );
}