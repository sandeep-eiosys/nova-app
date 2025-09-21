import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useRBAC } from "@/hooks/use-rbac";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { RichTextDisplay } from "@/components/ui/rich-text-display";
import { QuillEditor } from "@/components/ui/quill-editor";
// Removed ReactQuill imports as we're now using simple textareas
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  Calendar,
  Clock,
  User,
  CheckSquare,
  Tag,
  Paperclip,
  MessageSquare,
  Send,
  AlertCircle,
  Save,
  ChevronDown,
  ChevronRight,
  CalendarPlus,
} from "lucide-react";
import { format } from "date-fns";
import { calculateBusinessDueDate } from "@shared/business-date-calculator";

import type {
  Task,
  User as UserType,
  TaskComment,
  Project,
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

// Utility function removed as we're now using simple textareas

// RichTextDisplay component is now imported from @/components/ui/rich-text-display

// Get timeline dates from task data (use stored dates if available, otherwise calculate)
const getTimelineDates = (
  task: Task,
  project: Project,
  businessSettings?: BusinessCalendarSettings | null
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
            taskBusinessSettings as any // Type assertion for businessSettings with nullable holidays
          )
        : taskCreationTime;

    const durationInDays = parseFloat(task.duration?.toString() || "1");
    const dueDate = calculateBusinessDueDate(
      scheduledDate,
      durationInDays,
      taskBusinessSettings as any // Type assertion for businessSettings with nullable holidays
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

// Helper component for completed select item with comment validation
const CompletedSelectItem = ({
  task,
  comments,
}: {
  task: Task | null;
  comments: TaskComment[] | undefined;
}) => {
  const hasComments = comments && comments.length > 0;
  const canComplete = !task?.requiresCompletionComment || hasComments;

  return (
    <SelectItem
      value="completed"
      disabled={!canComplete}
      className={!canComplete ? "opacity-50 cursor-not-allowed" : ""}
    >
      <div className="flex items-center justify-between w-full">
        <span>Completed</span>
        {task?.requiresCompletionComment && !hasComments && (
          <div className="flex items-center gap-1 ml-2">
            <MessageSquare className="h-3 w-3 text-amber-500" />
            <span className="text-xs text-amber-600">Comment needed</span>
          </div>
        )}
        {task?.requiresCompletionComment && hasComments && (
          <div className="flex items-center gap-1 ml-2">
            <CheckSquare className="h-3 w-3 text-green-500" />
            <span className="text-xs text-green-600">Ready</span>
          </div>
        )}
      </div>
    </SelectItem>
  );
};

interface TaskDetailProps {
  taskId: string;
}

export default function TaskDetail({ taskId }: TaskDetailProps) {
  const { user } = useAuth();
  const { userRole, canUpdateResource, isMember } = useRBAC();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const [newComment, setNewComment] = useState("");
  const [isAddingComment, setIsAddingComment] = useState(false);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [showAssigneePopover, setShowAssigneePopover] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<string | null>(null);
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);

  // Fix scroll issue after component mount
  useEffect(() => {
    const fixScroll = () => {
      // Reset CSS that might be interfering with scroll
      document.body.style.overflowY = "";
      document.documentElement.style.overflowY = "";

      // Force browser to recalculate layout
      const element = document.body;
      const originalTransform = element.style.transform;
      element.style.transform = "translateZ(0)";
      element.offsetHeight; // Force reflow
      element.style.transform = originalTransform;

      // Enable scroll and trigger events
      setTimeout(() => {
        document.body.style.touchAction = "auto";
        window.dispatchEvent(new Event("resize"));
      }, 10);
    };

    fixScroll();

    // Also run after task data loads
    const timeoutId = setTimeout(fixScroll, 500);
    return () => clearTimeout(timeoutId);
  }, []);

  // Add scroll detection and auto-fix
  useEffect(() => {
    const handleScrollFix = () => {
      document.body.style.overflow = "auto";
      document.documentElement.style.overflow = "auto";
    };

    // Auto-fix when user tries to scroll but can't
    const handleWheel = (e: WheelEvent) => {
      if (
        window.scrollY === 0 &&
        e.deltaY > 0 &&
        document.body.scrollHeight > window.innerHeight
      ) {
        setTimeout(handleScrollFix, 10);
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: true });

    return () => {
      window.removeEventListener("wheel", handleWheel);
    };
  }, []);

  // Form state for editing
  const [editedTask, setEditedTask] = useState({
    title: "",
    description: "",
    status: "todo" as "todo" | "in_progress" | "completed" | "on_hold",
    priority: "Medium" as "Low" | "Medium" | "High",
    assigneeId: null as number | null,
    startDate: "",
    dueDate: "",
    subtasks: [] as string[],
    tags: [] as string[],
    attachments: [] as string[],
  });

  // Separate state for description editing
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [tempDescription, setTempDescription] = useState("");

  // Due date extension state
  const [isExtensionDialogOpen, setIsExtensionDialogOpen] = useState(false);
  const [extensionData, setExtensionData] = useState({
    newDueDate: "",
    reason: "",
    comment: "",
  });

  const taskIdNum = parseInt(taskId);

  // Queries
  const { data: task, isLoading: taskLoading } = useQuery<Task>({
    queryKey: ["/api/tasks", taskIdNum],
    enabled: !!taskIdNum,
  });

  const { data: comments = [], isLoading: commentsLoading } = useQuery<
    TaskComment[]
  >({
    queryKey: ["/api/tasks", taskIdNum, "comments"],
    enabled: !!taskIdNum,
  });

  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
  });

  const { data: project } = useQuery<Project>({
    queryKey: ["/api/projects", task?.projectId],
    enabled: !!task?.projectId,
  });

  const { data: businessSettings } = useQuery<BusinessCalendarSettings>({
    queryKey: ["/api/business-calendar-settings"],
  });

  // Check if user can edit this task (members can only edit tasks assigned to them)
  const canEditTask = () => {
    if (!task || !user) return false;

    // Admins and managers can edit any task
    if (userRole === "admin" || userRole === "manager") return true;

    // Members can only edit tasks assigned to them
    if (userRole === "member") {
      return task.assigneeId === user.id;
    }

    return false;
  };

  // Initialize form data when task loads
  useEffect(() => {
    if (task) {
      setEditedTask({
        title: task.title || "",
        description: task.description || "",
        status: task.status || "todo",
        priority: task.priority || "Medium",
        assigneeId: task.assigneeId || null,
        startDate: task.startDate
          ? new Date(task.startDate).toISOString().slice(0, 16)
          : "",
        dueDate: task.dueDate
          ? new Date(task.dueDate).toISOString().slice(0, 16)
          : "",
        subtasks: task.subtasks || [],
        tags: [], // Tasks don't have tags property in schema
        attachments: task.attachments || [],
      });
    }
  }, [task]);

  // Mutations
  const updateTaskMutation = useMutation({
    mutationFn: async (updates: Partial<Task>) => {
      const response = await apiRequest(
        "PUT",
        `/api/tasks/${taskIdNum}`,
        updates
      );
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskIdNum] });
      queryClient.invalidateQueries({
        queryKey: ["/api/projects", task?.projectId, "tasks"],
      });
      toast({
        title: "Task updated successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: (error) => {
      toast({ title: "Failed to update task", variant: "destructive" });
    },
  });

  const addCommentMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest(
        "POST",
        `/api/tasks/${taskIdNum}/comments`,
        { content }
      );
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/tasks", taskIdNum, "comments"],
      });
      setNewComment("");
      setIsAddingComment(false);
      toast({
        title: "Comment added successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: (error) => {
      toast({ title: "Failed to add comment", variant: "destructive" });
    },
  });

  // Due date extension mutation
  const extendDueDateMutation = useMutation({
    mutationFn: async (data: {
      newDueDate: string;
      reason: string;
      comment: string;
    }) => {
      const response = await apiRequest(
        "PUT",
        `/api/tasks/${taskIdNum}/extend-due-date`,
        data
      );
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks", taskIdNum] });
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      setIsExtensionDialogOpen(false);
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

  // Auto-save function that will be called when any field changes
  const autoSaveTask = (fieldUpdates: Partial<typeof editedTask>) => {
    if (!task) return;

    const updatedTask = { ...editedTask, ...fieldUpdates };

    // Check if completing a task that requires a comment
    if (
      task.requiresCompletionComment &&
      updatedTask.status === "completed" &&
      Array.isArray(comments) &&
      comments.length === 0
    ) {
      setIsAddingComment(true);
      setIsCommentsOpen(true);
      toast({
        title: "Comment Required",
        description:
          "This task requires a completion comment before marking as done.",
        variant: "destructive",
      });
      return;
    }

    const updates: Partial<Task> = {
      ...updatedTask,
      startDate: updatedTask.startDate ? new Date(updatedTask.startDate) : null,
      dueDate: updatedTask.dueDate ? new Date(updatedTask.dueDate) : null,
    };

    updateTaskMutation.mutate(updates);
  };

  // Handle field changes with auto-save
  const handleFieldChange = (field: string, value: any) => {
    const updates = { [field]: value };
    setEditedTask((prev) => ({ ...prev, ...updates }));
    autoSaveTask(updates);
  };

  // Handle status change with assignee check
  const handleStatusChange = (newStatus: string) => {
    // Show confirmation dialog for completion
    if (newStatus === "completed") {
      setShowCompletionDialog(true);
      return;
    }

    // If task is unassigned and status is changing to in_progress or completed
    if (
      !editedTask.assigneeId &&
      (newStatus === "in_progress" || newStatus === "completed")
    ) {
      setPendingStatus(newStatus);
      setShowAssigneePopover(true);
      return;
    }

    // Check if we need to set start date automatically
    const updates: any = { status: newStatus };
    if (
      editedTask.status === "todo" &&
      (newStatus === "in_progress" || newStatus === "completed") &&
      !editedTask.startDate
    ) {
      const nowIST = new Date(
        new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
      );
      updates.startDate = nowIST.toISOString().slice(0, 16);
    }

    // Update with automatic start date if needed
    if (Object.keys(updates).length > 1) {
      setEditedTask((prev) => ({ ...prev, ...updates }));
      autoSaveTask(updates);
    } else {
      handleFieldChange("status", newStatus);
    }
  };

  // Handle assignee selection in popover
  const handleAssigneeSelection = (assigneeId: number | null) => {
    setShowAssigneePopover(false);

    if (pendingStatus && assigneeId) {
      // Update both assignee and status
      const updates: any = {
        assigneeId: assigneeId,
        status: pendingStatus as "todo" | "in_progress" | "completed",
      };

      // If changing from 'todo' to any active status and no start date exists, set it to now (IST)
      if (
        editedTask.status === "todo" &&
        (pendingStatus === "in_progress" || pendingStatus === "completed") &&
        !editedTask.startDate
      ) {
        const nowIST = new Date(
          new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
        );
        updates.startDate = nowIST.toISOString().slice(0, 16);
      }

      setEditedTask((prev) => ({ ...prev, ...updates }));
      autoSaveTask(updates);
    }

    setPendingStatus(null);
  };

  // Handle completion confirmation
  const handleCompletionConfirm = () => {
    // Check if completing a task that requires a comment
    if (
      task?.requiresCompletionComment &&
      Array.isArray(comments) &&
      comments.length === 0
    ) {
      setIsAddingComment(true);
      setIsCommentsOpen(true);
      setShowCompletionDialog(false);
      toast({
        title: "Comment Required",
        description:
          "This task requires a completion comment before marking as done.",
        variant: "destructive",
      });
      return;
    }

    // Proceed with completion
    const updates: any = { status: "completed" };
    if (editedTask.status === "todo" && !editedTask.startDate) {
      const nowIST = new Date(
        new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
      );
      updates.startDate = nowIST.toISOString().slice(0, 16);
    }

    setEditedTask((prev) => ({ ...prev, ...updates }));
    autoSaveTask(updates);
    setShowCompletionDialog(false);
  };

  const handleCompletionCancel = () => {
    setShowCompletionDialog(false);
  };

  const handleAddComment = () => {
    if (!newComment.trim()) {
      toast({
        title: "Please enter a comment",
        variant: "destructive",
      });
      return;
    }
    addCommentMutation.mutate(newComment.trim());
  };

  const handleEditDescription = () => {
    setIsEditingDescription(true);
    setTempDescription(editedTask.description);
  };

  const handleSaveDescription = () => {
    handleFieldChange("description", tempDescription);
    setIsEditingDescription(false);
    setTempDescription("");
  };

  const handleCancelDescription = () => {
    setIsEditingDescription(false);
    setTempDescription("");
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

    extendDueDateMutation.mutate({
      newDueDate: extensionData.newDueDate,
      reason: extensionData.reason.trim(),
      comment: extensionData.comment.trim(),
    });
  };

  const handleBack = () => {
    if (task?.projectId) {
      setLocation(`/projects/${task.projectId}/tasks`);
    } else {
      setLocation("/dashboard");
    }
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
      case "Low":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "High":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return {
      date: format(date, "MMM d, yyyy"),
      time: format(date, "h:mm a"),
    };
  };

  const assignee = Array.isArray(users)
    ? users.find((u: UserType) => u.id === task?.assigneeId)
    : undefined;

  if (taskLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-4 w-1/3"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="container mx-auto py-6">
        <Card>
          <CardContent className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Task not found
            </h3>
            <p className="text-gray-500 mb-4">
              The task you're looking for doesn't exist.
            </p>
            <Button onClick={handleBack}>Go Back</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={handleBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">Task #{task.id}</h1>
          {project && typeof project === "object" && "name" in project && (
            <p className="text-sm text-gray-500">
              Project:{" "}
              <span className="font-medium">{(project as any).name}</span>
            </p>
          )}
        </div>
        {updateTaskMutation.isPending && (
          <div className="flex items-center text-sm text-gray-500">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
            Saving...
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content - Task Edit Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Comments Section - Moved to top */}
          <Collapsible open={isCommentsOpen} onOpenChange={setIsCommentsOpen}>
            <Card>
              <CollapsibleTrigger asChild>
                <CardHeader className="cursor-pointer hover:bg-gray-50">
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-5 w-5" />
                      Comments ({Array.isArray(comments) ? comments.length : 0})
                      {task && task.requiresCompletionComment && (
                        <Badge variant="outline" className="text-xs">
                          Required for completion
                        </Badge>
                      )}
                    </div>
                    {isCommentsOpen ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </CardTitle>
                </CardHeader>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <CardContent className="space-y-4">
                  {/* Add Comment */}
                  {(isAddingComment ||
                    !task?.requiresCompletionComment ||
                    task?.status !== "completed") && (
                    <div className="space-y-3">
                      <Label>Add a comment</Label>
                      <Textarea
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Write your comment..."
                        className="min-h-[100px] resize-none"
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={handleAddComment}
                          disabled={
                            !newComment.trim() || addCommentMutation.isPending
                          }
                          size="sm"
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          <Send className="h-4 w-4 mr-2" />
                          {addCommentMutation.isPending
                            ? "Adding..."
                            : "Add Comment"}
                        </Button>
                        {isAddingComment && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsAddingComment(false)}
                          >
                            Cancel
                          </Button>
                        )}
                      </div>
                    </div>
                  )}

                  <Separator />

                  {/* Comments List */}
                  {commentsLoading ? (
                    <div className="space-y-3">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="animate-pulse">
                          <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                          <div className="h-16 bg-gray-200 rounded"></div>
                        </div>
                      ))}
                    </div>
                  ) : !Array.isArray(comments) || comments.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <MessageSquare className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                      No comments yet
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {(Array.isArray(comments) &&
                        comments.map((comment: TaskComment) => {
                          const commentUser = Array.isArray(users)
                            ? users.find(
                                (u: UserType) => u.id === comment.userId
                              )
                            : undefined;
                          return (
                            <div
                              key={comment.id}
                              className="border rounded-lg p-4 bg-gray-50"
                            >
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <User className="h-4 w-4 text-gray-500" />
                                  <span className="font-medium text-sm">
                                    {commentUser?.name || "Unknown User"}
                                  </span>
                                  {comment.isCarriedOver && (
                                    <Badge
                                      variant="outline"
                                      className="text-xs"
                                    >
                                      Carried Over
                                    </Badge>
                                  )}
                                </div>
                                <span className="text-xs text-gray-500">
                                  {comment.createdAt &&
                                    format(
                                      new Date(comment.createdAt),
                                      "MMM d, yyyy 'at' h:mm a"
                                    )}
                                </span>
                              </div>
                              <RichTextDisplay content={comment.content} />
                            </div>
                          );
                        })) ||
                        []}
                    </div>
                  )}
                </CardContent>
              </CollapsibleContent>
            </Card>
          </Collapsible>

          {/* Task Details Form */}
          <Card>
            <CardHeader>
              <CardTitle>Task Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Title */}
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={editedTask.title}
                  onChange={(e) => handleFieldChange("title", e.target.value)}
                  className="mt-1"
                  disabled={!canEditTask()}
                />
              </div>

              {/* Description */}
              <div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="description">Description</Label>
                  {!isEditingDescription && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleEditDescription}
                      className="text-xs"
                      disabled={!canEditTask()}
                    >
                      {editedTask.description
                        ? "Edit Description"
                        : "Add Description"}
                    </Button>
                  )}
                </div>

                {isEditingDescription ? (
                  <div className="space-y-2">
                    <QuillEditor
                      value={tempDescription}
                      onChange={setTempDescription}
                      placeholder="Task description..."
                      className="mt-1"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={handleSaveDescription}
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Save Description
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCancelDescription}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-1 min-h-[120px] p-3 border rounded-md bg-gray-50">
                    {editedTask.description ? (
                      <RichTextDisplay content={editedTask.description} />
                    ) : (
                      <p className="text-gray-500 italic">
                        No description yet. Click "Add Description" to add one.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Status and Priority Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={editedTask.status}
                    onValueChange={handleStatusChange}
                    disabled={!canEditTask()}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todo">To Do</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <CompletedSelectItem task={task} comments={comments} />
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={editedTask.priority}
                    onValueChange={(value) =>
                      handleFieldChange("priority", value)
                    }
                    disabled={!canEditTask()}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Low">Low</SelectItem>
                      <SelectItem value="Medium">Medium</SelectItem>
                      <SelectItem value="High">High</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Assignee */}
              <div>
                <Label htmlFor="assignee">Assignee</Label>
                <Select
                  value={editedTask.assigneeId?.toString() || "unassigned"}
                  onValueChange={(value) =>
                    handleFieldChange(
                      "assigneeId",
                      value === "unassigned" ? null : parseInt(value)
                    )
                  }
                  disabled={!canEditTask()}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select assignee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {Array.isArray(users) &&
                      users.map((user: UserType) => (
                        <SelectItem key={user.id} value={user.id.toString()}>
                          {user.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Dates Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startDate">Start Date & Time</Label>
                  <Input
                    id="startDate"
                    type="datetime-local"
                    value={editedTask.startDate}
                    onChange={(e) =>
                      handleFieldChange("startDate", e.target.value)
                    }
                    className="mt-1"
                    disabled={!canEditTask()}
                  />
                </div>

                <div>
                  <Label htmlFor="dueDate">Due Date & Time</Label>
                  <Input
                    id="dueDate"
                    type="datetime-local"
                    value={editedTask.dueDate}
                    onChange={(e) =>
                      handleFieldChange("dueDate", e.target.value)
                    }
                    className="mt-1"
                    disabled={!canEditTask()}
                  />
                </div>
              </div>

              {/* Due Date Extension */}
              {task && task.dueDate && task.status !== "completed" && (
                <div className="border-l-4 border-l-blue-400 pl-4 bg-blue-50 p-4 rounded-md">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-blue-900">
                        Due Date Extension
                      </h4>
                      {task.dueDateExtended ? (
                        <div className="mt-2 space-y-1">
                          <p className="text-sm text-blue-700">
                            <span className="font-medium">
                              Original due date:
                            </span>{" "}
                            {task.originalDueDate &&
                              format(
                                new Date(task.originalDueDate),
                                "MMM d, yyyy 'at' h:mm a"
                              )}
                          </p>
                          <p className="text-sm text-blue-700">
                            <span className="font-medium">Extended to:</span>{" "}
                            {task.dueDate &&
                              format(
                                new Date(task.dueDate),
                                "MMM d, yyyy 'at' h:mm a"
                              )}
                          </p>
                          {task.dueDateExtensionReason && (
                            <p className="text-sm text-blue-700">
                              <span className="font-medium">Reason:</span>{" "}
                              {task.dueDateExtensionReason}
                            </p>
                          )}
                          <Badge variant="secondary" className="mt-2">
                            Due date has been extended
                          </Badge>
                        </div>
                      ) : (
                        <p className="text-sm text-blue-700 mt-1">
                          One-time due date extension available
                        </p>
                      )}
                    </div>
                    {!task.dueDateExtended && canEditTask() && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setIsExtensionDialogOpen(true)}
                        className="text-blue-600 border-blue-200 hover:bg-blue-100"
                      >
                        <CalendarPlus className="h-4 w-4 mr-2" />
                        Extend Due Date
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Subtasks */}
              <div>
                <Label>Subtasks</Label>
                <div className="mt-1 space-y-2">
                  {editedTask.subtasks.map((subtask, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        value={subtask}
                        onChange={(e) => {
                          const newSubtasks = [...editedTask.subtasks];
                          newSubtasks[index] = e.target.value;
                          handleFieldChange("subtasks", newSubtasks);
                        }}
                        placeholder={`Subtask ${index + 1}`}
                        disabled={!canEditTask()}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const newSubtasks = editedTask.subtasks.filter(
                            (_, i) => i !== index
                          );
                          handleFieldChange("subtasks", newSubtasks);
                        }}
                        disabled={!canEditTask()}
                      >
                        ×
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handleFieldChange("subtasks", [
                        ...editedTask.subtasks,
                        "",
                      ])
                    }
                    disabled={!canEditTask()}
                  >
                    Add Subtask
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar - Task Info */}
        <div className="space-y-6">
          {/* Current Status Display */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Current Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Badge className={getStatusColor(task?.status || "todo")}>
                  {task?.status?.replace("_", " ") || "To Do"}
                </Badge>
                <Badge className={getPriorityColor(task?.priority || "Medium")}>
                  {task?.priority || "Medium"}
                </Badge>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700 mb-1 block">
                  Assigned to
                </Label>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-gray-500" />
                  <span className="text-sm">
                    {assignee ? assignee.name : "Unassigned"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Timeline & Dates */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(() => {
                // Calculate timeline dates using the same logic as the task list
                const timelineDates =
                  task && project
                    ? getTimelineDates(task, project, businessSettings)
                    : null;

                return (
                  <>
                    <div>
                      <Label className="text-sm font-medium text-gray-700 mb-1 block">
                        Start Date
                      </Label>
                      {timelineDates?.scheduled ? (
                        <div className="text-sm">
                          <div className="font-medium">
                            {format(timelineDates.scheduled, "MMM d, yyyy")}
                          </div>
                          <div className="text-gray-500">
                            {format(timelineDates.scheduled, "h:mm a")}
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">Not set</span>
                      )}
                    </div>

                    <div>
                      <Label className="text-sm font-medium text-gray-700 mb-1 block">
                        Due Date
                      </Label>
                      {timelineDates?.due ? (
                        <div className="text-sm">
                          <div className="font-medium">
                            {format(timelineDates.due, "MMM d, yyyy")}
                          </div>
                          <div className="text-gray-500">
                            {format(timelineDates.due, "h:mm a")}
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">Not set</span>
                      )}
                    </div>
                  </>
                );
              })()}

              <div>
                <Label className="text-sm font-medium text-gray-700 mb-1 block">
                  Created
                </Label>
                <span className="text-sm text-gray-600">
                  {task?.createdAt &&
                    format(new Date(task.createdAt), "MMM d, yyyy 'at' h:mm a")}
                </span>
              </div>

              {task?.updatedAt && task.updatedAt !== task.createdAt && (
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-1 block">
                    Last Updated
                  </Label>
                  <span className="text-sm text-gray-600">
                    {format(
                      new Date(task.updatedAt),
                      "MMM d, yyyy 'at' h:mm a"
                    )}
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Task List Info */}
          {task?.taskListName && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Organization</CardTitle>
              </CardHeader>
              <CardContent>
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-1 block">
                    Task List
                  </Label>
                  <span className="text-sm text-gray-600">
                    {task.taskListName}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Assignee Selection Dialog */}
      <Dialog open={showAssigneePopover} onOpenChange={setShowAssigneePopover}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Task</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              This task needs to be assigned before changing status to "
              {pendingStatus?.replace("_", " ")}".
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
                    </Button>
                  ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowAssigneePopover(false);
                  setPendingStatus(null);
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
            {task && (
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-gray-800">
                  #{task.id} {task.title}
                </p>
                {task.requiresCompletionComment &&
                  comments &&
                  comments.length === 0 && (
                    <p className="text-xs text-amber-600 mt-1">
                      ⚠️ This task requires a completion comment. Please add one
                      first.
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

      {/* Due Date Extension Dialog */}
      <Dialog
        open={isExtensionDialogOpen}
        onOpenChange={setIsExtensionDialogOpen}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Extend Due Date</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              You can extend the due date for this task one time only. Please
              provide a new due date and reason for the extension.
            </p>

            {task && task.dueDate && (
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm">
                  <span className="font-medium">Current due date:</span>{" "}
                  {format(new Date(task.dueDate), "MMM d, yyyy 'at' h:mm a")}
                </p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <Label htmlFor="newDueDate">New Due Date & Time</Label>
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
                  min={
                    task?.dueDate
                      ? new Date(task.dueDate).toISOString().slice(0, 16)
                      : ""
                  }
                />
              </div>

              <div>
                <Label htmlFor="extensionReason">Reason for Extension</Label>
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
                    <SelectItem value="complexity">
                      Task more complex than expected
                    </SelectItem>
                    <SelectItem value="dependencies">
                      Waiting on dependencies
                    </SelectItem>
                    <SelectItem value="resources">
                      Resource constraints
                    </SelectItem>
                    <SelectItem value="scope_change">Scope change</SelectItem>
                    <SelectItem value="technical_issues">
                      Technical issues
                    </SelectItem>
                    <SelectItem value="client_request">
                      Client request
                    </SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="extensionComment">
                  Detailed Comment (Required)
                </Label>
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
                {extendDueDateMutation.isPending
                  ? "Extending..."
                  : "Extend Due Date"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
