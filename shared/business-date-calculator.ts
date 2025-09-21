import { parseForDisplay, logDateOperation, getCurrentIST } from './datetime-utils';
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
 * Check if a date is a working day
 */
function isWorkingDay(date: Date, settings: BusinessCalendarSettings, databaseHolidays: string[] = []): boolean {
  const dayOfWeek = date.getDay();
  
  // Check if day is in working days
  if (!settings.workingDays.includes(dayOfWeek.toString())) {
    return false;
  }
  
  // Check holidays from database first
  const dateString = date.toISOString().split('T')[0];
  if (databaseHolidays.includes(dateString)) {
    return false;
  }
  
  // Check static holidays (isNonWorkingDay checks holidays, weekends)
  const isHoliday = isNonWorkingDay(new Date(dateString), false); // false = don't check Saturday here, we handle it below
  if (isHoliday) {
    return false;
  }
  
  // Check Saturday rules
  if (dayOfWeek === 6) { // Saturday
    if (settings.offSaturdays === 'all') return false;
    if (settings.offSaturdays === '2nd-4th') {
      const weekOfMonth = Math.ceil(date.getDate() / 7);
      if ([2, 3, 4].includes(weekOfMonth)) return false;
    }
  }
  
  return true;
}

/**
 * Calculate due date based on business calendar settings
 */
export function calculateBusinessDueDate(
  startDate: Date,
  durationInDays: number,
  settings: BusinessCalendarSettings,
  databaseHolidays: string[] = []
): Date {
  const [startHour, startMinute] = settings.workingHoursStart.split(':').map(Number);
  const [endHour, endMinute] = settings.workingHoursEnd.split(':').map(Number);
  
  // Calculate working minutes per day
  const workingMinutesPerDay = (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
  const totalWorkingMinutesNeeded = durationInDays * workingMinutesPerDay;
  
  // Use startDate directly if it's already in IST format, otherwise convert from UTC
  const startIST = startDate;
  
  logDateOperation('Business calc start', startIST);
  
  let currentDate = new Date(startIST);
  let remainingMinutes = totalWorkingMinutesNeeded;
  
  while (remainingMinutes > 0) {
    // Skip non-working days
    while (!isWorkingDay(currentDate, settings, databaseHolidays)) {
      currentDate.setDate(currentDate.getDate() + 1);
      currentDate.setHours(startHour, startMinute, 0, 0);
    }
    
    // Calculate available working time today with seconds precision
    const currentTime = currentDate.getHours() * 60 + currentDate.getMinutes() + currentDate.getSeconds() / 60;
    const workStartTime = startHour * 60 + startMinute;
    const workEndTime = endHour * 60 + endMinute;
    
    let minutesAvailableToday: number;
    
    if (currentTime < workStartTime) {
      // Before work hours - full day available
      minutesAvailableToday = workingMinutesPerDay;
      currentDate.setHours(startHour, startMinute, 0, 0);
    } else if (currentTime >= workEndTime) {
      // After work hours - move to next day
      currentDate.setDate(currentDate.getDate() + 1);
      currentDate.setHours(startHour, startMinute, 0, 0);
      continue;
    } else {
      // During work hours - calculate remaining time today with seconds precision
      minutesAvailableToday = workEndTime - currentTime;
    }
    
    if (remainingMinutes <= minutesAvailableToday) {
      // Task finishes today - set to end of working hours if it's the final day
      if (remainingMinutes === totalWorkingMinutesNeeded || remainingMinutes < workingMinutesPerDay) {
        currentDate.setHours(endHour, endMinute, 0, 0);
      } else {
        const remainingMs = remainingMinutes * 60 * 1000;
        currentDate.setTime(currentDate.getTime() + remainingMs);
      }
      remainingMinutes = 0;
    } else {
      // Task continues to next working day
      remainingMinutes -= minutesAvailableToday;
      
      // Move to next working day
      currentDate.setDate(currentDate.getDate() + 1);
      currentDate.setHours(startHour, startMinute, 0, 0);
    }
  }
  
  // Return the IST date directly - no conversion needed
  // The currentDate is already calculated in IST timezone
  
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
  const dueDateIST = parseForDisplay(dueDate);
  if (!dueDateIST) {
    return {
      formatted: 'Invalid date',
      isOverdue: false,
      businessDaysLate: 0,
      statusColor: 'text-red-500'
    };
  }
  
  const isOverdue = now > dueDateIST && status !== 'Completed';
  
  // Format the date
  const formatted = dueDateIST.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC' // Display the IST-converted date as-is
  });
  
  // Calculate business days late if overdue
  let businessDaysLate = 0;
  if (isOverdue && settings) {
    const timeDiff = now.getTime() - dueDateIST.getTime();
    const calendarDaysLate = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
    
    // Count only business days
    let checkDate = new Date(dueDateIST);
    while (checkDate < now) {
      if (isWorkingDay(checkDate, settings, [])) { // For formatting, we don't have access to database holidays
        businessDaysLate++;
      }
      checkDate.setDate(checkDate.getDate() + 1);
    }
  }
  
  // Determine status color
  let statusColor = 'text-gray-700';
  if (status === 'Completed') {
    statusColor = 'text-green-600';
  } else if (isOverdue) {
    statusColor = businessDaysLate > 2 ? 'text-red-600' : 'text-orange-600';
  } else if (status === 'In Progress') {
    statusColor = 'text-blue-600';
  }
  
  return {
    formatted,
    isOverdue,
    businessDaysLate,
    statusColor
  };
}