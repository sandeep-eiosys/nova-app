import { isPast, format } from "date-fns";
import { Calendar, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  calculateTaskStartDate,
  calculateTaskDueDate,
  BusinessCalendarSettings,
} from "@shared/business-calendar";
import type { Task, Project } from "@shared/schema";

// Get timeline dates with business calendar calculation
export const getTimelineDates = (
  task: Task,
  project: Project | null,
  businessSettings?: BusinessCalendarSettings
) => {
  // Direct dates if set
  const scheduled = task.scheduledDate ? new Date(task.scheduledDate) : null;
  const started = task.actualStartDate ? new Date(task.actualStartDate) : task.startDate ? new Date(task.startDate) : null;
  const due = task.dueDate ? new Date(task.dueDate) : null;
  const completed = task.completedDate ? new Date(task.completedDate) : null;

  // If no business settings or dates, use simple calculation
  if (!businessSettings || (!due && !scheduled)) {
    return { scheduled, started, due, completed };
  }

  // Calculate dates using business calendar if needed
  let calculatedScheduled = scheduled;
  let calculatedDue = due;

  if (!scheduled && !due && task.startAfter !== undefined && task.duration !== undefined && project) {
    // Calculate based on project start date and task settings
    const projectStart = project.startDate ? new Date(project.startDate) : new Date();
    calculatedScheduled = calculateTaskStartDate(projectStart, task.startAfter || 0, businessSettings);
    calculatedDue = calculateTaskDueDate(calculatedScheduled, task.duration || 1, businessSettings);
  }

  return {
    scheduled: calculatedScheduled,
    started,
    due: calculatedDue,
    completed,
  };
};

// Get colors based on task performance
export const getNodePerformanceColor = (
  nodeKey: string,
  task: Task,
  dates: ReturnType<typeof getTimelineDates>
) => {
  const currentStatus = task.status || "todo";

  switch (nodeKey) {
    case "scheduled":
      return {
        bg: "bg-blue-50",
        border: "border-blue-200",
        text: "text-blue-700",
      };

    case "started":
      if (currentStatus === "on_hold") {
        return {
          bg: "bg-yellow-50",
          border: "border-yellow-200",
          text: "text-yellow-700",
        };
      }
      return {
        bg: "bg-green-50",
        border: "border-green-200",
        text: "text-green-700",
      };

    case "due":
      if (currentStatus === "completed") {
        // Check if completed on time
        const wasOnTime = !dates.completed || !dates.due || dates.completed <= dates.due;
        return wasOnTime
          ? {
              bg: "bg-green-50",
              border: "border-green-200",
              text: "text-green-700",
            }
          : {
              bg: "bg-red-50",
              border: "border-red-200",
              text: "text-red-700",
            };
      }
      
      // Check if overdue
      if (dates.due && isPast(dates.due)) {
        return {
          bg: "bg-red-50",
          border: "border-red-200",
          text: "text-red-700",
        };
      }
      
      return {
        bg: "bg-gray-50",
        border: "border-gray-200",
        text: "text-gray-700",
      };

    case "completed":
      return {
        bg: "bg-green-50",
        border: "border-green-200",
        text: "text-green-700",
      };

    default:
      return {
        bg: "bg-gray-50",
        border: "border-gray-200",
        text: "text-gray-400",
      };
  }
};

interface TimelineDisplayProps {
  task: Task;
  project: Project | null;
  businessSettings?: BusinessCalendarSettings;
}

export const TimelineDisplay = ({
  task,
  project,
  businessSettings,
}: TimelineDisplayProps) => {
  if (!project)
    return (
      <span className="text-sm text-muted-foreground">No project data</span>
    );

  const dates = getTimelineDates(task, project, businessSettings);
  const currentStatus = task.status || "todo";

  // Define timeline nodes with their status progression
  const timelineNodes = [
    {
      key: "scheduled",
      label: "Scheduled",
      date: dates.scheduled,
      isActive: true, // Always show scheduled
      isPassed: currentStatus !== "todo",
      isCurrent: false,
    },
    {
      key: "started",
      label: "Started",
      date: dates.started,
      isActive:
        currentStatus === "in_progress" ||
        currentStatus === "completed" ||
        currentStatus === "on_hold",
      isPassed: currentStatus === "completed",
      isCurrent: currentStatus === "in_progress" || currentStatus === "on_hold",
    },
    {
      key: "due",
      label: "Due",
      date: dates.due,
      isActive: true, // Always show due date
      isPassed: currentStatus === "completed",
      isCurrent: false,
      isOverdue: dates.due ? isPast(dates.due) && currentStatus !== "completed" : false,
    },
    {
      key: "completed",
      label: "Completed",
      date: dates.completed,
      isActive: currentStatus === "completed",
      isPassed: false,
      isCurrent: currentStatus === "completed",
    },
  ];

  return (
    <div className="p-2 min-w-[300px]">
      {/* Timeline Line with Nodes */}
      <div className="relative">
        {/* Base horizontal line - positioned to connect node centers */}
        <div
          className="absolute top-3 h-0.5 bg-gray-300"
          style={{
            left: `calc(${100 / (timelineNodes.length - 1) / 2}% - 4px)`,
            width: `calc(${100 - 100 / (timelineNodes.length - 1)}% + 8px)`,
          }}
        ></div>

        {/* Timeline nodes */}
        <div className="flex justify-between relative">
          {timelineNodes.map((node, index) => {
            const colors = node.isActive
              ? getNodePerformanceColor(node.key, task, dates)
              : {
                  bg: "bg-gray-50",
                  border: "border-gray-200",
                  text: "text-gray-400",
                };

            return (
              <div
                key={node.key}
                className="flex flex-col items-center relative z-10"
              >
                {/* Node circle with performance-based colors */}
                <div
                  className={`
                  w-6 h-6 rounded-full border-2 transition-all
                  ${colors.bg} ${colors.border}
                `}
                ></div>

                {/* Node label */}
                <div
                  className={`
                  mt-1 text-xs font-medium text-center
                  ${node.isActive ? colors.text : "text-gray-400"}
                `}
                >
                  {node.label}
                </div>

                {/* Date/time display */}
                <div
                  className={`
                  mt-0.5 text-xs text-center w-18
                  ${
                    node.isActive
                      ? `${colors.text} font-medium`
                      : "text-gray-400"
                  }
                `}
                >
                  {node.date ? (
                    <>
                      <div>{format(node.date, "MMM d")}</div>
                      {node.key === "scheduled" && (
                        <div className="text-xs opacity-75">
                          {format(node.date, "h:mm a")}
                        </div>
                      )}
                    </>
                  ) : (
                    <div>--</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};