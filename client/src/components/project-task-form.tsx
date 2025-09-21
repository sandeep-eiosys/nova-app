import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  CalendarIcon,
  Plus,
  X,
  Save,
  ArrowLeft,
  MessageSquare,
  Repeat,
  GitBranch,
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import {
  insertTaskSchema,
  type Task,
  type User,
  type Project,
  TaskComment,
} from "@shared/schema";
import ReactQuill from "react-quill";
import "react-quill/dist/quill.snow.css";

// Quill modules configuration
const quillModules = {
  toolbar: [
    ["bold", "italic", "underline", "strike"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["clean"],
  ],
};

const quillFormats = [
  "bold",
  "italic",
  "underline",
  "strike",
  "list",
  "bullet",
];
import { TaskRecurrenceForm } from "@/components/task-recurrence-form";
import { TaskDependenciesForm } from "@/components/task-dependencies-form";
import { TaskComments } from "@/components/task-comments";

// Extended schema to include new fields
const extendedTaskSchema = insertTaskSchema.extend({
  isRecurring: z.boolean().default(false),
  recurrenceFrequency: z.enum(["daily", "weekly", "monthly"]).optional(),
  recurrenceCount: z.number().min(1).max(100).optional(),
  dependsOn: z.array(z.number()).default([]),
  subtasks: z.array(z.string()).default([]),
  attachments: z.array(z.string()).default([]),
});

type ExtendedTaskFormData = z.infer<typeof extendedTaskSchema>;

interface ProjectTaskFormProps {
  task?: Task;
  projectId: number;
  onSuccess: () => void;
  onCancel: () => void;
}

export function ProjectTaskForm({
  task,
  projectId,
  onSuccess,
  onCancel,
}: ProjectTaskFormProps) {
  const [subtaskInput, setSubtaskInput] = useState("");
  const [attachmentInput, setAttachmentInput] = useState("");
  const queryClient = useQueryClient();

  const form = useForm<ExtendedTaskFormData>({
    resolver: zodResolver(extendedTaskSchema),
    defaultValues: {
      projectId,
      title: task?.title || "",
      description: task?.description || "",
      assigneeId: task?.assigneeId || null,
      status: task?.status || "todo",
      priority: task?.priority || "Medium",
      dueDate: task?.dueDate ? new Date(task.dueDate) : undefined,
      subtasks: task?.subtasks || [],
      attachments: task?.attachments || [],
      isRecurring: task?.isRecurring || false,
      recurrenceFrequency: task?.recurrenceFrequency,
      recurrenceCount: task?.recurrenceCount || undefined,
      dependsOn: task?.dependsOn || [],
    },
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ["/api/users"],
    queryFn: () => apiRequest("GET", "/api/users"),
  });

  const { data: projectTasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/projects", projectId, "tasks"],
    queryFn: () => apiRequest("GET", `/api/projects/${projectId}/tasks`),
  });

  const createTaskMutation = useMutation({
    mutationFn: (data: ExtendedTaskFormData) =>
      apiRequest("POST", `/api/projects/${projectId}/tasks`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/projects", projectId, "tasks"],
      });
      onSuccess();
    },
  });

  const updateTaskMutation = useMutation({
    mutationFn: (data: ExtendedTaskFormData) =>
      apiRequest("PUT", `/api/projects/${projectId}/tasks/${task?.id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/api/projects", projectId, "tasks"],
      });
      onSuccess();
    },
  });

  const onSubmit = async (data: ExtendedTaskFormData) => {
    // Check if task is being marked as completed and requires mandatory comment
    if (data.status === "completed" && task?.requiresCompletionComment) {
      // Check if there are any comments for this task
      try {
        const comments: TaskComment[] = await apiRequest(
          "GET",
          `/api/tasks/${task.id}/comments`
        );
        if (!comments || comments.length === 0) {
          alert(
            "This task requires a comment before it can be marked as completed. Please add a comment in the Comments tab."
          );
          return;
        }
      } catch (error) {
        throw error;
      }
    }

    if (task) {
      updateTaskMutation.mutate(data);
    } else {
      createTaskMutation.mutate(data);
    }
  };

  const addSubtask = () => {
    if (subtaskInput.trim()) {
      const currentSubtasks = form.getValues("subtasks");
      form.setValue("subtasks", [...currentSubtasks, subtaskInput.trim()]);
      setSubtaskInput("");
    }
  };

  const removeSubtask = (index: number) => {
    const currentSubtasks = form.getValues("subtasks");
    form.setValue(
      "subtasks",
      currentSubtasks.filter((_, i) => i !== index)
    );
  };

  const addAttachment = () => {
    if (attachmentInput.trim()) {
      const currentAttachments = form.getValues("attachments");
      form.setValue("attachments", [
        ...currentAttachments,
        attachmentInput.trim(),
      ]);
      setAttachmentInput("");
    }
  };

  const removeAttachment = (index: number) => {
    const currentAttachments = form.getValues("attachments");
    form.setValue(
      "attachments",
      currentAttachments.filter((_, i) => i !== index)
    );
  };

  const handleSubtaskKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addSubtask();
    }
  };

  const handleAttachmentKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addAttachment();
    }
  };

  const activeUsers = users.filter((u) => u.isActive);

  return (
    <Card className="w-full max-w-5xl mx-auto">
      <CardHeader className="pb-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back
          </Button>
        </div>
        <CardTitle className="text-lg">
          {task ? "Edit Task" : "Create New Task"}
        </CardTitle>
        <CardDescription className="text-sm">
          {task
            ? "Update task details and settings"
            : "Add a new task to the project"}
        </CardDescription>
      </CardHeader>

      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <Tabs defaultValue="basic" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="basic" className="text-sm">
                  Basic Info
                </TabsTrigger>
                <TabsTrigger value="recurrence" className="text-sm">
                  <Repeat className="h-3 w-3 mr-1" />
                  Recurrence
                </TabsTrigger>
                <TabsTrigger value="dependencies" className="text-sm">
                  <GitBranch className="h-3 w-3 mr-1" />
                  Dependencies
                </TabsTrigger>
                {task && (
                  <TabsTrigger value="comments" className="text-sm">
                    <MessageSquare className="h-3 w-3 mr-1" />
                    Comments
                  </TabsTrigger>
                )}
              </TabsList>

              <TabsContent value="basic" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel className="text-sm font-medium">
                          Task Title *
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="Enter task title" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="priority"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">
                          Priority
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value || "Medium"}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Medium" />
                            </SelectTrigger>
                          </FormControl>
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
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">
                        Description
                      </FormLabel>
                      <FormControl>
                        <ReactQuill
                          theme="snow"
                          value={field.value || ""}
                          onChange={field.onChange}
                          placeholder="Describe the task..."
                          modules={quillModules}
                          formats={quillFormats}
                          style={{ height: "180px", marginBottom: "2rem" }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="assigneeId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">
                          Assignee
                        </FormLabel>
                        <Select
                          onValueChange={(value) =>
                            field.onChange(
                              value === "none" ? null : parseInt(value)
                            )
                          }
                          value={field.value?.toString() || "none"}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Unassigned" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="none">Unassigned</SelectItem>
                            {activeUsers.map((user) => (
                              <SelectItem
                                key={user.id}
                                value={user.id.toString()}
                              >
                                {user.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">
                          Status
                        </FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value || "todo"}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="todo">To Do</SelectItem>
                            <SelectItem value="in_progress">
                              In Progress
                            </SelectItem>
                            <SelectItem value="completed">
                              Completed
                              {task?.requiresCompletionComment && (
                                <span className="text-xs text-orange-600 ml-1">
                                  *requires comment
                                </span>
                              )}
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Due Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant={"outline"}
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value ? (
                                format(field.value, "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) =>
                              date < new Date() &&
                              date.toDateString() !== new Date().toDateString()
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Subtasks */}
                <div className="space-y-2">
                  <FormLabel>Subtasks</FormLabel>
                  <div className="flex gap-2">
                    <Input
                      value={subtaskInput}
                      onChange={(e) => setSubtaskInput(e.target.value)}
                      onKeyDown={handleSubtaskKeyPress}
                      placeholder="Add a subtask and press Enter"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addSubtask}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  {form.watch("subtasks").length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {form.watch("subtasks").map((subtask, index) => (
                        <Badge
                          key={index}
                          variant="secondary"
                          className="flex items-center gap-1"
                        >
                          {subtask}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-3 w-3 p-0"
                            onClick={() => removeSubtask(index)}
                          >
                            <X className="h-2 w-2" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Attachments */}
                <div className="space-y-2">
                  <FormLabel>Attachments</FormLabel>
                  <div className="flex gap-2">
                    <Input
                      value={attachmentInput}
                      onChange={(e) => setAttachmentInput(e.target.value)}
                      onKeyDown={handleAttachmentKeyPress}
                      placeholder="Add attachment URL and press Enter"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addAttachment}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  {form.watch("attachments").length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {form.watch("attachments").map((attachment, index) => (
                        <Badge
                          key={index}
                          variant="secondary"
                          className="flex items-center gap-1"
                        >
                          {attachment}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-3 w-3 p-0"
                            onClick={() => removeAttachment(index)}
                          >
                            <X className="h-2 w-2" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="recurrence">
                <TaskRecurrenceForm form={form} />
              </TabsContent>

              <TabsContent value="dependencies">
                <TaskDependenciesForm
                  form={form}
                  availableTasks={projectTasks}
                  currentTaskId={task?.id}
                />
              </TabsContent>

              {task && (
                <TabsContent value="comments">
                  <TaskComments taskId={task.id} users={users} />
                </TabsContent>
              )}
            </Tabs>

            <div className="flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createTaskMutation.isPending || updateTaskMutation.isPending
                }
              >
                <Save className="h-4 w-4 mr-1" />
                {task ? "Update Task" : "Create Task"}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
