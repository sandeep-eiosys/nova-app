import { parseForDisplay, toUTC, logTimezoneConversion, getCurrentIST } from './datetime-utils';

export interface BusinessCalendarSettings {
  workingHoursStart: string; // "10:00"
  workingHoursEnd: string; // "19:00"
  workingDays: string[]; // ['1','2','3','4','5','6'] (0=Sunday, 6=Saturday)
  offSaturdays: string; // 'none', '2nd-4th', 'all'
  holidays: string[]; // Array of ISO date strings
  timezone?: string; // User's timezone, defaults to 'Asia/Kolkata' for IST
}

/**
 * Calculate due date based on business calendar settings
 * @param startDate - Starting date
 * @param durationInDays - Duration in business days (can be fractional)
 * @param settings - Business calendar settings
 * @returns Due date considering business hours and working days
 */
export function calculateBusinessDueDate(
  startDate: Date,
  durationInDays: number,
  settings: BusinessCalendarSettings
): Date {
  const [startHour, startMinute] = settings.workingHoursStart.split(':').map(Number);
  const [endHour, endMinute] = settings.workingHoursEnd.split(':').map(Number);
  
  // Calculate working hours per day
  const workingHoursPerDay = (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
  const workingHoursInMinutes = workingHoursPerDay;
  
  // Convert duration from days to working hours
  const totalWorkingMinutesNeeded = durationInDays * workingHoursInMinutes;
  
  // Convert startDate to IST for business hour calculations
  const timezone = settings.timezone || 'Asia/Kolkata';
  const startDateIST = new Date(startDate.toLocaleString("en-US", {timeZone: timezone}));
  let currentDate = new Date(startDateIST);
  let remainingMinutes = totalWorkingMinutesNeeded;
  
  
  // Preserve the actual start time if it's during working hours (no timezone reset)
  
  while (remainingMinutes > 0) {
    if (isWorkingDay(currentDate, settings)) {
      // Calculate how many working minutes are left in this day
      const currentTime = currentDate.getHours() * 60 + currentDate.getMinutes();
      const workEndTime = endHour * 60 + endMinute;
      const workStartTime = startHour * 60 + startMinute;
      
      let minutesAvailableToday;
      
      if (currentTime < workStartTime) {
        // Before work hours - start from work start
        currentDate.setHours(startHour, startMinute, 0, 0);
        minutesAvailableToday = workingHoursInMinutes;
      } else if (currentTime >= workEndTime) {
        // After work hours - move to next working day
        currentDate.setDate(currentDate.getDate() + 1);
        currentDate.setHours(startHour, startMinute, 0, 0);
        continue;
      } else {
        // During work hours - calculate remaining time today
        minutesAvailableToday = workEndTime - currentTime;
      }
      
      if (remainingMinutes <= minutesAvailableToday) {
        // Task finishes today
        currentDate.setMinutes(currentDate.getMinutes() + remainingMinutes);
        remainingMinutes = 0;
      } else {
        // Task continues to next working day
        remainingMinutes -= minutesAvailableToday;
        
        // Move to next working day and continue from work start time
        let nextDay = currentDate.getDate() + 1;
        currentDate.setDate(nextDay);
        currentDate.setHours(startHour, startMinute, 0, 0);
        
        // Skip non-working days
        while (!isWorkingDay(currentDate, settings)) {
          currentDate.setDate(currentDate.getDate() + 1);
        }
      }
    } else {
      // Non-working day - move to next day
      currentDate.setDate(currentDate.getDate() + 1);
      currentDate.setHours(startHour, startMinute, 0, 0);
    }
  }
  
  // Convert the IST result back to UTC for storage
  // Subtract IST offset to get equivalent UTC time  
  const istOffsetMs = 5.5 * 60 * 60 * 1000; // 5 hours 30 minutes
  const resultUTC = new Date(currentDate.getTime() - istOffsetMs);
  
  return resultUTC;
}

/**
 * Check if a date is a working day
 */
export function isWorkingDay(date: Date, settings: BusinessCalendarSettings): boolean {
  const dayOfWeek = date.getDay().toString();
  
  // Check if it's a working day of the week
  if (!settings.workingDays.includes(dayOfWeek)) {
    return false;
  }
  
  // Check for Saturday exceptions
  if (dayOfWeek === '6' && settings.offSaturdays !== 'none') { // Saturday
    if (settings.offSaturdays === 'all') {
      return false;
    }
    if (settings.offSaturdays === '2nd-4th') {
      const weekOfMonth = Math.ceil(date.getDate() / 7);
      if (weekOfMonth === 2 || weekOfMonth === 4) {
        return false;
      }
    }
  }
  
  // Check for holidays
  const dateString = date.toISOString().split('T')[0];
  if (settings.holidays.includes(dateString)) {
    return false;
  }
  
  return true;
}

/**
 * Add days to a date
 */
function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Calculate the start date from project start based on startAfter days
 */
export function calculateTaskStartDate(
  projectStartDate: Date,
  startAfterDays: number,
  settings: BusinessCalendarSettings
): Date {
  if (startAfterDays === 0) {
    // Task starts immediately at project start
    const [startHour, startMinute] = settings.workingHoursStart.split(':').map(Number);
    const startDate = new Date(projectStartDate);
    startDate.setHours(startHour, startMinute, 0, 0);
    return startDate;
  }
  
  // Find the Nth working day after project start
  let currentDate = new Date(projectStartDate);
  const [startHour, startMinute] = settings.workingHoursStart.split(':').map(Number);
  currentDate.setHours(startHour, startMinute, 0, 0);
  
  let workingDaysElapsed = 0;
  
  while (workingDaysElapsed < startAfterDays) {
    if (isWorkingDay(currentDate, settings)) {
      workingDaysElapsed++;
      if (workingDaysElapsed < startAfterDays) {
        currentDate = addDays(currentDate, 1);
        currentDate.setHours(startHour, startMinute, 0, 0);
      }
    } else {
      currentDate = addDays(currentDate, 1);
      currentDate.setHours(startHour, startMinute, 0, 0);
    }
  }
  
  return currentDate;
}

/**
 * Format due date with status (overdue, today, etc.)
 */
export function formatDueDateWithBusinessStatus(
  dueDate: Date | null,
  settings: BusinessCalendarSettings
): { text: string; status: 'overdue' | 'today' | 'upcoming' | 'none' } {
  if (!dueDate) {
    return { text: 'No due date', status: 'none' };
  }
  
  const now = new Date();
  const [endHour, endMinute] = settings.workingHoursEnd.split(':').map(Number);
  
  // Check if today is a working day
  const isToday = now.toDateString() === dueDate.toDateString();
  
  if (isToday) {
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const dueTime = dueDate.getHours() * 60 + dueDate.getMinutes();
    
    if (currentTime > dueTime) {
      return { text: 'Overdue today', status: 'overdue' };
    } else {
      const hoursLeft = Math.floor((dueTime - currentTime) / 60);
      const minutesLeft = (dueTime - currentTime) % 60;
      return { text: `Due in ${hoursLeft}h ${minutesLeft}m`, status: 'today' };
    }
  }
  
  if (dueDate < now) {
    return { text: 'Overdue', status: 'overdue' };
  }
  
  return { text: dueDate.toLocaleDateString(), status: 'upcoming' };
}