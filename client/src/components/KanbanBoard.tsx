import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  User, 
  Calendar, 
  Clock, 
  Paperclip,
  Eye,
  MoreVertical,
  Focus
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FocusMode } from "@/components/FocusMode";
import { format, isPast } from "date-fns";
import type { Task, User as UserType } from "@shared/schema";
import {
  DndContext,
  DragOverlay,
  useSensor,
  useSensors,
  PointerSensor,
  KeyboardSensor,
  DragEndEvent,
  DragStartEvent,
  DragOverEvent,
  UniqueIdentifier,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import {
  CSS,
} from "@dnd-kit/utilities";

interface KanbanBoardProps {
  tasks: Task[];
  users: UserType[];
  onTaskView?: (task: Task) => void;
  onTaskUpdate?: (taskId: number, updates: any) => void;
}

const statusColumns = [
  { key: "todo", title: "To Do", color: "bg-gray-50 border-gray-200" },
  { key: "in_progress", title: "In Progress", color: "bg-blue-50 border-blue-200" },
  { key: "on_hold", title: "On Hold", color: "bg-yellow-50 border-yellow-200" },
  { key: "completed", title: "Completed", color: "bg-green-50 border-green-200" }
];

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "High": return "bg-red-100 text-red-800 border-red-200";
    case "Medium": return "bg-yellow-100 text-yellow-800 border-yellow-200";
    case "Low": return "bg-green-100 text-green-800 border-green-200";
    default: return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const getDueDateStatus = (dueDate?: Date | string | null) => {
  if (!dueDate) return null;
  
  const due = typeof dueDate === 'string' ? new Date(dueDate) : dueDate;
  const today = new Date();
  
  if (isPast(due)) {
    return { label: "Overdue", color: "text-red-600 bg-red-50 border-red-200" };
  } else {
    const daysUntilDue = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (daysUntilDue <= 1) {
      return { label: "Due Soon", color: "text-orange-600 bg-orange-50 border-orange-200" };
    }
  }
  return null;
};

// Draggable Task Card Component
interface DraggableTaskCardProps {
  task: Task;
  users: UserType[];
  onTaskView?: (task: Task) => void;
  onTaskUpdate?: (taskId: number, updates: any) => void;
  column: typeof statusColumns[0];
}

function DraggableTaskCard({ task, users, onTaskView, onTaskUpdate, column }: DraggableTaskCardProps) {
  const [isFocusModeOpen, setIsFocusModeOpen] = React.useState(false);
  
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id.toString(),
    data: {
      type: "task",
      task,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const assignee = users.find(u => u.id === task.assigneeId);
  const dueDateStatus = getDueDateStatus(task.dueDate);

  const handleStatusChange = (task: Task, newStatus: string) => {
    if (onTaskUpdate) {
      onTaskUpdate(task.id, { status: newStatus });
    }
  };

  return (
    <>
      <Card 
        ref={setNodeRef}
        style={style}
        {...attributes}
        className="group p-3 bg-white shadow-sm hover:shadow-md transition-all border-l-4 border-l-blue-400"
      >
      <div 
        {...listeners}
        className="cursor-grab active:cursor-grabbing"
        onClick={(e) => {
          // Only trigger view if not dragging
          if (e.detail === 1) {
            setTimeout(() => onTaskView?.(task), 150);
          }
        }}
      >
      <div className="space-y-2">
        {/* Header with ID, Priority, and Menu */}
        <div className="flex items-center justify-between">
          <span className="font-mono text-xs text-muted-foreground">#{task.id}</span>
          <div className="flex items-center gap-1">
            <Badge 
              variant="outline" 
              className={`text-xs ${getPriorityColor(task.priority || "Medium")}`}
            >
              {task.priority || "Medium"}
            </Badge>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => e.stopPropagation()}
                  data-testid={`task-menu-${task.id}`}
                >
                  <MoreVertical className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                {task.status === 'in_progress' && (
                  <DropdownMenuItem 
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsFocusModeOpen(true);
                    }}
                    data-testid={`focus-mode-trigger-${task.id}`}
                  >
                    <Focus className="h-4 w-4 mr-2" />
                    Focus Mode
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        
        {/* Title */}
        <h4 className="font-medium text-sm line-clamp-2 leading-tight">
          {task.title}
        </h4>
        
        {/* Description preview */}
        {task.description && (
          <p className="text-xs text-muted-foreground line-clamp-2">
            {task.description.replace(/<[^>]*>/g, '')}
          </p>
        )}
        
        {/* Due Date */}
        {task.dueDate && (
          <div className="flex items-center gap-1">
            <Calendar className="h-3 w-3 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">
              {format(new Date(task.dueDate), "MMM d")}
            </span>
            {dueDateStatus && (
              <Badge 
                variant="outline" 
                className={`text-xs ${dueDateStatus.color}`}
              >
                {dueDateStatus.label}
              </Badge>
            )}
          </div>
        )}
        
        {/* Bottom row with assignee and attachments */}
        <div className="flex items-center justify-between">
          {assignee ? (
            <div className="flex items-center gap-1">
              <Avatar className="h-4 w-4">
                <AvatarImage src={assignee.profilePictureUrl} alt={assignee.name} />
                <AvatarFallback className="text-xs">
                  {assignee.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs text-muted-foreground truncate max-w-[80px]">
                {assignee.name}
              </span>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">Unassigned</span>
          )}
          
          <div className="flex items-center gap-2">
            {task.attachments && task.attachments.length > 0 && (
              <div className="flex items-center gap-1">
                <Paperclip className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {task.attachments.length}
                </span>
              </div>
            )}
            <Button 
              size="sm" 
              variant="ghost" 
              className="h-6 w-6 p-0"
              onClick={(e) => {
                e.stopPropagation();
                onTaskView?.(task);
              }}
            >
              <Eye className="h-3 w-3" />
            </Button>
          </div>
        </div>
        
        {/* Quick status change buttons */}
        {column.key !== "completed" && (
          <div className="flex gap-1 mt-2">
            {statusColumns
              .filter(col => col.key !== task.status)
              .slice(0, 2)
              .map((targetStatus) => (
                <Button
                  key={targetStatus.key}
                  size="sm"
                  variant="outline"
                  className="text-xs h-6 px-2"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleStatusChange(task, targetStatus.key);
                  }}
                >
                  Move to {targetStatus.title}
                </Button>
              ))
            }
          </div>
        )}
      </div>
      </div>
      </Card>
      
      {/* Focus Mode Component */}
      <FocusMode
        task={task}
        users={users}
        isOpen={isFocusModeOpen}
        onClose={() => setIsFocusModeOpen(false)}
        onTaskView={onTaskView}
      />
    </>
  );
}

export function KanbanBoard({ tasks, users, onTaskView, onTaskUpdate }: KanbanBoardProps) {
  const [activeId, setActiveId] = React.useState<UniqueIdentifier | null>(null);
  const [draggedTask, setDraggedTask] = React.useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const tasksByStatus = statusColumns.reduce((acc, column) => {
    acc[column.key] = tasks.filter(task => (task.status || "todo") === column.key);
    return acc;
  }, {} as Record<string, Task[]>);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    setActiveId(active.id);
    
    const task = tasks.find(t => t.id.toString() === active.id);
    setDraggedTask(task || null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    if (!over) {
      setActiveId(null);
      setDraggedTask(null);
      return;
    }

    const taskId = parseInt(active.id.toString());
    const newStatus = over.id.toString();
    
    if (onTaskUpdate && statusColumns.find(col => col.key === newStatus)) {
      onTaskUpdate(taskId, { status: newStatus });
    }
    
    setActiveId(null);
    setDraggedTask(null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    
    if (!over) return;
    
    // Prevent default to allow drop
    event.preventDefault?.();
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragOver={handleDragOver}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 h-full overflow-x-auto">
        <div className="grid grid-cols-4 gap-4 min-w-[800px]">
        {statusColumns.map((column) => (
          <DroppableColumn 
            key={column.key} 
            column={column}
            tasks={tasksByStatus[column.key] || []}
            users={users}
            onTaskView={onTaskView}
            onTaskUpdate={onTaskUpdate}
          />
        ))}
        </div>
      </div>
      
      <DragOverlay>
        {activeId && draggedTask ? (
          <DraggableTaskCard
            task={draggedTask}
            users={users}
            onTaskView={onTaskView}
            onTaskUpdate={onTaskUpdate}
            column={statusColumns.find(col => col.key === draggedTask.status) || statusColumns[0]}
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

// Droppable Column Component
interface DroppableColumnProps {
  column: typeof statusColumns[0];
  tasks: Task[];
  users: UserType[];
  onTaskView?: (task: Task) => void;
  onTaskUpdate?: (taskId: number, updates: any) => void;
}

function DroppableColumn({ column, tasks, users, onTaskView, onTaskUpdate }: DroppableColumnProps) {
  const taskIds = tasks.map(task => task.id.toString());

  return (
    <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
      <Card 
        className={`flex flex-col ${column.color} min-h-[600px] min-w-[280px]`}
        data-testid={`kanban-column-${column.key}`}
      >
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center justify-between">
            {column.title}
            <Badge variant="secondary" className="ml-2">
              {tasks.length}
            </Badge>
          </CardTitle>
        </CardHeader>
        <DroppableArea columnKey={column.key}>
          <CardContent className="flex-1 overflow-y-auto max-h-[calc(100vh-200px)] space-y-3 p-4">
            {tasks.map((task) => (
              <DraggableTaskCard
                key={task.id}
                task={task}
                users={users}
                onTaskView={onTaskView}
                onTaskUpdate={onTaskUpdate}
                column={column}
              />
            ))}
            
            {/* Empty state */}
            {tasks.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                <p className="text-sm">No tasks</p>
                <p className="text-xs mt-1">Drag tasks here</p>
              </div>
            )}
          </CardContent>
        </DroppableArea>
      </Card>
    </SortableContext>
  );
}

// Droppable Area Component
interface DroppableAreaProps {
  columnKey: string;
  children: React.ReactNode;
}

import { useDroppable } from "@dnd-kit/core";

function DroppableArea({ columnKey, children }: DroppableAreaProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: columnKey,
    data: {
      type: "column",
      columnKey,
    },
  });

  return (
    <div 
      ref={setNodeRef}
      className={`flex-1 transition-colors ${isOver ? 'bg-blue-50 bg-opacity-50' : ''}`}
    >
      {children}
    </div>
  );
}