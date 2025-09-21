import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QuillEditor } from "@/components/ui/quill-editor";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Plus, X, Bell, Tag } from "lucide-react";
import type { Task, User as UserType, ProjectTaskList } from "@shared/schema";

interface TaskFormData {
  title: string;
  description: string;
  subtasks: string[];
  attachments: string[];
  assigneeId: number | null;
  startDate: string;
  dueDate: string;
  startAfter: number;
  duration: number;
  taskListName: string;
  priority: "Low" | "Medium" | "High";
  status: "todo" | "in_progress" | "completed";
  recurrence: "None" | "Daily" | "Weekly" | "Monthly";
  recurrenceFrequency: number;
  recurrenceEndAfter: number | null;
  retainComments: boolean;
  retainSubtasks: boolean;
  createNextAfterClosing: boolean;
  requiresCompletionComment: boolean;
  reminders: string[];
  tags: string[];
}

export default function ProjectTaskForm() {
  const { projectId, taskId } = useParams<{ projectId: string; taskId?: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [subtaskInput, setSubtaskInput] = useState("");
  const [reminderInput, setReminderInput] = useState("");
  const [tagInput, setTagInput] = useState("");
  
  // Task list dialog states
  const [showTaskListDialog, setShowTaskListDialog] = useState(false);
  const [editingTaskList, setEditingTaskList] = useState<ProjectTaskList | null>(null);

  // Pre-defined tags for autocomplete
  const commonTags = [
    "urgent", "important", "review", "feedback", "approval", "documentation", 
    "testing", "bug", "enhancement", "feature", "maintenance", "optimization",
    "meeting", "research", "design", "development", "deployment", "launch",
    "marketing", "seo", "content", "social", "email", "analytics", "reporting",
    "client", "internal", "external", "training", "support", "backup", "security"
  ];
  
  // Get taskListName from URL params for pre-selection
  const urlParams = new URLSearchParams(window.location.search);
  const preselectedTaskListName = urlParams.get('taskListName') || null;
  
  const [formData, setFormData] = useState<TaskFormData>({
    title: "",
    description: "",
    subtasks: [],
    attachments: [],
    assigneeId: null,
    startDate: "",
    dueDate: "",
    startAfter: 0,
    duration: 1,
    taskListName: preselectedTaskListName || "General Tasks",
    priority: "Medium",
    status: "todo",
    recurrence: "None",
    recurrenceFrequency: 1,
    recurrenceEndAfter: null,
    retainComments: false,
    retainSubtasks: false,
    createNextAfterClosing: false,
    requiresCompletionComment: false,
    reminders: [],
    tags: [],
  });

  const isEdit = !!taskId;
  const projectIdNum = parseInt(projectId || "0");
  const taskIdNum = taskId ? parseInt(taskId) : null;

  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
  });

  const { data: project } = useQuery({
    queryKey: ["/api/projects", projectIdNum],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/projects/${projectIdNum}`);
      return response.json();
    },
    enabled: !!projectIdNum,
  });

  // Get current business calendar settings to store with task
  const { data: businessSettings } = useQuery({
    queryKey: ["/api/business-calendar-settings"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/business-calendar-settings");
      return response.json();
    },
  });

  // Fetch task lists for the project based on its template
  const { data: taskLists = [] } = useQuery({
    queryKey: ["/api/task-lists", project?.templateId],
    queryFn: async () => {
      if (!project?.templateId) return [];
      const response = await apiRequest("GET", `/api/task-lists/${project.templateId}`);
      return response.json();
    },
    enabled: !!project?.templateId,
  });

  // Fetch project task lists
  const { data: projectTaskLists = [] } = useQuery({
    queryKey: ["/api/projects", projectIdNum, "task-lists"],
    enabled: !!projectIdNum,
  }) as { data: ProjectTaskList[] };

  // Task list mutations
  const createTaskListMutation = useMutation({
    mutationFn: async (data: { name: string; description?: string; projectId: number }) => {
      const response = await apiRequest("POST", '/api/project-task-lists', data);
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectIdNum, "task-lists"] });
      setShowTaskListDialog(false);
      setEditingTaskList(null);
      toast({ title: "Task list created successfully" });
      // Auto-select the newly created task list
      if (data && data.name) {
        setFormData(prev => ({ ...prev, taskListName: data.name }));
      }
    },
    onError: () => {
      toast({ title: "Failed to create task list", variant: "destructive" });
    },
  });

  const { data: tasks = [] } = useQuery({
    queryKey: ["/api/projects", projectIdNum, "tasks"],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/projects/${projectIdNum}/tasks`);
      return response.json();
    },
    enabled: !!projectIdNum,
  });

  // Fetch task data when editing
  const { data: existingTask } = useQuery({
    queryKey: ["/api/tasks", parseInt(taskId || "0")],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/tasks/${taskId}`);
      return response.json();
    },
    enabled: isEdit && !!taskId,
  });

  // Update form data when editing or reset when creating new task
  useEffect(() => {
    if (isEdit && existingTask) {
      setFormData({
        title: existingTask.title || "",
        description: existingTask.description || "",
        subtasks: existingTask.subtasks || [],
        attachments: existingTask.attachments || [],
        assigneeId: existingTask.assigneeId || null,
        startDate: existingTask.startDate ? new Date(existingTask.startDate).toISOString().slice(0, 16) : "",
        dueDate: existingTask.dueDate ? new Date(existingTask.dueDate).toISOString().slice(0, 16) : "",
        startAfter: existingTask.startAfter || 0,
        duration: existingTask.duration || 1,
        taskListName: existingTask.taskListName || "General Tasks",
        priority: existingTask.priority || "Medium",
        status: existingTask.status || "todo",
        recurrence: existingTask.recurrence || "None",
        recurrenceFrequency: existingTask.recurrenceFrequency || 1,
        recurrenceEndAfter: existingTask.recurrenceEndAfter || null,
        retainComments: existingTask.retainComments || false,
        retainSubtasks: existingTask.retainSubtasks || false,
        createNextAfterClosing: existingTask.createNextAfterClosing || false,
        requiresCompletionComment: existingTask.requiresCompletionComment || false,
        reminders: existingTask.reminders || [],
        tags: existingTask.tags || [],
      });
    } else if (!isEdit) {
      // Reset form data when creating new task
      setFormData({
        title: "",
        description: "",
        subtasks: [],
        attachments: [],
        assigneeId: null,
        startDate: "",
        dueDate: "",
        startAfter: 0,
        duration: 1,
        taskListName: preselectedTaskListName || "General Tasks",
        priority: "Medium",
        status: "todo",
        recurrence: "None",
        recurrenceFrequency: 1,
        recurrenceEndAfter: null,
        retainComments: false,
        retainSubtasks: false,
        createNextAfterClosing: false,
        requiresCompletionComment: false,
        reminders: [],
        tags: [],
      });
    }
  }, [isEdit, existingTask, preselectedTaskListName]);

  const createTaskMutation = useMutation({
    mutationFn: async (taskData: any) => {
      const response = await apiRequest("POST", `/api/projects/${projectIdNum}/tasks`, {
        ...taskData,
        projectId: projectIdNum,
        startDate: taskData.startDate && taskData.startDate.trim() ? (() => {
          try {
            const date = new Date(taskData.startDate);
            return isNaN(date.getTime()) ? null : date.toISOString();
          } catch {
            return null;
          }
        })() : null,
        dueDate: taskData.dueDate && taskData.dueDate.trim() ? (() => {
          try {
            const date = new Date(taskData.dueDate);
            return isNaN(date.getTime()) ? null : date.toISOString();
          } catch {
            return null;
          }
        })() : null,
        // Store current business calendar settings with the task
        businessSettings: businessSettings || null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectIdNum, "tasks"] });
      toast({
        title: "Success",
        description: "Task created successfully",
      });
      setLocation(`/projects/${projectIdNum}/tasks`);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create task",
        variant: "destructive",
      });
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: async (taskData: any) => {
      const response = await apiRequest("PUT", `/api/tasks/${taskIdNum}`, {
        ...taskData,
        startDate: taskData.startDate && taskData.startDate.trim() ? (() => {
          try {
            const date = new Date(taskData.startDate);
            return isNaN(date.getTime()) ? null : date.toISOString();
          } catch {
            return null;
          }
        })() : null,
        dueDate: taskData.dueDate && taskData.dueDate.trim() ? (() => {
          try {
            const date = new Date(taskData.dueDate);
            return isNaN(date.getTime()) ? null : date.toISOString();
          } catch {
            return null;
          }
        })() : null,
        // Preserve existing business settings when updating task (don't overwrite with current settings)
        businessSettings: existingTask?.businessSettings || businessSettings || null,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects", projectIdNum, "tasks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskIdNum] });
      toast({
        title: "Success",
        description: "Task updated successfully",
      });
      setLocation(`/projects/${projectIdNum}/tasks`);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update task",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast({
        title: "Error",
        description: "Task title is required",
        variant: "destructive",
      });
      return;
    }

    if (isEdit) {
      updateTaskMutation.mutate(formData);
    } else {
      createTaskMutation.mutate(formData);
    }
  };

  const addSubtask = () => {
    if (subtaskInput.trim()) {
      setFormData({
        ...formData,
        subtasks: [...formData.subtasks, subtaskInput.trim()],
      });
      setSubtaskInput("");
    }
  };

  const removeSubtask = (index: number) => {
    setFormData({
      ...formData,
      subtasks: formData.subtasks.filter((_, i) => i !== index),
    });
  };

  const addReminder = () => {
    if (reminderInput.trim() && !formData.reminders.includes(reminderInput.trim())) {
      setFormData({
        ...formData,
        reminders: [...formData.reminders, reminderInput.trim()],
      });
      setReminderInput("");
    }
  };

  const addPredefinedReminder = (reminder: string) => {
    if (!formData.reminders.includes(reminder)) {
      setFormData({
        ...formData,
        reminders: [...formData.reminders, reminder],
      });
    }
  };

  const removeReminder = (index: number) => {
    setFormData({
      ...formData,
      reminders: formData.reminders.filter((_, i) => i !== index),
    });
  };

  const addTag = (tag?: string) => {
    const newTag = tag || tagInput.trim();
    if (newTag && !formData.tags.includes(newTag)) {
      setFormData({
        ...formData,
        tags: [...formData.tags, newTag],
      });
      setTagInput("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter(tag => tag !== tagToRemove),
    });
  };

  // Removed automatic date calculation logic - tasks are now independent
  // Users can manually set start and due dates in the Date Overrides section if needed

  // Remove auto-fill logic - dates should remain empty by default
  // Users can manually set dates in the Date Overrides section if needed



  return (
    <div className="max-w-5xl mx-auto p-4 space-y-4">
        <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                onClick={() => setLocation(`/projects/${projectIdNum}/tasks`)}
                className="flex items-center"
                size="sm"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Tasks
              </Button>
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {isEdit ? "Edit Task" : "Create New Task"}
                </h2>
                <p className="text-sm text-gray-600">Project: {project?.name}</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
          <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Task Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-12">
            {/* Basic Information Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-gray-900">Basic Information</h3>
                <Separator className="flex-1" />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Label htmlFor="task-title" className="text-sm font-medium">Task Name *</Label>
                  <Input
                    id="task-title"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Enter task name"
                    required
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="task-assignee" className="text-sm font-medium">Task Owner</Label>
                  <Select
                    value={formData.assigneeId?.toString() || "unassigned"}
                    onValueChange={(value) =>
                      setFormData({
                        ...formData,
                        assigneeId: value && value !== "unassigned" ? parseInt(value) : null,
                      })
                    }
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Unassigned" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {Array.isArray(users) && users
                        .filter((user: UserType) => {
                          // If project has no departments, show all users
                          if (!project?.departments || project.departments.length === 0) {
                            return true;
                          }
                          // If user has no departments, they can't be assigned to projects with departments
                          if (!user.departments || user.departments.length === 0) {
                            return false;
                          }
                          // Check if user's departments intersect with project's departments
                          return user.departments.some((userDept: string) => 
                            project.departments.includes(userDept)
                          );
                        })
                        .map((user: UserType) => (
                          <SelectItem key={user.id} value={user.id.toString()}>
                            {user.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="md:col-span-2">
                  <Label htmlFor="task-list" className="text-sm font-medium">Task List</Label>
                  <Select
                    value={formData.taskListName}
                    onValueChange={(value) => {
                      if (value === "add-new-task-list") {
                        setEditingTaskList(null);
                        setShowTaskListDialog(true);
                      } else {
                        setFormData({ ...formData, taskListName: value });
                      }
                    }}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="SEO Basics" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="General Tasks">General Tasks</SelectItem>
                      {Array.isArray(taskLists) && taskLists.map((taskList: any) => (
                        <SelectItem key={taskList.id} value={taskList.name}>
                          {taskList.name}
                        </SelectItem>
                      ))}
                      {Array.isArray(projectTaskLists) && projectTaskLists.map((taskList: ProjectTaskList) => (
                        <SelectItem key={`project-${taskList.id}`} value={taskList.name}>
                          {taskList.name}
                        </SelectItem>
                      ))}
                      <Separator />
                      <SelectItem value="add-new-task-list" className="text-blue-600 font-medium">
                        <div className="flex items-center">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Task List
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="priority" className="text-sm font-medium">Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData({ ...formData, priority: value as any })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="High" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Low">
                        <div className="flex items-center">
                          <div className="w-2 h-2 rounded-full bg-green-500 mr-2"></div>
                          Low
                        </div>
                      </SelectItem>
                      <SelectItem value="Medium">
                        <div className="flex items-center">
                          <div className="w-2 h-2 rounded-full bg-yellow-500 mr-2"></div>
                          Medium
                        </div>
                      </SelectItem>
                      <SelectItem value="High">
                        <div className="flex items-center">
                          <div className="w-2 h-2 rounded-full bg-red-500 mr-2"></div>
                          High
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Description Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-gray-900">Description</h3>
                <Separator className="flex-1" />
              </div>
              
              <div>
                <Label htmlFor="task-description" className="text-sm font-medium">Task Description</Label>
                <div className="mt-1">
                  <QuillEditor
                    id="task-description"
                    label=""
                    value={formData.description}
                    onChange={(value) => setFormData({ ...formData, description: value })}
                    placeholder="Enter task description with rich formatting..."
                    height={200}
                  />
                </div>
              </div>
            </div>

            {/* Timeline & Scheduling Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-gray-900">Timeline & Scheduling</h3>
                <Separator className="flex-1" />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="start-after" className="text-sm font-medium">Start After (Days)</Label>
                  <Input
                    id="start-after"
                    type="number"
                    min="0"
                    value={formData.startAfter}
                    onChange={(e) => setFormData({ ...formData, startAfter: parseInt(e.target.value) || 0 })}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Days from today ({new Date().toLocaleDateString()})</p>
                </div>
                <div>
                  <Label htmlFor="duration" className="text-sm font-medium">Duration</Label>
                <Select
                  value={formData.duration.toString()}
                  onValueChange={(value) => setFormData({ ...formData, duration: parseFloat(value) })}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="1 day" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Same day</SelectItem>
                    <SelectItem value="0.125">1 hour</SelectItem>
                    <SelectItem value="0.25">2 hours</SelectItem>
                    <SelectItem value="0.375">3 hours</SelectItem>
                    <SelectItem value="0.5">4 hours</SelectItem>
                    <SelectItem value="0.75">6 hours</SelectItem>
                    <SelectItem value="1">1 day</SelectItem>
                    <SelectItem value="2">2 days</SelectItem>
                    <SelectItem value="3">3 days</SelectItem>
                    <SelectItem value="4">4 days</SelectItem>
                    <SelectItem value="5">5 days</SelectItem>
                    <SelectItem value="6">6 days</SelectItem>
                    <SelectItem value="7">7 days</SelectItem>
                    <SelectItem value="8">8 days</SelectItem>
                    <SelectItem value="9">9 days</SelectItem>
                    <SelectItem value="10">10 days</SelectItem>
                    <SelectItem value="11">11 days</SelectItem>
                    <SelectItem value="12">12 days</SelectItem>
                    <SelectItem value="13">13 days</SelectItem>
                    <SelectItem value="14">14 days</SelectItem>
                    <SelectItem value="15">15 days</SelectItem>
                    <SelectItem value="16">16 days</SelectItem>
                    <SelectItem value="17">17 days</SelectItem>
                    <SelectItem value="18">18 days</SelectItem>
                    <SelectItem value="19">19 days</SelectItem>
                    <SelectItem value="20">20 days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Manual Date Override Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-gray-900">Date Overrides (Optional)</h3>
                <Separator className="flex-1" />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startDate" className="text-sm font-medium">Start Date & Time</Label>
                  <Input
                    id="startDate"
                    type="datetime-local"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Override calculated start time</p>
                </div>

                <div>
                  <Label htmlFor="dueDate" className="text-sm font-medium">Due Date & Time</Label>
                  <Input
                    id="dueDate"
                    type="datetime-local"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Override calculated due time</p>
                </div>
              </div>
            </div>

            {/* Status for edit mode */}
            {isEdit && (
              <div>
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value as any })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To Do</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Completion Requirements */}
            <div>
              <Label>Completion Requirements</Label>
              <div className="mt-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="requires-completion-comment"
                    checked={formData.requiresCompletionComment}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, requiresCompletionComment: checked as boolean })
                    }
                  />
                  <Label htmlFor="requires-completion-comment">
                    Require comment when completing task in projects
                  </Label>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  When enabled, users must add a comment before marking this task as completed in project tasks.
                </p>
              </div>
            </div>

            {/* Subtasks */}
            <div>
              <Label>Subtasks</Label>
              <div className="flex space-x-2 mt-2">
                <Input
                  value={subtaskInput}
                  onChange={(e) => setSubtaskInput(e.target.value)}
                  placeholder="Add a subtask"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSubtask();
                    }
                  }}
                />
                <Button type="button" onClick={addSubtask}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {formData.subtasks.length > 0 && (
                <div className="mt-2 space-y-2">
                  {formData.subtasks.map((subtask, index) => (
                    <div key={index} className="flex items-center justify-between bg-gray-50 p-2 rounded">
                      <span className="text-sm">{subtask}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeSubtask(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Reminders */}
            <div>
              <Label>Reminders</Label>
              <div className="mt-2 space-y-3">
                {/* Quick reminder options */}
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addPredefinedReminder("1 hour before start")}
                  >
                    1 hour before
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addPredefinedReminder("1 day before start")}
                  >
                    1 day before
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addPredefinedReminder("At task start")}
                  >
                    At start
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addPredefinedReminder("At task deadline")}
                  >
                    At deadline
                  </Button>
                </div>

                {/* Custom reminder input */}
                <div className="flex space-x-2">
                  <Input
                    value={reminderInput}
                    onChange={(e) => setReminderInput(e.target.value)}
                    placeholder="Custom reminder (e.g., 30 minutes before)"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addReminder();
                      }
                    }}
                  />
                  <Button type="button" onClick={addReminder}>
                    <Bell className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              
              {formData.reminders.length > 0 && (
                <div className="mt-3 space-y-2">
                  {formData.reminders.map((reminder, index) => (
                    <div key={index} className="flex items-center justify-between bg-blue-50 p-2 rounded">
                      <span className="text-sm flex items-center">
                        <Bell className="h-3 w-3 mr-1" />
                        {reminder}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeReminder(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>


            </div>
          </CardContent>
        </Card>

        {/* Recurrence Settings */}
        <Card>
          <CardHeader>
            <CardTitle>Recurrence Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="recurrence">Recurrence Pattern</Label>
                <Select
                  value={formData.recurrence}
                  onValueChange={(value) => setFormData({ ...formData, recurrence: value as any })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="None">None</SelectItem>
                    <SelectItem value="Daily">Daily</SelectItem>
                    <SelectItem value="Weekly">Weekly</SelectItem>
                    <SelectItem value="Monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {formData.recurrence !== "None" && (
                <>
                  <div>
                    <Label htmlFor="recurrenceFrequency">Frequency</Label>
                    <Input
                      id="recurrenceFrequency"
                      type="number"
                      min="1"
                      value={formData.recurrenceFrequency}
                      onChange={(e) => setFormData({ ...formData, recurrenceFrequency: parseInt(e.target.value) || 1 })}
                    />
                    <p className="text-xs text-muted-foreground">
                      Every {formData.recurrenceFrequency} {formData.recurrence.toLowerCase()}(s)
                    </p>
                  </div>

                  <div>
                    <Label htmlFor="recurrenceEndAfter">End After (occurrences)</Label>
                    <Input
                      id="recurrenceEndAfter"
                      type="number"
                      min="1"
                      value={formData.recurrenceEndAfter || ""}
                      onChange={(e) => setFormData({ ...formData, recurrenceEndAfter: e.target.value ? parseInt(e.target.value) : null })}
                      placeholder="Leave empty for no limit"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="retainComments"
                        checked={formData.retainComments}
                        onCheckedChange={(checked) => setFormData({ ...formData, retainComments: !!checked })}
                      />
                      <Label htmlFor="retainComments" className="text-sm">
                        Retain comments from previous instances
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="retainSubtasks"
                        checked={formData.retainSubtasks}
                        onCheckedChange={(checked) => setFormData({ ...formData, retainSubtasks: !!checked })}
                      />
                      <Label htmlFor="retainSubtasks" className="text-sm">
                        Retain subtask completion status
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="createNextAfterClosing"
                        checked={formData.createNextAfterClosing}
                        onCheckedChange={(checked) => setFormData({ ...formData, createNextAfterClosing: !!checked })}
                      />
                      <Label htmlFor="createNextAfterClosing" className="text-sm">
                        Create next instance automatically when completed
                      </Label>
                    </div>
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tags */}
        <Card>
          <CardHeader>
            <CardTitle>Tags</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Tags */}
            <div>
              <Label className="flex items-center gap-2">
                <Tag className="h-4 w-4" />
                Tags
              </Label>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="Add a tag"
                    onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                  />
                  <Button type="button" onClick={() => addTag()} variant="outline" size="sm">
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                
                {/* Common tags dropdown for quick selection */}
                <Select onValueChange={(value) => addTag(value)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Choose from common tags..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-64 overflow-y-auto">
                    {commonTags.filter(tag => !formData.tags.includes(tag)).map((tag) => (
                      <SelectItem key={tag} value={tag}>
                        {tag}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                {/* Selected tags */}
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="flex items-center gap-1">
                        {tag}
                        <Button
                          type="button"
                          onClick={() => removeTag(tag)}
                          variant="ghost"
                          size="sm"
                          className="h-auto p-0 ml-1"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Action buttons */}
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation(`/projects/${projectIdNum}/tasks`)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={!formData.title.trim() || (isEdit ? updateTaskMutation.isPending : createTaskMutation.isPending)}
          >
            {isEdit ? (updateTaskMutation.isPending ? "Updating..." : "Update Task") : (createTaskMutation.isPending ? "Creating..." : "Create Task")}
          </Button>
        </div>
      </form>

      {/* Task List Creation Dialog */}
      <Dialog open={showTaskListDialog} onOpenChange={setShowTaskListDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Task List</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const name = formData.get("name") as string;
              const description = formData.get("description") as string;

              createTaskListMutation.mutate({
                name,
                description: description || undefined,
                projectId: projectIdNum,
              });
            }}
            className="space-y-4"
          >
            <div>
              <Label htmlFor="taskListName">Task List Name</Label>
              <Input
                id="taskListName"
                name="name"
                placeholder="Enter task list name"
                required
              />
            </div>
            <div>
              <Label htmlFor="taskListDescription">Description (Optional)</Label>
              <Textarea
                id="taskListDescription"
                name="description"
                placeholder="Enter task list description"
                rows={3}
              />
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowTaskListDialog(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createTaskListMutation.isPending}
              >
                {createTaskListMutation.isPending ? "Creating..." : "Create Task List"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}