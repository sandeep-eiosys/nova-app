import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useRBAC } from "@/hooks/use-rbac";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { RichTextDisplay } from "@/components/ui/rich-text-display";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DeleteConfirmationDialog } from "@/components/ui/delete-confirmation-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProjectUserManagement } from "@/components/project-user-management";
import {
  Plus,
  Search,
  FolderOpen,
  Calendar,
  User,
  Play,
  Pause,
  CheckCircle,
  Edit,
  Trash2,
  Settings,
  MoreHorizontal,
  Copy,
  Clock,
  Users,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import type { Project, User as UserType, Client, Template, Department } from "@shared/schema";

export default function Projects() {
  const { user } = useAuth();
  const { canCreateResource, canUpdateResource, canDeleteResource } = useRBAC();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [isUserManagementOpen, setIsUserManagementOpen] = useState(false);
  const [selectedProjectForUserManagement, setSelectedProjectForUserManagement] = useState<Project | null>(null);

  const [newProject, setNewProject] = useState({
    name: "",
    description: "",
    status: "active",
    startDate: new Date().toISOString().split('T')[0],
    endDate: "",
    clientId: null as number | null,
    templateId: null as number | null,
    departments: [] as string[],
  });

  const [editProject, setEditProject] = useState({
    name: "",
    description: "",
    status: "active",
    startDate: "",
    endDate: "",
    clientId: null as number | null,
    templateId: null as number | null,
    departments: [] as string[],
  });

  const { data: projects = [], isLoading } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const { data: users = [] } = useQuery<UserType[]>({
    queryKey: ["/api/users"],
  });

  const { data: clients = [] } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: templates = [] } = useQuery<Template[]>({
    queryKey: ["/api/templates"],
  });

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ["/api/departments"],
  });

  const createProjectMutation = useMutation({
    mutationFn: async (data: typeof newProject) => {
      const projectData = {
        ...data,
        createdBy: user?.id,
        startDate: data.startDate ? new Date(data.startDate) : new Date(),
        endDate: data.endDate ? new Date(data.endDate) : null,
      };
      const response = await apiRequest("POST", "/api/projects", projectData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Success",
        description: "Project created successfully",
      });
      setNewProject({
        name: "",
        description: "",
        status: "active",
        startDate: new Date().toISOString().split('T')[0],
        endDate: "",
        clientId: null,
        templateId: null,
        departments: [],
      });
      setIsCreateDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create project",
        variant: "destructive",
      });
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: async (data: { id: number } & typeof editProject) => {
      const projectData = {
        ...data,
        startDate: data.startDate ? new Date(data.startDate) : new Date(),
        endDate: data.endDate ? new Date(data.endDate) : null,
      };
      const response = await apiRequest("PUT", `/api/projects/${data.id}`, projectData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Success",
        description: "Project updated successfully",
      });
      setEditProject({
        name: "",
        description: "",
        status: "active",
        startDate: "",
        endDate: "",
        clientId: null,
        templateId: null,
        departments: [],
      });
      setIsEditDialogOpen(false);
      setEditingProject(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update project",
        variant: "destructive",
      });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/projects/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Success",
        description: "Project deleted successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete project",
        variant: "destructive",
      });
    },
  });

  const handleCreateProject = () => {
    if (!newProject.name.trim()) {
      toast({
        title: "Error",
        description: "Project name is required",
        variant: "destructive",
      });
      return;
    }
    createProjectMutation.mutate(newProject);
  };

  const handleUpdateProject = () => {
    if (!editProject.name.trim()) {
      toast({
        title: "Error",
        description: "Project name is required",
        variant: "destructive",
      });
      return;
    }
    if (!editingProject) return;
    
    updateProjectMutation.mutate({
      id: editingProject.id,
      ...editProject,
    });
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setEditProject({
      name: project.name,
      description: project.description || "",
      status: project.status || "",
      startDate: project.startDate ? new Date(project.startDate).toISOString().split('T')[0] : "",
      endDate: project.endDate ? new Date(project.endDate).toISOString().split('T')[0] : "",
      clientId: project.clientId || null,
      templateId: project.templateId || null,
      departments: project.departments || [],
    });
    setIsEditDialogOpen(true);
  };

  const handleDeleteProject = (project: Project) => {
    setProjectToDelete(project);
    setIsDeleteDialogOpen(true);
  };

  const handleManageUsers = (project: Project) => {
    setSelectedProjectForUserManagement(project);
    setIsUserManagementOpen(true);
  };

  const confirmDeleteProject = () => {
    if (projectToDelete) {
      deleteProjectMutation.mutate(projectToDelete.id);
      setIsDeleteDialogOpen(false);
      setProjectToDelete(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <Play className="h-4 w-4" />;
      case "on_hold":
        return <Pause className="h-4 w-4" />;
      case "completed":
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800";
      case "on_hold":
        return "bg-yellow-100 text-yellow-800";
      case "completed":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getClientName = (clientId: number | null) => {
    if (!clientId) return "No client";
    const client = clients.find((c: Client) => c.id === clientId);
    return client ? client.name : "Unknown client";
  };

  const getTemplateName = (templateId: number | null) => {
    if (!templateId) return "No template";
    const template = templates.find((t: Template) => t.id === templateId);
    return template ? template.name : "Unknown template";
  };

  const getCreatedByName = (createdBy: number) => {
    const creator = users.find((u: UserType) => u.id === createdBy);
    return creator ? creator.name : "Unknown user";
  };

  const filteredProjects = projects.filter((project: Project) => {
    const matchesSearch = project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         project.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || project.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Projects</h2>
        {canCreateResource('projects') && (
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create Project
              </Button>
            </DialogTrigger>
          <DialogContent className="dialog-content-standard">
            <DialogHeader>
              <DialogTitle>Create New Project</DialogTitle>
            </DialogHeader>
            <div className="dialog-form-container">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="project-name">Project Name *</Label>
                  <Input
                    id="project-name"
                    value={newProject.name}
                    onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                    placeholder="Enter project name"
                  />
                </div>
                <div>
                  <Label htmlFor="project-status">Status</Label>
                  <Select
                    value={newProject.status}
                    onValueChange={(value) => setNewProject({ ...newProject, status: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="on_hold">On Hold</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="project-start">Start Date</Label>
                  <Input
                    id="project-start"
                    type="date"
                    value={newProject.startDate}
                    onChange={(e) => setNewProject({ ...newProject, startDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="project-end">End Date</Label>
                  <Input
                    id="project-end"
                    type="date"
                    value={newProject.endDate}
                    onChange={(e) => setNewProject({ ...newProject, endDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="project-client">Client</Label>
                  <Select
                    value={newProject.clientId?.toString() || "none"}
                    onValueChange={(value) => setNewProject({ ...newProject, clientId: value === "none" ? null : parseInt(value) })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select client" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No client</SelectItem>
                      {clients.map((client: Client) => (
                        <SelectItem key={client.id} value={client.id.toString()}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="project-template">Template</Label>
                  <Select
                    value={newProject.templateId?.toString() || "none"}
                    onValueChange={(value) => setNewProject({ ...newProject, templateId: value === "none" ? null : parseInt(value) })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select template" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No template</SelectItem>
                      {templates.map((template: Template) => (
                        <SelectItem key={template.id} value={template.id.toString()}>
                          {template.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="project-departments">Departments</Label>
                  <div className="space-y-2">
                    <Select
                      value=""
                      onValueChange={(value) => {
                        if (value && !newProject.departments.includes(value)) {
                          setNewProject({ ...newProject, departments: [...newProject.departments, value] });
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Add department..." />
                      </SelectTrigger>
                      <SelectContent>
                      {departments.map((dept: Department) => (
                        <SelectItem key={dept.id} value={dept.name}>
                          {dept.name}
                        </SelectItem>
                      ))}
                      </SelectContent>
                    </Select>
                    <div className="flex flex-wrap gap-1">
                      {newProject.departments.map((dept, index) => (
                        <span key={index} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded flex items-center gap-1">
                          {dept}
                          <button
                            type="button"
                            onClick={() => setNewProject({ 
                              ...newProject, 
                              departments: newProject.departments.filter((_, i) => i !== index) 
                            })}
                            className="ml-1 text-xs hover:text-red-600"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <RichTextEditor
                id="project-description"
                label="Description"
                value={newProject.description}
                onChange={(value) => setNewProject({ ...newProject, description: value })}
                placeholder="Enter project description..."
                height={200}
              />
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateProject} disabled={createProjectMutation.isPending}>
                  {createProjectMutation.isPending ? "Creating..." : "Create Project"}
                </Button>
              </div>
            </div>
          </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            className="pl-10"
            placeholder="Search projects..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="w-full sm:w-48">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="on_hold">On Hold</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Projects Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-gray-50/80">
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Project</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Status</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Client</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Timeline</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Created By</th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    <FolderOpen className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                    <p className="text-lg font-medium">No projects found</p>
                    <p className="text-sm">Create a new project or adjust your filters</p>
                  </td>
                </tr>
              ) : (
                filteredProjects.map((project: Project) => (
                  <tr key={project.id} className="hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => setLocation(`/projects/${project.id}/tasks`)}>
                    <td className="px-6 py-4">
                      <div className="flex items-start space-x-3">
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                            <FolderOpen className="h-5 w-5 text-blue-600" />
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900 truncate">{project.name}</p>
                          {project.description && (
                            <div className="text-sm text-gray-500 line-clamp-2 mt-1">
                              <RichTextDisplay 
                                content={project.description} 
                                compact={false}
                                className=""
                              />
                            </div>
                          )}
                          {getTemplateName(project.templateId) !== "No template" && (
                            <div className="flex items-center mt-2">
                              <Badge variant="secondary" className="text-xs">
                                <Copy className="h-3 w-3 mr-1" />
                                {getTemplateName(project.templateId)}
                              </Badge>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge className={`${getStatusColor(project.status || "")} flex items-center w-fit`}>
                        {getStatusIcon(project.status || "")}
                        <span className="ml-1 capitalize">{project.status?.replace('_', ' ')}</span>
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{getClientName(project.clientId)}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                          {project.startDate ? new Date(project.startDate).toLocaleDateString() : 'Not set'}
                        </div>
                        {project.endDate && (
                          <div className="text-xs text-gray-500 mt-1">
                            Due: {new Date(project.endDate).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <User className="h-4 w-4 mr-2 text-gray-400" />
                        <span className="text-sm text-gray-900">{getCreatedByName(project.createdBy)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-2" onClick={(e) => e.stopPropagation()}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setLocation(`/projects/${project.id}/tasks`)}
                          className="text-gray-600 hover:text-gray-900"
                          data-testid={`view-tasks-${project.id}`}
                        >
                          <Settings className="h-4 w-4" />
                        </Button>
                        {canUpdateResource('projects') && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleManageUsers(project)}
                              className="text-gray-600 hover:text-gray-900"
                              data-testid={`manage-users-${project.id}`}
                            >
                              <Users className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEditProject(project)}
                              className="text-gray-600 hover:text-gray-900"
                              data-testid={`edit-project-${project.id}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        {canDeleteResource('projects') && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-900">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => handleDeleteProject(project)}
                                disabled={deleteProjectMutation.isPending}
                                className="text-red-600"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                        {!canUpdateResource('projects') && !canDeleteResource('projects') && (
                          <span className="text-gray-400 text-sm">View only</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Edit Project Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="dialog-content-standard">
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
          </DialogHeader>
          <div className="dialog-form-container">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-project-name">Project Name *</Label>
                <Input
                  id="edit-project-name"
                  value={editProject.name}
                  onChange={(e) => setEditProject({ ...editProject, name: e.target.value })}
                  placeholder="Enter project name"
                />
              </div>
              <div>
                <Label htmlFor="edit-project-status">Status</Label>
                <Select
                  value={editProject.status}
                  onValueChange={(value) => setEditProject({ ...editProject, status: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="on_hold">On Hold</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="edit-project-start">Start Date</Label>
                <Input
                  id="edit-project-start"
                  type="date"
                  value={editProject.startDate}
                  onChange={(e) => setEditProject({ ...editProject, startDate: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-project-end">End Date</Label>
                <Input
                  id="edit-project-end"
                  type="date"
                  value={editProject.endDate}
                  onChange={(e) => setEditProject({ ...editProject, endDate: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-project-client">Client</Label>
                <Select
                  value={editProject.clientId?.toString() || "none"}
                  onValueChange={(value) => setEditProject({ ...editProject, clientId: value === "none" ? null : parseInt(value) })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select client" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No client</SelectItem>
                    {clients.map((client: Client) => (
                      <SelectItem key={client.id} value={client.id.toString()}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="edit-project-template">Template</Label>
                <Select
                  value={editProject.templateId?.toString() || "none"}
                  onValueChange={(value) => setEditProject({ ...editProject, templateId: value === "none" ? null : parseInt(value) })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select template" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No template</SelectItem>
                    {templates.map((template: Template) => (
                      <SelectItem key={template.id} value={template.id.toString()}>
                        {template.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Label htmlFor="edit-project-departments">Departments</Label>
                <div className="space-y-2">
                  <Select
                    value=""
                    onValueChange={(value) => {
                      if (value && !editProject.departments.includes(value)) {
                        setEditProject({ ...editProject, departments: [...editProject.departments, value] });
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Add department..." />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((dept: Department) => (
                        <SelectItem key={dept.id} value={dept.name}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="flex flex-wrap gap-1">
                    {editProject.departments.map((dept, index) => (
                      <span key={index} className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded flex items-center gap-1">
                        {dept}
                        <button
                          type="button"
                          onClick={() => setEditProject({ 
                            ...editProject, 
                            departments: editProject.departments.filter((_, i) => i !== index) 
                          })}
                          className="ml-1 text-xs hover:text-red-600"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <RichTextEditor
              id="edit-project-description"
              label="Description"
              value={editProject.description}
              onChange={(value) => setEditProject({ ...editProject, description: value })}
              placeholder="Enter project description..."
              height={200}
            />
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateProject} disabled={updateProjectMutation.isPending}>
                {updateProjectMutation.isPending ? "Updating..." : "Update Project"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmationDialog
        isOpen={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        onConfirm={confirmDeleteProject}
        title="Delete Project"
        description="This action cannot be undone. This will permanently delete the project and all its associated tasks, timeline data, and attachments."
        itemName={projectToDelete?.name || ""}
        isDeleting={deleteProjectMutation.isPending}
      />

      {/* User Management Dialog */}
      {selectedProjectForUserManagement && (
        <ProjectUserManagement
          project={selectedProjectForUserManagement}
          isOpen={isUserManagementOpen}
          onClose={() => {
            setIsUserManagementOpen(false);
            setSelectedProjectForUserManagement(null);
          }}
        />
      )}
    </div>
  );
}