import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MarkdownDisplay } from "@/components/ui/markdown-display";
import { Input } from "@/components/ui/input";
import { Plus, Edit, Trash2, ArrowLeft, FileText, User, Calendar, Clock, GripVertical, X } from "lucide-react";
import { RichTextDisplay } from "@/components/ui/rich-text-display";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  DragOverlay,
  Active,
  Over,
  useDroppable,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Template, TemplateTask, TaskList, User as UserType } from "@shared/schema";

const priorityColors = {
  Low: "bg-blue-100 text-blue-800 border-blue-300",
  Medium: "bg-yellow-100 text-yellow-800 border-yellow-300",
  High: "bg-red-100 text-red-800 border-red-300",
};

// Utility function to strip HTML tags and get plain text for compact displays
const stripHtmlTags = (html: string): string => {
  if (!html) return '';
  // Create a temporary div element to parse HTML
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = html;
  return tempDiv.textContent || tempDiv.innerText || '';
};

interface SortableTaskProps {
  task: TemplateTask;
  users: UserType[];
  onEdit: (task: TemplateTask) => void;
  onDelete: (taskId: number) => void;
}

function SortableTask({ task, users, onEdit, onDelete }: SortableTaskProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: `task-${task.id}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const assignedUser = users.find(u => u.id === task.defaultAssigneeId);
  const durationText = task.duration < 1 ? `${Math.round(task.duration * 8)} hours` : `${task.duration} day${task.duration > 1 ? 's' : ''}`;

  return (
    <Card ref={setNodeRef} style={style} className="mb-2">
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <div
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing"
              >
                <GripVertical className="h-4 w-4 text-gray-400" />
              </div>
              <h3 className="font-medium text-gray-900 truncate">{task.title}</h3>
              <Badge 
                variant="outline" 
                className={`text-xs ${priorityColors[task.priority]}`}
              >
                {task.priority}
              </Badge>
            </div>
            
            {task.description && (
              <div className="text-sm text-gray-600 mb-3 line-clamp-2">
                <RichTextDisplay content={task.description} compact={true} />
              </div>
            )}
            
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                <span>Start after {task.startAfter} day{task.startAfter !== 1 ? 's' : ''}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                <span>{durationText}</span>
              </div>
              {assignedUser && (
                <div className="flex items-center gap-1">
                  <User className="h-3 w-3" />
                  <span>{assignedUser.name}</span>
                </div>
              )}
            </div>
            
            {task.subtasks && task.subtasks.length > 0 && (
              <div className="mt-2">
                <span className="text-xs text-gray-500">{task.subtasks.length} subtask{task.subtasks.length > 1 ? 's' : ''}</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-1 ml-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(task)}
            >
              <Edit className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(task.id)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface TaskListCardProps {
  taskList: TaskList;
  tasks: TemplateTask[];
  users: UserType[];
  onEditTask: (task: TemplateTask) => void;
  onDeleteTask: (taskId: number) => void;
  onEditTaskList: (taskList: TaskList, newName: string) => void;
  onDeleteTaskList: (taskListId: number) => void;
  onAddTask: (taskListId: number) => void;
}

function TaskListCard({
  taskList,
  tasks,
  users,
  onEditTask,
  onDeleteTask,
  onEditTaskList,
  onDeleteTaskList,
  onAddTask,
}: TaskListCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(taskList.name);

  const handleSaveEdit = () => {
    if (editName.trim() && editName !== taskList.name) {
      onEditTaskList(taskList, editName.trim());
    }
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditName(taskList.name);
    setIsEditing(false);
  };

  const taskIds = tasks.map(task => `task-${task.id}`);

  const {
    setNodeRef: setTaskListRef,
    isOver,
  } = useDroppable({
    id: `tasklist-${taskList.id}`,
  });

  return (
    <Card className="h-fit min-w-[320px] flex-shrink-0">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          {isEditing ? (
            <div className="flex items-center gap-2 flex-1">
              <Input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="h-8 text-sm"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveEdit();
                  if (e.key === 'Escape') handleCancelEdit();
                }}
                autoFocus
              />
              <Button size="sm" variant="outline" onClick={handleSaveEdit}>
                Save
              </Button>
              <Button size="sm" variant="ghost" onClick={handleCancelEdit}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-1">
              <CardTitle 
                className="cursor-pointer hover:text-blue-600 transition-colors"
                onClick={() => setIsEditing(true)}
              >
                {taskList.name}
              </CardTitle>
              <Badge variant="secondary" className="text-xs">
                {tasks.length}
              </Badge>
            </div>
          )}
          
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onAddTask(taskList.id)}
            >
              <Plus className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDeleteTaskList(taskList.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          <div 
            ref={setTaskListRef}
            className={`space-y-2 min-h-[200px] transition-colors ${
              isOver ? 'bg-blue-50 border-2 border-blue-200 border-dashed rounded-lg' : ''
            }`}
          >
            {tasks.map(task => (
              <SortableTask
                key={task.id}
                task={task}
                users={users}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
              />
            ))}
            {tasks.length === 0 && (
              <div className={`text-center py-8 text-gray-500 ${isOver ? 'text-blue-600' : ''}`}>
                <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">
                  {isOver ? 'Drop task here' : 'No tasks in this list'}
                </p>
                {!isOver && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => onAddTask(taskList.id)}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Add Task
                  </Button>
                )}
              </div>
            )}
          </div>
        </SortableContext>
      </CardContent>
    </Card>
  );
}

export default function TemplateTasks() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeTask, setActiveTask] = useState<TemplateTask | null>(null);
  const [newTaskListName, setNewTaskListName] = useState("");
  const [isAddingTaskList, setIsAddingTaskList] = useState(false);

  const templateId = parseInt(id || "0");

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const { data: template, isLoading: templateLoading } = useQuery({
    queryKey: ["/api/templates", templateId],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/templates/${templateId}`);
      return response.json();
    },
    enabled: !!templateId,
  });

  const { data: taskLists = [], isLoading: taskListsLoading } = useQuery({
    queryKey: ["/api/task-lists", templateId],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/task-lists/${templateId}`);
      return response.json();
    },
    enabled: !!templateId,
  });

  const { data: tasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ["/api/template-tasks", templateId],
    enabled: !!templateId,
  });

  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
    enabled: user?.role === "admin",
  });

  const createTaskListMutation = useMutation({
    mutationFn: async (name: string) => {
      await apiRequest("POST", "/api/task-lists", {
        templateId,
        name,
        order: taskLists.length,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/task-lists", templateId] });
      setNewTaskListName("");
      setIsAddingTaskList(false);
      toast({
        title: "Success",
        description: "Task list created successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
  });

  const updateTaskListMutation = useMutation({
    mutationFn: async ({ id, name }: { id: number; name: string }) => {
      await apiRequest("PUT", `/api/task-lists/${id}`, { name });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/task-lists", templateId] });
      toast({
        title: "Success",
        description: "Task list updated successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
  });

  const deleteTaskListMutation = useMutation({
    mutationFn: async (taskListId: number) => {
      await apiRequest("DELETE", `/api/task-lists/${taskListId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/task-lists", templateId] });
      queryClient.invalidateQueries({ queryKey: ["/api/template-tasks", templateId] });
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] }); // Update template task count
      toast({
        title: "Success",
        description: "Task list deleted successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
  });

  const deleteTaskMutation = useMutation({
    mutationFn: async (taskId: number) => {
      await apiRequest("DELETE", `/api/template-tasks/${taskId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/template-tasks", templateId] });
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] }); // Update template task count
      toast({
        title: "Success",
        description: "Task deleted successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async ({ taskId, taskListId, order }: { taskId: number; taskListId: number | null; order: number }) => {
      await apiRequest("PUT", `/api/template-tasks/${taskId}`, { taskListId, order });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/template-tasks", templateId] });
    },
  });

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const taskId = parseInt(active.id.toString().replace('task-', ''));
    const task = tasks.find(t => t.id === taskId);
    setActiveTask(task || null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const activeTaskId = parseInt(activeId.toString().replace('task-', ''));
    const activeTask = tasks.find(t => t.id === activeTaskId);
    
    if (!activeTask) return;

    // Check if dragging over a task list container
    if (overId.toString().startsWith('tasklist-')) {
      const overTaskListId = parseInt(overId.toString().replace('tasklist-', ''));
      const targetTaskListId = overTaskListId === 0 ? null : overTaskListId;
      
      if (activeTask.taskListId !== targetTaskListId) {
        // Move task to different task list
        updateTaskMutation.mutate({
          taskId: activeTask.id,
          taskListId: targetTaskListId,
          order: 0,
        });
      }
    } else {
      // Check if dragging over a different task
      const overTaskId = parseInt(overId.toString().replace('task-', ''));
      const overTask = tasks.find(t => t.id === overTaskId);
      
      if (overTask && activeTask.taskListId !== overTask.taskListId) {
        // Move task to different task list
        updateTaskMutation.mutate({
          taskId: activeTask.id,
          taskListId: overTask.taskListId,
          order: overTask.order,
        });
      }
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveTask(null);
    
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const activeTaskId = parseInt(activeId.toString().replace('task-', ''));
    const overTaskId = parseInt(overId.toString().replace('task-', ''));
    
    const activeTask = tasks.find(t => t.id === activeTaskId);
    const overTask = tasks.find(t => t.id === overTaskId);
    
    if (!activeTask || !overTask) return;

    // If tasks are in the same list, reorder them
    if (activeTask.taskListId === overTask.taskListId) {
      const taskListTasks = tasks.filter(t => t.taskListId === activeTask.taskListId);
      const oldIndex = taskListTasks.findIndex(t => t.id === activeTaskId);
      const newIndex = taskListTasks.findIndex(t => t.id === overTaskId);
      
      if (oldIndex !== newIndex) {
        const newOrder = arrayMove(taskListTasks, oldIndex, newIndex);
        newOrder.forEach((task, index) => {
          updateTaskMutation.mutate({
            taskId: task.id,
            taskListId: task.taskListId,
            order: index,
          });
        });
      }
    }
  };

  const handleAddTaskList = () => {
    if (newTaskListName.trim()) {
      createTaskListMutation.mutate(newTaskListName.trim());
    }
  };

  const handleEditTaskList = (taskList: TaskList, newName: string) => {
    updateTaskListMutation.mutate({ id: taskList.id, name: newName });
  };

  const handleDeleteTaskList = (taskListId: number) => {
    if (confirm("Are you sure you want to delete this task list? All tasks in this list will also be deleted.")) {
      deleteTaskListMutation.mutate(taskListId);
    }
  };

  const handleAddTask = (taskListId: number) => {
    setLocation(`/templates/${templateId}/tasks/new?taskListId=${taskListId}`);
  };

  // Fix scroll issue after task list creation
  useEffect(() => {
    const fixScroll = () => {
      // Reset any CSS that might be blocking scroll
      document.body.style.overflowY = '';
      document.documentElement.style.overflowY = '';
      
      // Force layout recalculation
      const element = document.documentElement;
      const originalTransform = element.style.transform;
      element.style.transform = 'translateZ(0)';
      element.offsetHeight; // Force reflow
      element.style.transform = originalTransform;
      
      // Re-enable scroll and trigger resize event
      setTimeout(() => {
        document.body.style.touchAction = 'auto';
        window.dispatchEvent(new Event('resize'));
      }, 10);
    };
    
    // Run on mount
    fixScroll();
    
    // Run when task lists change
    if (taskLists.length > 0) {
      setTimeout(fixScroll, 100);
    }
  }, [taskLists.length]);

  // Add global scroll fix event listener
  useEffect(() => {
    const handleScrollFix = () => {
      // Reset scroll styles when user tries to scroll but can't
      document.body.style.overflow = 'auto';
      document.documentElement.style.overflow = 'auto';
    };

    // Listen for wheel events that might indicate scroll is broken
    const handleWheel = (e: WheelEvent) => {
      if (window.scrollY === 0 && e.deltaY > 0 && document.body.scrollHeight > window.innerHeight) {
        // User is trying to scroll down but can't - fix it
        setTimeout(handleScrollFix, 10);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    
    return () => {
      window.removeEventListener('wheel', handleWheel);
    };
  }, []);

  const handleEditTask = (task: TemplateTask) => {
    setLocation(`/templates/${templateId}/tasks/${task.id}/edit`);
  };

  const handleDeleteTask = (taskId: number) => {
    if (confirm("Are you sure you want to delete this task?")) {
      deleteTaskMutation.mutate(taskId);
    }
  };

  const getTasksForList = (taskListId: number) => {
    return tasks.filter(task => task.taskListId === taskListId).sort((a, b) => a.order - b.order);
  };

  const getUnassignedTasks = () => {
    return tasks.filter(task => !task.taskListId).sort((a, b) => a.order - b.order);
  };

  if (templateLoading || taskListsLoading || tasksLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-64 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLocation("/templates")}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Templates
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {template?.name} - Tasks
            </h1>
            <div className="text-gray-600">
              <RichTextDisplay content={template?.description || ''} compact={false} />
            </div>
          </div>
        </div>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
        >
          <div className="flex gap-6 overflow-x-auto pb-4 min-h-[600px]">
          {taskLists.map(taskList => (
            <TaskListCard
              key={taskList.id}
              taskList={taskList}
              tasks={getTasksForList(taskList.id)}
              users={users}
              onEditTask={handleEditTask}
              onDeleteTask={handleDeleteTask}
              onEditTaskList={handleEditTaskList}
              onDeleteTaskList={handleDeleteTaskList}
              onAddTask={handleAddTask}
            />
          ))}

          {/* Unassigned tasks */}
          {getUnassignedTasks().length > 0 && (
            <TaskListCard
              key="unassigned"
              taskList={{
                id: 0,
                templateId: templateIdNum,
                name: "Unassigned",
                order: 999,
                createdAt: new Date(),
                updatedAt: new Date(),
              }}
              tasks={getUnassignedTasks()}
              users={users}
              onEditTask={handleEditTask}
              onDeleteTask={handleDeleteTask}
              onEditTaskList={() => {}}
              onDeleteTaskList={() => {}}
              onAddTask={() => handleAddTask(0)}
            />
          )}

          {/* Add new task list */}
          <Card className="h-fit min-w-[320px] flex-shrink-0 border-2 border-dashed border-gray-300 hover:border-gray-400 transition-colors">
            <CardContent className="p-6">
              {isAddingTaskList ? (
                <div className="space-y-3">
                  <Input
                    placeholder="Task list name"
                    value={newTaskListName}
                    onChange={(e) => setNewTaskListName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleAddTaskList();
                      if (e.key === 'Escape') {
                        setIsAddingTaskList(false);
                        setNewTaskListName("");
                      }
                    }}
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={handleAddTaskList}
                      disabled={!newTaskListName.trim()}
                    >
                      Add List
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setIsAddingTaskList(false);
                        setNewTaskListName("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setIsAddingTaskList(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Task List
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        <DragOverlay>
          {activeTask && (
            <Card className="opacity-90 rotate-2 shadow-lg">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <GripVertical className="h-4 w-4 text-gray-400" />
                  <span className="font-medium">{activeTask.title}</span>
                  <Badge 
                    variant="outline" 
                    className={`text-xs ${priorityColors[activeTask.priority]}`}
                  >
                    {activeTask.priority}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}