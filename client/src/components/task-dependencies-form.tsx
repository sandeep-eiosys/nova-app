import { useState } from "react";
import { UseFormReturn } from "react-hook-form";
import { FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Link, Plus, X, GitBranch } from "lucide-react";
import { type Task } from "@shared/schema";

interface TaskDependenciesFormProps {
  form: UseFormReturn<any>;
  availableTasks: Task[];
  currentTaskId?: number;
}

export function TaskDependenciesForm({ form, availableTasks, currentTaskId }: TaskDependenciesFormProps) {
  const [selectedDependency, setSelectedDependency] = useState<number | null>(null);
  const dependencies = form.watch("dependsOn") || [];

  // Filter out current task and already selected dependencies
  const filteredTasks = availableTasks.filter(task => 
    task.id !== currentTaskId && 
    !dependencies.includes(task.id) &&
    task.status !== 'completed' // Don't allow dependencies on completed tasks
  );

  const addDependency = () => {
    if (selectedDependency && !dependencies.includes(selectedDependency)) {
      const newDependencies = [...dependencies, selectedDependency];
      
      // Check for circular dependency
      if (wouldCreateCircularDependency(selectedDependency, currentTaskId, availableTasks)) {
        alert("Cannot add this dependency as it would create a circular dependency chain.");
        return;
      }
      
      form.setValue("dependsOn", newDependencies);
      setSelectedDependency(null);
    }
  };

  const removeDependency = (taskId: number) => {
    const newDependencies = dependencies.filter((id: number) => id !== taskId);
    form.setValue("dependsOn", newDependencies);
  };

  const getTaskTitle = (taskId: number) => {
    const task = availableTasks.find(t => t.id === taskId);
    return task ? `#${task.id} ${task.title}` : `Task #${taskId}`;
  };

  const getTaskStatus = (taskId: number) => {
    const task = availableTasks.find(t => t.id === taskId);
    return task?.status || 'unknown';
  };

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center gap-2">
        <GitBranch className="h-4 w-4" />
        <h4 className="font-medium">Task Dependencies</h4>
      </div>

      <div className="text-sm text-muted-foreground">
        This task will be blocked until all dependent tasks are completed.
      </div>

      {/* Current dependencies */}
      {dependencies.length > 0 && (
        <div className="space-y-2">
          <FormLabel className="text-sm font-medium">Current Dependencies:</FormLabel>
          <div className="flex flex-wrap gap-2">
            {dependencies.map((taskId: number) => (
              <Badge key={taskId} variant="secondary" className="flex items-center gap-1">
                <Link className="h-3 w-3" />
                {getTaskTitle(taskId)}
                <span className={`ml-1 px-1 rounded text-xs ${
                  getTaskStatus(taskId) === 'completed' ? 'bg-green-100 text-green-800' :
                  getTaskStatus(taskId) === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {getTaskStatus(taskId)}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-3 w-3 p-0 ml-1"
                  onClick={() => removeDependency(taskId)}
                >
                  <X className="h-2 w-2" />
                </Button>
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Add new dependency */}
      {filteredTasks.length > 0 && (
        <div className="flex gap-2">
          <div className="flex-1">
            <Select 
              value={selectedDependency?.toString() || ""} 
              onValueChange={(value) => setSelectedDependency(parseInt(value))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a task dependency" />
              </SelectTrigger>
              <SelectContent>
                {filteredTasks.map((task) => (
                  <SelectItem key={task.id} value={task.id.toString()}>
                    <div className="flex items-center gap-2">
                      <span>#{task.id} {task.title}</span>
                      <Badge variant="outline" className="text-xs">
                        {task.status}
                      </Badge>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button 
            type="button" 
            variant="outline" 
            size="sm"
            onClick={addDependency}
            disabled={!selectedDependency}
          >
            <Plus className="h-3 w-3 mr-1" />
            Add
          </Button>
        </div>
      )}

      {filteredTasks.length === 0 && dependencies.length === 0 && (
        <div className="text-sm text-muted-foreground italic">
          No available tasks for dependencies
        </div>
      )}
    </Card>
  );
}

// Helper function to check for circular dependencies
function wouldCreateCircularDependency(
  newDependencyId: number, 
  currentTaskId: number | undefined, 
  allTasks: Task[]
): boolean {
  if (!currentTaskId) return false;
  
  // Simple circular dependency check - could be enhanced for deeper chains
  const newDependencyTask = allTasks.find(t => t.id === newDependencyId);
  if (!newDependencyTask || !newDependencyTask.dependsOn) return false;
  
  return newDependencyTask.dependsOn.includes(currentTaskId);
}