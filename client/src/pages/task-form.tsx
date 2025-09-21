import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useRBAC } from "@/hooks/use-rbac";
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
import { ArrowLeft, Plus, X, Bell, Tag } from "lucide-react";
import type { TemplateTask, TaskList as TaskListType, User as UserType } from "@shared/schema";

interface TaskFormData {
  title: string;
  description: string;
  subtasks: string[];
  attachments: string[];
  defaultAssigneeId: number | null;
  startAfter: number;
  duration: number;
  taskListId: number | null;
  priority: "Low" | "Medium" | "High";
  recurrence: "None" | "Daily" | "Weekly" | "Monthly";
  recurrenceFrequency: number;
  recurrenceEndAfter: number | null;
  retainComments: boolean;
  retainSubtasks: boolean;
  createNextAfterClosing: boolean;
  requiresCompletionComment: boolean;
  reminders: string[];
  tags: string[];
  order: number;
}

export default function TaskForm() {
  const { templateId, taskId } = useParams<{ templateId: string; taskId?: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { canCreateResource, canUpdateResource } = useRBAC();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [subtaskInput, setSubtaskInput] = useState("");
  const [reminderInput, setReminderInput] = useState("");
  const [tagInput, setTagInput] = useState("");

  // Pre-defined tags for autocomplete
  const commonTags = [
    "urgent", "important", "review", "feedback", "approval", "documentation", 
    "testing", "bug", "enhancement", "feature", "maintenance", "optimization",
    "meeting", "research", "design", "development", "deployment", "launch",
    "marketing", "seo", "content", "social", "email", "analytics", "reporting",
    "client", "internal", "external", "training", "support", "backup", "security"
  ];
  
  // Get taskListId from URL params for pre-selection
  const urlParams = new URLSearchParams(window.location.search);
  const preselectedTaskListId = urlParams.get('taskListId') ? parseInt(urlParams.get('taskListId')!) : null;
  
  const [formData, setFormData] = useState<TaskFormData>({
    title: "",
    description: "",
    subtasks: [],
    attachments: [],
    defaultAssigneeId: null,
    startAfter: 0,
    duration: 1,
    taskListId: preselectedTaskListId,
    priority: "Medium",
    recurrence: "None",
    recurrenceFrequency: 1,

    recurrenceEndAfter: null,
    retainComments: false,
    retainSubtasks: false,
    createNextAfterClosing: false,
    requiresCompletionComment: false,
    reminders: [],
    tags: [],
    order: 0,
  });

  const isEdit = !!taskId;
  const templateIdNum = parseInt(templateId || "0");
  const taskIdNum = taskId ? parseInt(taskId) : null;



  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
  });

  const { data: taskLists = [] } = useQuery({
    queryKey: ["/api/task-lists", templateIdNum],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/task-lists/${templateIdNum}`);
      return response.json();
    },
    enabled: !!templateIdNum,
  });

  // Fetch task data when editing
  const { data: existingTask } = useQuery({
    queryKey: ["/api/template-task", parseInt(taskId || "0")],
    queryFn: async () => {
      const response = await apiRequest("GET", `/api/template-task/${taskId}`);
      return response.json();
    },
    enabled: isEdit && !!taskId,
  });

  // Update form data when editing and handle scroll positioning
  useEffect(() => {
    if (isEdit && existingTask) {
      setFormData({
        title: existingTask.title,
        description: existingTask.description || "",
        subtasks: existingTask.subtasks || [],
        attachments: existingTask.attachments || [],
        defaultAssigneeId: existingTask.defaultAssigneeId,
        startAfter: existingTask.startAfter || 0,
        duration: existingTask.duration || 1,
        taskListId: existingTask.taskListId || null,
        priority: existingTask.priority || "Medium",
        recurrence: existingTask.recurrence || "None",
        recurrenceFrequency: existingTask.recurrenceFrequency || 1,

        recurrenceEndAfter: existingTask.recurrenceEndAfter || null,
        retainComments: existingTask.retainComments || false,
        retainSubtasks: existingTask.retainSubtasks || false,
        createNextAfterClosing: existingTask.createNextAfterClosing || false,
        requiresCompletionComment: existingTask.requiresCompletionComment || false,
        reminders: existingTask.reminders || [],
        tags: existingTask.tags || [],
        order: existingTask.order || 0,
      });
    } else if (!isEdit && preselectedTaskListId) {
      // Pre-select the task list from URL params
      setFormData(prev => ({
        ...prev,
        taskListId: preselectedTaskListId
      }));
    }
  }, [isEdit, existingTask, preselectedTaskListId]);

  // Fix scroll issue by forcing reflow after component mount
  useEffect(() => {
    const fixScroll = () => {
      // Reset CSS that might be interfering with scroll
      document.body.style.overflowY = '';
      document.documentElement.style.overflowY = '';
      
      // Force browser to recalculate layout
      const element = document.body;
      const originalTransform = element.style.transform;
      element.style.transform = 'translateZ(0)';
      element.offsetHeight; // Force reflow
      element.style.transform = originalTransform;
      
      // Enable scroll
      setTimeout(() => {
        document.body.style.touchAction = 'auto';
        window.scrollTo(0, 0);
      }, 10);
    };
    
    fixScroll();
    
    // Also run after a delay to catch any late-loading content
    const timeoutId = setTimeout(fixScroll, 500);
    return () => clearTimeout(timeoutId);
  }, []);

  // Add global scroll detection and fix
  useEffect(() => {
    const handleScrollFix = () => {
      document.body.style.overflow = 'auto';
      document.documentElement.style.overflow = 'auto';
    };

    // Listen for attempts to scroll when scroll is broken
    const handleWheel = (e: WheelEvent) => {
      if (window.scrollY === 0 && e.deltaY > 0 && document.body.scrollHeight > window.innerHeight) {
        setTimeout(handleScrollFix, 10);
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    
    return () => {
      window.removeEventListener('wheel', handleWheel);
    };
  }, []);

  const saveMutation = useMutation({
    mutationFn: async (data: TaskFormData) => {
      if (isEdit) {
        const response = await apiRequest("PUT", `/api/template-tasks/${taskIdNum}`, data);
        return response.json();
      } else {
        const response = await apiRequest("POST", "/api/template-tasks", {
          ...data,
          templateId: templateIdNum,
        });
        return response.json();
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/template-tasks", templateIdNum] });
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] }); // Update template task count
      toast({
        title: "Success",
        description: isEdit ? "Task updated successfully" : "Task created successfully",
      });
      setLocation(`/templates/${templateIdNum}/tasks`);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save task",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast({
        title: "Error",
        description: "Task name is required",
        variant: "destructive",
      });
      return;
    }
    saveMutation.mutate(formData);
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
    if (reminderInput.trim()) {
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
    const tagToAdd = tag || tagInput.trim();
    if (tagToAdd && !formData.tags.includes(tagToAdd)) {
      setFormData({
        ...formData,
        tags: [...formData.tags, tagToAdd],
      });
      setTagInput("");
    }
  };

  const removeTag = (index: number) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((_, i) => i !== index),
    });
  };


  return (
    <div className="max-w-5xl mx-auto p-4 space-y-4">
        <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Button
                variant="ghost"
                onClick={() => setLocation(`/templates/${templateIdNum}/tasks`)}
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
                    value={formData.defaultAssigneeId?.toString() || "unassigned"}
                    onValueChange={(value) =>
                      setFormData({
                        ...formData,
                        defaultAssigneeId: value && value !== "unassigned" ? parseInt(value) : null,
                      })
                    }
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Unassigned" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {Array.isArray(users) && users.map((user: UserType) => (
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
                    value={formData.taskListId?.toString() || "unassigned"}
                    onValueChange={(value) =>
                      setFormData({
                        ...formData,
                        taskListId: value && value !== "unassigned" ? parseInt(value) : null,
                      })
                    }
                    disabled={preselectedTaskListId !== null}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select task list" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {Array.isArray(taskLists) && taskLists.map((taskList: TaskListType) => (
                        <SelectItem key={taskList.id} value={taskList.id.toString()}>
                          {taskList.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {preselectedTaskListId !== null && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Task will be added to the selected task list
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="priority" className="text-sm font-medium">Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => setFormData({ ...formData, priority: value as any })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Medium" />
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
            <div className="space-y-4 form-section-spacing">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-gray-900">Description</h3>
                <Separator className="flex-1" />
              </div>
              
              <div>
                <Label htmlFor="task-description" className="text-sm font-medium">Task Description</Label>
                <div className="mt-1 mb-8">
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
              <div>
                <Label htmlFor="priority" className="text-sm font-medium">Priority</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(value: "Low" | "Medium" | "High") =>
                    setFormData({ ...formData, priority: value })
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Medium" />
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

            {/* Recurrence Settings Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-gray-900">Recurrence Settings</h3>
                <Separator className="flex-1" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-2">
                <div>
                  <Label htmlFor="recurrence">Recurrence</Label>
                  <Select
                    value={formData.recurrence}
                    onValueChange={(value: "None" | "Daily" | "Weekly" | "Monthly") => {
                      setFormData({ ...formData, recurrence: value });
                    }}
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
                      <Label htmlFor="recurrence-frequency">
                        Every {formData.recurrence === "Daily" ? "X Days" : formData.recurrence === "Weekly" ? "X Weeks" : "X Months"}
                      </Label>
                      <Input
                        id="recurrence-frequency"
                        type="number"
                        min="1"
                        value={formData.recurrenceFrequency}
                        onChange={(e) => setFormData({ ...formData, recurrenceFrequency: parseInt(e.target.value) || 1 })}
                        placeholder={`Enter number of ${formData.recurrence === "Daily" ? "days" : formData.recurrence === "Weekly" ? "weeks" : "months"}`}
                      />
                    </div>
                    <div>
                      <Label htmlFor="recurrence-end">End After (Occurrences)</Label>
                      <Input
                        id="recurrence-end"
                        type="number"
                        min="1"
                        value={formData.recurrenceEndAfter || ""}
                        onChange={(e) => setFormData({ ...formData, recurrenceEndAfter: e.target.value ? parseInt(e.target.value) : null })}
                        placeholder="Number of times to repeat"
                      />
                    </div>
                  </>
                )}
              </div>
              
              {formData.recurrence !== "None" && (
                <div className="mt-4 space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="retain-comments"
                      checked={formData.retainComments}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, retainComments: checked as boolean })
                      }
                    />
                    <Label htmlFor="retain-comments">Retain comments for subsequent recurrence</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="retain-subtasks"
                      checked={formData.retainSubtasks}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, retainSubtasks: checked as boolean })
                      }
                    />
                    <Label htmlFor="retain-subtasks">Retain subtasks for subsequent recurrence</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="create-next"
                      checked={formData.createNextAfterClosing}
                      onCheckedChange={(checked) =>
                        setFormData({ ...formData, createNextAfterClosing: checked as boolean })
                      }
                    />
                    <Label htmlFor="create-next">Create next recurrence after closing current task</Label>
                  </div>
                </div>
              )}
            </div>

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

            {/* Tags */}
            <div>
              <Label>Tags</Label>
              <div className="flex space-x-2 mt-2">
                <Select
                  value=""
                  onValueChange={(value) => {
                    if (value && value !== "none") {
                      addTag(value);
                    }
                  }}
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select or add tag..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Select a tag</SelectItem>
                    {commonTags.map((tag) => (
                      <SelectItem key={tag} value={tag}>
                        {tag}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="Custom tag..."
                  className="flex-1"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && tagInput.trim()) {
                      e.preventDefault();
                      addTag(tagInput.trim());
                      setTagInput("");
                    }
                  }}
                />
                <Button 
                  type="button" 
                  onClick={() => {
                    if (tagInput.trim()) {
                      addTag(tagInput.trim());
                      setTagInput("");
                    }
                  }}
                  disabled={!tagInput.trim()}
                >
                  <Tag className="h-4 w-4" />
                </Button>
              </div>
              {formData.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {formData.tags.map((tag, index) => (
                    <Badge key={index} variant="secondary" className="flex items-center gap-1">
                      <Tag className="h-3 w-3" />
                      {tag}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeTag(index)}
                        className="ml-1 h-3 w-3 p-0 text-red-600 hover:text-red-800"
                      >
                        <X className="h-2 w-2" />
                      </Button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setLocation(`/templates/${templateIdNum}/tasks`)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving..." : isEdit ? "Update Task" : "Create Task"}
              </Button>
            </div>
          </CardContent>
          </Card>
        </form>
    </div>
  );
}