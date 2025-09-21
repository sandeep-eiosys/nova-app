import { getCurrentIST } from './datetime-utils';
import { isNonWorkingDay, getNextWorkingDay } from './holidays-2025';

export interface BusinessCalendarSettings {
  workingHoursStart: string; // "10:00"
  workingHoursEnd: string; // "19:00"
  workingDays: string[]; // ['1','2','3','4','5','6'] (0=Sunday, 6=Saturday)
  offSaturdays: string; // 'none', '2nd-4th', 'all'
  holidays: string[]; // Array of ISO date strings
  timezone?: string; // User's timezone, defaults to 'Asia/Kolkata' for IST
}

/**
 * Calculate due date based on business settings and working hours logic
 * Example: If task starts at 2:30 PM with 1-day duration, due would be 1:30 PM next working day
 * 
 * @param startDate Starting date in IST
 * @param durationInDays Duration in working days (1 day = working hours, e.g., 8 hours)
 * @param settings Business calendar settings
 * @returns Due date in IST
 */
export function calculateBusinessDueDate(
  startDate: Date,
  durationInDays: number,
  settings: BusinessCalendarSettings
): Date {
  // Parse working hours
  const [startHour, startMinute] = settings.workingHoursStart.split(':').map(Number);
  const [endHour, endMinute] = settings.workingHoursEnd.split(':').map(Number);
  
  // Calculate working minutes per day (1 working day = this many minutes)
  const workingMinutesPerDay = (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
  const totalWorkingMinutesNeeded = durationInDays * workingMinutesPerDay;
  
  
  // Start from the given time
  const currentDate = new Date(startDate);
  let remainingMinutes = totalWorkingMinutesNeeded;
  
  // Handle Saturday setting for holidays
  const saturdayOff = settings.offSaturdays === 'all' || settings.offSaturdays === '2nd-4th';
  
  // If starting on non-working day or outside work hours, move to next working period
  const currentTime = currentDate.getHours() * 60 + currentDate.getMinutes();
  const workStartTime = startHour * 60 + startMinute;
  const workEndTime = endHour * 60 + endMinute;
  
  if (isNonWorkingDay(currentDate, saturdayOff) || currentTime >= workEndTime) {
    // Move to next working day at start time
    const nextWorkingDay = getNextWorkingDay(currentDate, saturdayOff);
    currentDate.setFullYear(nextWorkingDay.getFullYear(), nextWorkingDay.getMonth(), nextWorkingDay.getDate());
    currentDate.setHours(startHour, startMinute, 0, 0);
  } else if (currentTime < workStartTime) {
    // Move to start of same working day
    currentDate.setHours(startHour, startMinute, 0, 0);
  }
  
  while (remainingMinutes > 0) {
    // Skip non-working days (holidays, Sundays, off Saturdays)
    if (isNonWorkingDay(currentDate, saturdayOff)) {
      const nextWorkingDay = getNextWorkingDay(currentDate, saturdayOff);
      currentDate.setFullYear(nextWorkingDay.getFullYear(), nextWorkingDay.getMonth(), nextWorkingDay.getDate());
      currentDate.setHours(startHour, startMinute, 0, 0);
      continue;
    }
    
    const currentTimeMinutes = currentDate.getHours() * 60 + currentDate.getMinutes();
    let minutesAvailableToday: number;
    
    if (currentTimeMinutes < workStartTime) {
      // Before work hours - move to start and use full day
      currentDate.setHours(startHour, startMinute, 0, 0);
      minutesAvailableToday = workingMinutesPerDay;
    } else if (currentTimeMinutes >= workEndTime) {
      // After work hours - move to next working day
      const nextWorkingDay = getNextWorkingDay(currentDate, saturdayOff);
      currentDate.setFullYear(nextWorkingDay.getFullYear(), nextWorkingDay.getMonth(), nextWorkingDay.getDate());
      currentDate.setHours(startHour, startMinute, 0, 0);
      continue;
    } else {
      // During work hours - calculate remaining time today
      minutesAvailableToday = workEndTime - currentTimeMinutes;
    }
    
    if (remainingMinutes <= minutesAvailableToday) {
      // Task finishes today
      currentDate.setMinutes(currentDate.getMinutes() + remainingMinutes);
      remainingMinutes = 0;
    } else {
      // Task continues to next working day
      remainingMinutes -= minutesAvailableToday;
      
      // Move to next working day
      const nextWorkingDay = getNextWorkingDay(currentDate, saturdayOff);
      currentDate.setFullYear(nextWorkingDay.getFullYear(), nextWorkingDay.getMonth(), nextWorkingDay.getDate());
      currentDate.setHours(startHour, startMinute, 0, 0);
    }
  }
  
  return currentDate;
}

/**
 * Format due date with business status for display
 */
export function formatDueDateWithBusinessStatus(
  dueDate: Date | null,
  status: string,
  settings?: BusinessCalendarSettings
): { 
  formatted: string; 
  isOverdue: boolean; 
  businessDaysLate: number;
  statusColor: string;
} {
  if (!dueDate) {
    return {
      formatted: 'No due date',
      isOverdue: false,
      businessDaysLate: 0,
      statusColor: 'text-gray-500'
    };
  }
  
  const now = getCurrentIST();
  const isOverdue = status !== 'completed' && dueDate < now;
  
  // Calculate business days late if overdue
  let businessDaysLate = 0;
  if (isOverdue && settings) {
    const saturdayOff = settings.offSaturdays === 'all' || settings.offSaturdays === '2nd-4th';
    let checkDate = new Date(dueDate);
    
    while (checkDate < now) {
      checkDate.setDate(checkDate.getDate() + 1);
      if (!isNonWorkingDay(checkDate, saturdayOff)) {
        businessDaysLate++;
      }
    }
  }
  
  // Format the date
  const formatted = dueDate.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
  
  // Determine status color
  let statusColor = 'text-gray-700';
  if (status === 'completed') {
    statusColor = 'text-green-600';
  } else if (isOverdue) {
    statusColor = businessDaysLate > 2 ? 'text-red-600' : 'text-orange-600';
  }
  
  return {
    formatted,
    isOverdue,
    businessDaysLate,
    statusColor
  };
}