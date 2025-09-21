import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useRBAC } from "@/hooks/use-rbac";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { RichTextDisplay } from "@/components/ui/rich-text-display";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Edit, Trash2, Users } from "lucide-react";
import type { Department } from "@shared/schema";

export default function Departments() {
  const { user } = useAuth();
  const { canCreateResource, canUpdateResource, canDeleteResource } = useRBAC();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [newDepartment, setNewDepartment] = useState({ name: "", description: "" });
  const [editDepartment, setEditDepartment] = useState({ name: "", description: "" });

  const { data: departments = [], isLoading } = useQuery({
    queryKey: ["/api/departments"],
  });

  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
  });

  const createDepartmentMutation = useMutation({
    mutationFn: async (data: { name: string; description: string }) => {
      const response = await apiRequest("POST", "/api/departments", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
      toast({
        title: "Success",
        description: "Department created successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
      setNewDepartment({ name: "", description: "" });
      setIsAddDialogOpen(false);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create department",
        variant: "destructive",
      });
    },
  });

  const updateDepartmentMutation = useMutation({
    mutationFn: async (data: { id: number; name: string; description: string }) => {
      const response = await apiRequest("PUT", `/api/departments/${data.id}`, {
        name: data.name,
        description: data.description,
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
      toast({
        title: "Success",
        description: "Department updated successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
      setIsEditDialogOpen(false);
      setSelectedDepartment(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update department",
        variant: "destructive",
      });
    },
  });

  const deleteDepartmentMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/departments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
      toast({
        title: "Success",
        description: "Department deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete department",
        variant: "destructive",
      });
    },
  });

  const handleCreateDepartment = () => {
    if (!newDepartment.name.trim()) {
      toast({
        title: "Error",
        description: "Department name is required",
        variant: "destructive",
      });
      return;
    }
    createDepartmentMutation.mutate(newDepartment);
  };

  const handleEditDepartment = (department: Department) => {
    setSelectedDepartment(department);
    setEditDepartment({
      name: department.name,
      description: department.description || "",
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateDepartment = () => {
    if (!selectedDepartment || !editDepartment.name.trim()) {
      toast({
        title: "Error",
        description: "Department name is required",
        variant: "destructive",
      });
      return;
    }
    updateDepartmentMutation.mutate({
      id: selectedDepartment.id,
      name: editDepartment.name,
      description: editDepartment.description,
    });
  };

  const handleDeleteDepartment = (id: number) => {
    if (window.confirm("Are you sure you want to delete this department?")) {
      deleteDepartmentMutation.mutate(id);
    }
  };

  const getUserCountByDepartment = (departmentName: string) => {
    return Array.isArray(users) ? users.filter((user: any) => user.departments?.includes(departmentName)).length : 0;
  };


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
        <h2 className="text-2xl font-bold text-gray-900">Department Management</h2>
        {canCreateResource('departments') && (
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Department
              </Button>
            </DialogTrigger>
          <DialogContent className="dialog-content-standard">
            <DialogHeader>
              <DialogTitle>Add New Department</DialogTitle>
            </DialogHeader>
            <div className="dialog-form-container">
              <div>
                <Label htmlFor="dept-name">Name</Label>
                <Input
                  id="dept-name"
                  value={newDepartment.name}
                  onChange={(e) => setNewDepartment({ ...newDepartment, name: e.target.value })}
                  placeholder="Enter department name"
                />
              </div>
              <div>
                <RichTextEditor
                  label="Description"
                  value={newDepartment.description}
                  onChange={(value) => setNewDepartment({ ...newDepartment, description: value })}
                  placeholder="Enter department description..."
                  height={150}
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateDepartment} disabled={createDepartmentMutation.isPending}>
                  {createDepartmentMutation.isPending ? "Creating..." : "Create"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Users</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.isArray(departments) && departments.map((department: Department) => (
              <TableRow key={department.id}>
                <TableCell>
                  <div className="font-medium text-gray-900">{department.name}</div>
                </TableCell>
                <TableCell>
                  <div className="text-gray-500">
                    {department.description ? (
                <RichTextDisplay 
                  content={department.description} 
                  compact={false}
                  className="line-clamp-3"
                />
                    ) : (
                      <span className="text-gray-400">No description</span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="flex items-center w-fit">
                    <Users className="h-3 w-3 mr-1" />
                    {getUserCountByDepartment(department.name)}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center space-x-2">
                    {canUpdateResource('departments') && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditDepartment(department)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    )}
                    {canDeleteResource('departments') && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteDepartment(department.id)}
                        className="text-red-600 hover:text-red-800"
                        disabled={deleteDepartmentMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                    {!canUpdateResource('departments') && !canDeleteResource('departments') && (
                      <span className="text-gray-400 text-sm">View only</span>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Edit Department Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="dialog-content-standard">
          <DialogHeader>
            <DialogTitle>Edit Department</DialogTitle>
          </DialogHeader>
          <div className="dialog-form-container">
            <div>
              <Label htmlFor="edit-dept-name">Name</Label>
              <Input
                id="edit-dept-name"
                value={editDepartment.name}
                onChange={(e) => setEditDepartment({ ...editDepartment, name: e.target.value })}
                placeholder="Enter department name"
              />
            </div>
            <div>
              <RichTextEditor
                label="Description"
                value={editDepartment.description}
                onChange={(value) => setEditDepartment({ ...editDepartment, description: value })}
                placeholder="Enter department description..."
                height={150}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdateDepartment} disabled={updateDepartmentMutation.isPending}>
                {updateDepartmentMutation.isPending ? "Updating..." : "Update"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}