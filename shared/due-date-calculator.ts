import { addDays, format } from 'date-fns';
import { 
  calculateBusinessDueDate,
  isWorkingDay,
  DEFAULT_BUSINESS_SETTINGS
} from './business-calendar';

export interface DueDateCalculationParams {
  startDate: Date;
  duration: number; // Duration in business days
  businessSettings?: any; // Use any to avoid type conflicts
}

/**
 * Calculate due date for a task based on business calendar settings
 */
export function calculateTaskDueDate({
  startDate,
  duration,
  businessSettings = DEFAULT_BUSINESS_SETTINGS
}: DueDateCalculationParams): Date {
  // Convert database format to business calendar format
  const calendarSettings = {
    workingHours: {
      startTime: businessSettings?.workingHoursStart || "10:00",
      endTime: businessSettings?.workingHoursEnd || "19:00"
    },
    workingDays: businessSettings?.workingDays?.map((day: string | number) => 
      typeof day === 'string' ? parseInt(day) : day
    ) || [1,2,3,4,5,6],
    offSaturdays: (businessSettings?.offSaturdays as 'none' | '2nd-4th' | 'all') || '2nd-4th',
    holidays: businessSettings?.holidays || []
  };

  return calculateBusinessDueDate(startDate, duration, calendarSettings);
}

/**
 * Calculate scheduled date based on task creation date (today) and startAfter days
 * Tasks are now independent from project start dates
 */
export function calculateScheduledDate(
  _projectStartDate: Date, // Deprecated parameter - keeping for API compatibility
  startAfterDays: number,
  businessSettings?: any
): Date {
  // Use current date (today) as the base for task scheduling
  const today = new Date();
  
  return calculateTaskDueDate({
    startDate: today,
    duration: startAfterDays,
    businessSettings
  });
}

/**
 * Check if a date falls on a working day
 */
export function isTaskWorkingDay(
  date: Date,
  businessSettings: any = DEFAULT_BUSINESS_SETTINGS
): boolean {
  const calendarSettings = {
    workingHours: {
      startTime: businessSettings?.workingHoursStart || "10:00",
      endTime: businessSettings?.workingHoursEnd || "19:00"
    },
    workingDays: businessSettings?.workingDays?.map((day: string | number) => 
      typeof day === 'string' ? parseInt(day) : day
    ) || [1,2,3,4,5,6],
    offSaturdays: (businessSettings?.offSaturdays as 'none' | '2nd-4th' | 'all') || '2nd-4th',
    holidays: businessSettings?.holidays || []
  };

  return isWorkingDay(date, calendarSettings);
}

/**
 * Format due date with overdue status
 */
export function formatDueDateWithStatus(dueDate: Date | null): {
  formattedDate: string;
  isOverdue: boolean;
  status: 'on-time' | 'due-soon' | 'overdue';
} {
  if (!dueDate) {
    return {
      formattedDate: 'No due date',
      isOverdue: false,
      status: 'on-time'
    };
  }

  const now = new Date();
  const diffInDays = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  
  let status: 'on-time' | 'due-soon' | 'overdue' = 'on-time';
  if (diffInDays < 0) {
    status = 'overdue';
  } else if (diffInDays <= 1) {
    status = 'due-soon';
  }

  return {
    formattedDate: format(dueDate, 'MMM d, yyyy h:mm a'),
    isOverdue: diffInDays < 0,
    status
  };
}