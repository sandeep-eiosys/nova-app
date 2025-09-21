import { addDays, format, getDay, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';

export interface WorkingHours {
  startTime: string; // "10:00"
  endTime: string;   // "19:00"
}

export interface BusinessCalendarSettings {
  workingHours: WorkingHours;
  workingDays: number[]; // 0 = Sunday, 1 = Monday, etc. [1,2,3,4,5] = Mon-Fri
  offSaturdays: 'none' | '2nd-4th' | 'all'; // Which Saturdays are off
  holidays: string[]; // Array of holiday dates in YYYY-MM-DD format
}

export const DEFAULT_BUSINESS_SETTINGS: BusinessCalendarSettings = {
  workingHours: {
    startTime: "10:00",
    endTime: "19:00"
  },
  workingDays: [1, 2, 3, 4, 5, 6], // Monday to Saturday (excluding Sunday)
  offSaturdays: '2nd-4th',
  holidays: []
};

/**
 * Get the nth occurrence of a specific weekday in a month
 * @param date The date to check
 * @param weekday The weekday (0 = Sunday, 6 = Saturday)
 * @param occurrence Which occurrence (1st, 2nd, 3rd, 4th)
 */
export function getNthWeekdayOfMonth(date: Date, weekday: number, occurrence: number): Date | null {
  const monthStart = startOfMonth(date);
  const monthEnd = endOfMonth(date);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  const weekdaysInMonth = daysInMonth.filter(day => getDay(day) === weekday);
  
  if (occurrence <= weekdaysInMonth.length) {
    return weekdaysInMonth[occurrence - 1];
  }
  
  return null;
}

/**
 * Check if a Saturday is the 2nd or 4th Saturday of the month
 */
export function is2ndOr4thSaturday(date: Date): boolean {
  if (getDay(date) !== 6) return false; // Not a Saturday
  
  const secondSaturday = getNthWeekdayOfMonth(date, 6, 2);
  const fourthSaturday = getNthWeekdayOfMonth(date, 6, 4);
  
  return (secondSaturday && isSameDay(date, secondSaturday)) || 
         (fourthSaturday && isSameDay(date, fourthSaturday));
}

/**
 * Check if a date is a working day based on business calendar settings
 */
export function isWorkingDay(date: Date, settings: BusinessCalendarSettings): boolean {
  const dayOfWeek = getDay(date);
  const dateString = format(date, 'yyyy-MM-dd');
  
  // Check if it's a holiday
  if (settings.holidays.includes(dateString)) {
    return false;
  }
  
  // Check if the day of week is in working days
  if (!settings.workingDays.includes(dayOfWeek)) {
    return false;
  }
  
  // Special handling for Saturdays
  if (dayOfWeek === 6) { // Saturday
    if (settings.offSaturdays === 'all') {
      return false;
    }
    if (settings.offSaturdays === '2nd-4th' && is2ndOr4thSaturday(date)) {
      return false;
    }
  }
  
  return true;
}

/**
 * Calculate due date based on business days and working hours
 * @param startDate The start date (when task is assigned)
 * @param durationDays Duration in business days
 * @param settings Business calendar settings
 */
export function calculateBusinessDueDate(
  startDate: Date, 
  durationDays: number, 
  settings: BusinessCalendarSettings
): Date {
  let currentDate = new Date(startDate);
  let workingDaysLeft = durationDays;
  
  // If start date is not a working day, move to next working day
  if (!isWorkingDay(currentDate, settings)) {
    currentDate = getNextWorkingDay(currentDate, settings);
  }
  
  // Count working days
  while (workingDaysLeft > 0) {
    currentDate = addDays(currentDate, 1);
    
    if (isWorkingDay(currentDate, settings)) {
      workingDaysLeft--;
    }
  }
  
  // Set the time to end of working hours
  const [hours, minutes] = settings.workingHours.endTime.split(':').map(Number);
  currentDate.setHours(hours, minutes, 0, 0);
  
  return currentDate;
}

/**
 * Calculate task start date based on business calendar settings
 * If created after working hours, start next working day at 10am
 * @param creationTime Current time when task is being created
 * @param startAfterDays Number of days to wait before starting
 * @param settings Business calendar settings
 */
export function calculateTaskStartDate(
  creationTime: Date,
  startAfterDays: number,
  settings: BusinessCalendarSettings
): Date {
  let startDate = new Date(creationTime);
  
  // If settings are missing or incomplete, use simple calculation
  if (!settings || !settings.workingHours || !settings.workingHours.startTime || !settings.workingHours.endTime) {
    // Fallback: Just add startAfter days without business logic
    if (startAfterDays > 0) {
      startDate = addDays(startDate, startAfterDays);
    }
    return startDate;
  }
  
  // Check if creation time is after working hours
  const [startHour, startMinute] = settings.workingHours.startTime.split(':').map(Number);
  const [endHour, endMinute] = settings.workingHours.endTime.split(':').map(Number);
  
  const currentHour = startDate.getHours();
  const currentMinute = startDate.getMinutes();
  const currentTimeInMinutes = currentHour * 60 + currentMinute;
  const workingStartInMinutes = startHour * 60 + startMinute;
  const workingEndInMinutes = endHour * 60 + endMinute;
  
  // If created after working hours or before working hours, move to next working day at start time
  if (currentTimeInMinutes < workingStartInMinutes || currentTimeInMinutes > workingEndInMinutes) {
    // If created after working hours today, start tomorrow
    if (currentTimeInMinutes > workingEndInMinutes) {
      startDate = addDays(startDate, 1);
    }
    
    // Set to start of working hours
    startDate.setHours(startHour, startMinute, 0, 0);
    
    // If the resulting date is not a working day, find next working day
    if (!isWorkingDay(startDate, settings)) {
      startDate = getNextWorkingDay(startDate, settings);
      startDate.setHours(startHour, startMinute, 0, 0);
    }
  } else {
    // Created during working hours, so start immediately (or after startAfterDays)
    // If same day task (duration 0), keep current time, otherwise set to start of working hours
    if (startAfterDays > 0) {
      startDate.setHours(startHour, startMinute, 0, 0);
    }
  }
  
  // Add startAfter days if specified
  if (startAfterDays > 0) {
    let daysToAdd = startAfterDays;
    while (daysToAdd > 0) {
      startDate = addDays(startDate, 1);
      if (isWorkingDay(startDate, settings)) {
        daysToAdd--;
      }
    }
    startDate.setHours(startHour, startMinute, 0, 0);
  }
  
  return startDate;
}

/**
 * Get the next working day from a given date
 */
export function getNextWorkingDay(date: Date, settings: BusinessCalendarSettings): Date {
  let nextDay = addDays(date, 1);
  
  while (!isWorkingDay(nextDay, settings)) {
    nextDay = addDays(nextDay, 1);
  }
  
  return nextDay;
}

/**
 * Get the previous working day from a given date
 */
export function getPreviousWorkingDay(date: Date, settings: BusinessCalendarSettings): Date {
  let prevDay = addDays(date, -1);
  
  while (!isWorkingDay(prevDay, settings)) {
    prevDay = addDays(prevDay, -1);
  }
  
  return prevDay;
}

/**
 * Calculate working hours between two dates
 */
export function calculateWorkingHoursBetween(
  startDate: Date, 
  endDate: Date, 
  settings: BusinessCalendarSettings
): number {
  let currentDate = new Date(startDate);
  let totalHours = 0;
  
  const [startHour, startMinute] = settings.workingHours.startTime.split(':').map(Number);
  const [endHour, endMinute] = settings.workingHours.endTime.split(':').map(Number);
  const dailyWorkingHours = (endHour + endMinute/60) - (startHour + startMinute/60);
  
  while (currentDate <= endDate) {
    if (isWorkingDay(currentDate, settings)) {
      totalHours += dailyWorkingHours;
    }
    currentDate = addDays(currentDate, 1);
  }
  
  return totalHours;
}

/**
 * Calculate task due date from start date and duration
 * @param startDate Task start date
 * @param duration Duration in business days (0 = same day)
 * @param settings Business calendar settings
 */
export function calculateTaskDueDate(
  startDate: Date,
  duration: number,
  settings: BusinessCalendarSettings
): Date {
  // If settings are missing or incomplete, use simple calculation
  if (!settings || !settings.workingHours || !settings.workingHours.endTime) {
    // Fallback: Just add duration days without business logic
    if (duration === 0) {
      return new Date(startDate);
    }
    return addDays(startDate, duration);
  }

  if (duration === 0) {
    // Same day task - due at end of working hours on start date
    const dueDate = new Date(startDate);
    const [endHour, endMinute] = settings.workingHours.endTime.split(':').map(Number);
    dueDate.setHours(endHour, endMinute, 0, 0);
    return dueDate;
  }
  
  return calculateBusinessDueDate(startDate, duration, settings);
}