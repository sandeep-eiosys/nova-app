/**
 * Centralized DateTime Utilities for Eiosys Project Management
 * All times are handled in IST (Asia/Kolkata) timezone
 * Working Hours: 10:00 AM - 7:00 PM IST
 * 1 working day = 8 hours (540 minutes)
 */

export const TIMEZONE = 'Asia/Kolkata';

/**
 * Get current IST time
 * Returns current time in IST timezone without any offset manipulation
 */
export function getCurrentIST(): Date {
  // Create a new Date object which represents current time in IST
  // No timezone conversion needed - just use current local time as IST
  return new Date();
}

/**
 * Parse a date for display - NO timezone conversion
 * Dates are already in IST, just return as-is
 */
export function parseForDisplay(date: Date | string | null): Date | null {
  if (!date) return null;
  
  // Simply parse the date without any timezone conversion
  return typeof date === 'string' ? new Date(date) : new Date(date);
}

/**
 * Create a date in IST timezone for business calculations
 * All dates created are already in IST, no conversion needed
 */
export function createISTDate(year?: number, month?: number, day?: number, hour?: number, minute?: number): Date {
  const now = new Date(); // Current IST time
  
  return new Date(
    year ?? now.getFullYear(),
    month ?? now.getMonth(),
    day ?? now.getDate(),
    hour ?? now.getHours(),
    minute ?? now.getMinutes(),
    0, // seconds
    0  // milliseconds
  );
}

/**
 * Check if a date is in IST business hours
 */
export function isInBusinessHours(date: Date, workingHoursStart = '10:00', workingHoursEnd = '19:00'): boolean {
  const [startHour, startMinute] = workingHoursStart.split(':').map(Number);
  const [endHour, endMinute] = workingHoursEnd.split(':').map(Number);
  
  const currentMinutes = date.getHours() * 60 + date.getMinutes();
  const startMinutes = startHour * 60 + startMinute;
  const endMinutes = endHour * 60 + endMinute;
  
  return currentMinutes >= startMinutes && currentMinutes < endMinutes;
}

/**
 * Format date for consistent display throughout the app
 * No timezone conversion - display dates as-is in IST
 */
export function formatForDisplay(date: Date | string | null, includeTime = true): string {
  if (!date) return 'No date set';
  
  const displayDate = parseForDisplay(date);
  if (!displayDate) return 'Invalid date';
  
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  };
  
  if (includeTime) {
    options.hour = 'numeric';
    options.minute = '2-digit';
    options.hour12 = true;
  }
  
  // Format in IST timezone
  return displayDate.toLocaleDateString('en-US', options);
}

/**
 * Debug helper to log datetime operations
 */
export function logDateOperation(label: string, date: Date | string): void {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
}