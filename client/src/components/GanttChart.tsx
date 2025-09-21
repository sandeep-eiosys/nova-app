import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { User, Calendar, Eye } from "lucide-react";
import { format, differenceInDays, startOfDay, addDays } from "date-fns";
import type { Task, User as UserType, Project } from "@shared/schema";
import { getTimelineDates } from "./TimelineDisplay";
import type { BusinessCalendarSettings } from "@shared/business-calendar";

interface GanttChartProps {
  tasks: Task[];
  users: UserType[];
  projects?: Project[];
  businessSettings?: BusinessCalendarSettings;
  onTaskView?: (task: Task) => void;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case "completed": return "bg-green-500";
    case "in_progress": return "bg-blue-500";
    case "on_hold": return "bg-yellow-500";
    default: return "bg-gray-400";
  }
};

const getPriorityColor = (priority: string) => {
  switch (priority) {
    case "High": return "border-l-red-500";
    case "Medium": return "border-l-yellow-500";
    case "Low": return "border-l-green-500";
    default: return "border-l-gray-400";
  }
};

export function GanttChart({ tasks, users, projects = [], businessSettings, onTaskView }: GanttChartProps) {
  // Calculate timeline dates for all tasks using business calendar logic
  const tasksWithCalculatedDates = tasks.map(task => {
    const project = projects.find(p => p.id === task.projectId) || null;
    const dates = getTimelineDates(task, project, businessSettings);
    return {
      ...task,
      calculatedStartDate: dates.scheduled || dates.started || (dates.due ? addDays(new Date(dates.due), -1) : null),
      calculatedDueDate: dates.due || (dates.scheduled ? addDays(new Date(dates.scheduled), 1) : null)
    };
  });

  // Filter tasks that have either calculated start or due dates
  const tasksWithDates = tasksWithCalculatedDates.filter(task => 
    task.calculatedStartDate || task.calculatedDueDate
  );
  
  if (tasksWithDates.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">No tasks available for Gantt chart view.</p>
          <p className="text-sm text-muted-foreground mt-2">
            Tasks need dates or project timeline information to be displayed.
          </p>
        </CardContent>
      </Card>
    );
  }

  const allDates = tasksWithDates.flatMap(task => [
    task.calculatedStartDate,
    task.calculatedDueDate
  ]).filter(Boolean) as Date[];

  const minDate = startOfDay(new Date(Math.min(...allDates.map(d => d.getTime()))));
  const maxDate = startOfDay(new Date(Math.max(...allDates.map(d => d.getTime()))));
  
  // Add some padding to the date range
  const chartStartDate = addDays(minDate, -2);
  const chartEndDate = addDays(maxDate, 2);
  const totalDays = differenceInDays(chartEndDate, chartStartDate);
  
  // Generate date headers (show every few days based on range)
  const dateHeaders: Date[] = [];
  const step = Math.max(1, Math.floor(totalDays / 10)); // Show ~10 date markers
  for (let i = 0; i <= totalDays; i += step) {
    dateHeaders.push(addDays(chartStartDate, i));
  }

  const getTaskBarStyle = (task: any) => {
    const startDate = task.calculatedStartDate || chartStartDate;
    const endDate = task.calculatedDueDate || addDays(startDate, 1);
    
    const startOffset = Math.max(0, differenceInDays(startDate, chartStartDate));
    const duration = Math.max(1, differenceInDays(endDate, startDate));
    
    const leftPercent = (startOffset / totalDays) * 100;
    const widthPercent = (duration / totalDays) * 100;
    
    return {
      left: `${leftPercent}%`,
      width: `${Math.max(widthPercent, 2)}%`, // Minimum width for visibility
      minWidth: '20px'
    };
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Gantt Chart
          <Badge variant="secondary">
            {tasksWithDates.length} tasks
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          {/* Date Headers */}
          <div className="flex bg-gray-50 border-b sticky top-0 z-10">
            <div className="w-80 px-4 py-2 font-medium border-r bg-gray-50">
              Task
            </div>
            <div className="flex-1 relative min-w-[600px]">
              <div className="flex">
                {dateHeaders.map((date, index) => (
                  <div 
                    key={index}
                    className="flex-1 px-2 py-2 text-xs text-center border-r text-muted-foreground"
                    style={{ minWidth: '60px' }}
                  >
                    {format(date, "MMM d")}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Task Rows */}
          <div className="max-h-[500px] overflow-y-auto">
            {tasksWithDates.map((task) => {
              const assignee = users.find(u => u.id === task.assigneeId);
              
              return (
                <div key={task.id} className="flex border-b hover:bg-gray-50">
                  {/* Task Info Column */}
                  <div className="w-80 px-4 py-3 border-r bg-white sticky left-0 z-5">
                    <div className={`border-l-4 pl-3 ${getPriorityColor(task.priority || "Medium")}`}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-mono text-xs text-muted-foreground">#{task.id}</span>
                        <Badge 
                          variant="outline" 
                          className={`text-xs ${task.status === "completed" ? "bg-green-50 text-green-700" : 
                            task.status === "in_progress" ? "bg-blue-50 text-blue-700" : 
                            task.status === "on_hold" ? "bg-yellow-50 text-yellow-700" : 
                            "bg-gray-50 text-gray-700"}`}
                        >
                          {task.status?.replace("_", " ") || "todo"}
                        </Badge>
                      </div>
                      
                      <h4 className="font-medium text-sm line-clamp-1 mb-1">
                        {task.title}
                      </h4>
                      
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        {assignee ? (
                          <div className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            <span className="truncate max-w-[100px]">{assignee.name}</span>
                          </div>
                        ) : (
                          <span>Unassigned</span>
                        )}
                        
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-5 w-5 p-0"
                          onClick={() => onTaskView?.(task)}
                        >
                          <Eye className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Gantt Bar Column */}
                  <div className="flex-1 relative py-3 min-w-[600px]">
                    <div className="relative h-6">
                      {/* Grid lines */}
                      {dateHeaders.map((_, index) => (
                        <div
                          key={index}
                          className="absolute top-0 bottom-0 w-px bg-gray-200"
                          style={{ left: `${(index / (dateHeaders.length - 1)) * 100}%` }}
                        />
                      ))}
                      
                      {/* Task Bar */}
                      <div
                        className={`absolute top-1 bottom-1 rounded ${getStatusColor(task.status || "todo")} 
                          opacity-80 hover:opacity-100 cursor-pointer transition-opacity
                          flex items-center justify-center text-white text-xs font-medium`}
                        style={getTaskBarStyle(task)}
                        onClick={() => onTaskView?.(task)}
                        title={`${task.title} (${task.status || "todo"})`}
                      >
                        <span className="truncate px-1">
                          {task.title.length > 20 ? `${task.title.slice(0, 20)}...` : task.title}
                        </span>
                      </div>
                    </div>
                    
                    {/* Date labels for this task */}
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      {task.calculatedStartDate && (
                        <span>{format(task.calculatedStartDate, "MMM d")}</span>
                      )}
                      {task.calculatedDueDate && task.calculatedStartDate && (
                        <span>{format(task.calculatedDueDate, "MMM d")}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}