import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useRBAC } from "@/hooks/use-rbac";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Users,
  UserPlus,
  UserMinus,
  Shield,
  Building2,
  X,
  AlertTriangle,
} from "lucide-react";
import type { Project, User as UserType, Task, Contact } from "@shared/schema";

interface ProjectUserManagementProps {
  project: Project;
  isOpen: boolean;
  onClose: () => void;
}

interface UserWithTasks extends UserType {
  assignedTasksCount: number;
  assignedTasks: Task[];
}

export function ProjectUserManagement({
  project,
  isOpen,
  onClose,
}: ProjectUserManagementProps) {
  const { user } = useAuth();
  const { isAdmin } = useRBAC();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // State
  const [selectedUsers, setSelectedUsers] = useState<number[]>(
    project.teamMembers || []
  );
  const [selectedProjectManager, setSelectedProjectManager] = useState<
    number | null
  >(project.projectManagerId || null);
  const [selectedContactIds, setSelectedContactIds] = useState<number[]>(
    project.contactIds || []
  );
  const [userToRemove, setUserToRemove] = useState<UserWithTasks | null>(null);
  const [migrationUserId, setMigrationUserId] = useState<number | null>(null);
  const [migrationComment, setMigrationComment] = useState("");
  const [showMigrationDialog, setShowMigrationDialog] = useState(false);

  // Queries
  const { data: users = [] } = useQuery<UserType[]>({
    queryKey: ["/api/users"],
  });
  const { data: allContacts = [] } = useQuery<Contact[]>({
    queryKey: ["/api/contacts"],
  });
  const { data: clients = [] } = useQuery({ queryKey: ["/api/clients"] });
  const { data: projectTasks = [] } = useQuery<Task[]>({
    queryKey: ["/api/tasks", { projectId: project.id }],
  });

  // Update project mutation
  const updateProjectMutation = useMutation({
    mutationFn: async (updates: Partial<Project>) => {
      await apiRequest("PUT", `/api/projects/${project.id}`, updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Success",
        description: "Project team updated successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update project team",
        variant: "destructive",
      });
    },
  });

  // Migrate tasks mutation
  const migrateTasksMutation = useMutation({
    mutationFn: async ({
      fromUserId,
      toUserId,
      comment,
    }: {
      fromUserId: number;
      toUserId: number;
      comment: string;
    }) => {
      await apiRequest("POST", `/api/projects/${project.id}/migrate-tasks`, {
        fromUserId,
        toUserId,
        comment,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tasks"] });
      toast({
        title: "Success",
        description: "Tasks migrated successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to migrate tasks",
        variant: "destructive",
      });
    },
  });

  // Reset state when project changes
  useEffect(() => {
    setSelectedUsers(project.teamMembers || []);
    setSelectedProjectManager(project.projectManagerId || null);
    setSelectedContactIds(project.contactIds || []);
  }, [project]);

  // Filter users based on role requirements
  const nonAdminUsers = users.filter(
    (u: UserType) => u.role !== "admin" && u.id !== project.createdBy
  );
  const managerUsers = users.filter((u: UserType) => u.role === "manager");
  const managerAndMemberUsers = users.filter(
    (u: UserType) =>
      (u.role === "manager" || u.role === "member") &&
      u.id !== project.createdBy
  );
  const teamMembers = managerAndMemberUsers.filter((u: UserType) =>
    selectedUsers.includes(u.id)
  );

  // Get client contacts (not users!)
  const clientContacts = project.clientId
    ? allContacts.filter(
        (contact: Contact) => contact.clientId === project.clientId
      )
    : [];
  const availableClientContacts = clientContacts.filter(
    (contact: Contact) => !selectedContactIds.includes(contact.id)
  );
  const selectedContacts = clientContacts.filter((contact: Contact) =>
    selectedContactIds.includes(contact.id)
  );

  const projectManager = managerUsers.find(
    (u: UserType) => u.id === selectedProjectManager
  );

  const handleAddUser = (userId: number) => {
    if (!selectedUsers.includes(userId)) {
      setSelectedUsers([...selectedUsers, userId]);
    }
  };

  const handleRemoveUser = (userId: number) => {
    const userTasks = projectTasks.filter(
      (task: Task) => task.assigneeId === userId
    );
    const user = users.find((u: UserType) => u.id === userId);
    if (!user) return;

    const userWithTasks: UserWithTasks = {
      ...user,
      assignedTasksCount: userTasks.length,
      assignedTasks: userTasks,
    };

    if (userTasks.length > 0) {
      setUserToRemove(userWithTasks);
      setShowMigrationDialog(true);
    } else {
      setSelectedUsers(selectedUsers.filter((id) => id !== userId));
    }
  };

  const handleAddContact = (contactId: number) => {
    if (!selectedContactIds.includes(contactId)) {
      setSelectedContactIds([...selectedContactIds, contactId]);
    }
  };

  const handleRemoveContact = (contactId: number) => {
    setSelectedContactIds(selectedContactIds.filter((id) => id !== contactId));
  };

  const handleConfirmMigration = async () => {
    if (!userToRemove || !migrationUserId) return;

    try {
      await migrateTasksMutation.mutateAsync({
        fromUserId: userToRemove.id,
        toUserId: migrationUserId,
        comment: migrationComment,
      });

      // Remove user after successful migration
      setSelectedUsers(selectedUsers.filter((id) => id !== userToRemove.id));

      // Clear migration state
      setUserToRemove(null);
      setMigrationUserId(null);
      setMigrationComment("");
      setShowMigrationDialog(false);
    } catch (error) {
      // Error handled by mutation
    }
  };

  const handleSkipMigration = () => {
    if (!userToRemove) return;

    // Just remove the user without migrating tasks
    setSelectedUsers(selectedUsers.filter((id) => id !== userToRemove.id));

    // Clear migration state
    setUserToRemove(null);
    setShowMigrationDialog(false);
  };

  const handleSaveChanges = () => {
    updateProjectMutation.mutate({
      teamMembers: selectedUsers,
      projectManagerId: selectedProjectManager,
      contactIds: selectedContactIds,
    });
  };

  const hasChanges =
    JSON.stringify(selectedUsers.sort()) !==
      JSON.stringify((project.teamMembers || []).sort()) ||
    selectedProjectManager !== project.projectManagerId ||
    JSON.stringify(selectedContactIds.sort()) !==
      JSON.stringify((project.contactIds || []).sort());

  // Check if user has permission to update projects
  const { canUpdateResource } = useRBAC();
  const canUpdateProjects = canUpdateResource(
    "projects",
    project.createdBy === user?.id
  );

  if (!canUpdateProjects) return null;

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Manage Project Team - {project.name}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Project Manager Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Shield className="h-5 w-5" />
                  Project Manager
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="project-manager">
                    Select Project Manager
                  </Label>
                  <Select
                    value={selectedProjectManager?.toString() || "none"}
                    onValueChange={(value) =>
                      setSelectedProjectManager(
                        value === "none" ? null : parseInt(value)
                      )
                    }
                  >
                    <SelectTrigger data-testid="select-project-manager">
                      <SelectValue placeholder="Select a project manager" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No project manager</SelectItem>
                      {managerUsers.map((user: UserType) => (
                        <SelectItem key={user.id} value={user.id.toString()}>
                          {user.name} ({user.email}) - {user.role}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {projectManager && (
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-blue-600" />
                      <span className="font-medium">{projectManager.name}</span>
                      <Badge variant="secondary">{projectManager.email}</Badge>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Team Members Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="h-5 w-5" />
                  Team Members ({teamMembers.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="add-user">Add Team Member</Label>
                  <Select
                    onValueChange={(value) =>
                      value && handleAddUser(parseInt(value))
                    }
                  >
                    <SelectTrigger data-testid="select-add-team-member">
                      <SelectValue placeholder="Select a user to add" />
                    </SelectTrigger>
                    <SelectContent>
                      {managerAndMemberUsers
                        .filter(
                          (user: UserType) => !selectedUsers.includes(user.id)
                        )
                        .map((user: UserType) => (
                          <SelectItem key={user.id} value={user.id.toString()}>
                            {user.name} ({user.email}) - {user.role}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  {teamMembers.map((member: UserType) => {
                    const taskCount = projectTasks.filter(
                      (task: Task) => task.assigneeId === member.id
                    ).length;
                    return (
                      <div
                        key={member.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage
                              src={member.profilePictureUrl || undefined}
                              alt={member.name}
                            />
                            <AvatarFallback>
                              {member.name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-medium">{member.name}</div>
                            <div className="text-sm text-gray-500">
                              {member.email}
                            </div>
                          </div>
                          {taskCount > 0 && (
                            <Badge variant="outline">
                              {taskCount} task{taskCount !== 1 ? "s" : ""}
                            </Badge>
                          )}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveUser(member.id)}
                          data-testid={`remove-team-member-${member.id}`}
                        >
                          <UserMinus className="h-4 w-4" />
                        </Button>
                      </div>
                    );
                  })}
                  {teamMembers.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      No team members assigned to this project
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Client Users Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Building2 className="h-5 w-5" />
                  Contacts ({selectedContacts.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="add-contact">Add Contact</Label>
                  <Select
                    onValueChange={(value) =>
                      value && handleAddContact(parseInt(value))
                    }
                  >
                    <SelectTrigger data-testid="select-add-contact">
                      <SelectValue placeholder="Select a contact to add" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableClientContacts.length === 0 ? (
                        <SelectItem value="none" disabled>
                          {!project.clientId ? "Select a client first" : "No more contacts available"}
                        </SelectItem>
                      ) : (
                        availableClientContacts.map((contact: Contact) => (
                          <SelectItem
                            key={contact.id}
                            value={contact.id.toString()}
                          >
                            {contact.name}{" "}
                            {contact.email && `(${contact.email})`}{" "}
                            {contact.position && `- ${contact.position}`}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  {selectedContacts.map((contact: Contact) => (
                    <div
                      key={contact.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <div className="font-medium">{contact.name}</div>
                        <div className="text-sm text-gray-500">
                          {contact.email && contact.email}
                          {contact.position && ` • ${contact.position}`}
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRemoveContact(contact.id)}
                        data-testid={`remove-contact-${contact.id}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  {selectedContacts.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      {!project.clientId
                        ? "Select a client first to add contacts"
                        : "No contacts assigned to this project"}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <Separator />

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveChanges}
              disabled={!hasChanges || updateProjectMutation.isPending}
              data-testid="save-project-team-changes"
            >
              {updateProjectMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Task Migration Dialog */}
      <AlertDialog
        open={showMigrationDialog}
        onOpenChange={setShowMigrationDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Migrate Tasks
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4">
                <p>
                  <strong>{userToRemove?.name}</strong> has{" "}
                  <strong>{userToRemove?.assignedTasksCount}</strong> task(s)
                  assigned in this project. What would you like to do with these
                  tasks?
                </p>

                {userToRemove?.assignedTasks &&
                  userToRemove.assignedTasks.length > 0 && (
                    <div className="max-h-32 overflow-y-auto border rounded p-2 bg-gray-50">
                      <div className="text-sm font-medium mb-2">
                        Assigned Tasks:
                      </div>
                      {userToRemove.assignedTasks.map((task: Task) => (
                        <div key={task.id} className="text-sm py-1">
                          • {task.title}
                        </div>
                      ))}
                    </div>
                  )}

                <div className="space-y-3">
                  <div>
                    <Label htmlFor="migration-user">Migrate tasks to:</Label>
                    <Select
                      value={migrationUserId?.toString() || ""}
                      onValueChange={(value) =>
                        setMigrationUserId(value ? parseInt(value) : null)
                      }
                    >
                      <SelectTrigger data-testid="select-migration-user">
                        <SelectValue placeholder="Select a user to migrate tasks to" />
                      </SelectTrigger>
                      <SelectContent>
                        {managerAndMemberUsers
                          .filter(
                            (user: UserType) => user.id !== userToRemove?.id
                          )
                          .map((user: UserType) => (
                            <SelectItem
                              key={user.id}
                              value={user.id.toString()}
                            >
                              {user.name} ({user.email}) - {user.role}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="migration-comment">
                      Migration comment (required):
                    </Label>
                    <Textarea
                      id="migration-comment"
                      value={migrationComment}
                      onChange={(e) => setMigrationComment(e.target.value)}
                      placeholder="Explain why tasks are being migrated..."
                      data-testid="input-migration-comment"
                    />
                  </div>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleSkipMigration}>
              Remove User Without Migration
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmMigration}
              disabled={
                !migrationUserId ||
                !migrationComment.trim() ||
                migrateTasksMutation.isPending
              }
              data-testid="confirm-task-migration"
            >
              {migrateTasksMutation.isPending
                ? "Migrating..."
                : "Migrate Tasks"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
