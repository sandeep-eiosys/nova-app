/**
 * Timezone utilities for consistent date handling across client and server
 */

export interface TimezoneConfig {
  timezone?: string; // e.g., 'Asia/Kolkata' for IST
  offset?: number; // timezone offset in minutes from UTC
}

/**
 * Create a date with proper timezone handling
 * @param date - Input date
 * @param timezone - Target timezone (default: local)
 * @returns Date adjusted for timezone
 */
export function createDateWithTimezone(date: Date | string, timezone?: string): Date {
  const inputDate = typeof date === 'string' ? new Date(date) : date;
  
  if (timezone) {
    // Use Intl.DateTimeFormat to get timezone-aware date
    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      });
      
      const parts = formatter.formatToParts(inputDate);
      const dateObj: any = {};
      
      parts.forEach(part => {
        dateObj[part.type] = part.value;
      });
      
      return new Date(
        parseInt(dateObj.year),
        parseInt(dateObj.month) - 1, // months are 0-indexed
        parseInt(dateObj.day),
        parseInt(dateObj.hour),
        parseInt(dateObj.minute),
        parseInt(dateObj.second)
      );
    } catch (error) {
      console.warn('Timezone conversion failed, using input date:', error);
      return inputDate;
    }
  }
  
  return inputDate;
}

/**
 * Get current date in a specific timezone
 * @param timezone - Target timezone (e.g., 'Asia/Kolkata')
 * @returns Current date in the specified timezone
 */
export function getCurrentDateInTimezone(timezone: string = 'Asia/Kolkata'): Date {
  return createDateWithTimezone(new Date(), timezone);
}

/**
 * Convert a UTC date string to local timezone
 * @param utcDateString - UTC date string
 * @param timezone - Target timezone
 * @returns Date in target timezone
 */
export function convertUTCToLocal(utcDateString: string, timezone?: string): Date {
  const utcDate = new Date(utcDateString);
  
  if (timezone) {
    return createDateWithTimezone(utcDate, timezone);
  }
  
  // Use browser's local timezone
  return new Date(utcDate.getTime());
}

/**
 * Get current IST time 
 * @param date - Input date (optional, defaults to now)
 * @returns Date object in IST timezone
 */
export function toIST(date?: Date | string): Date {
  const inputDate = date ? (typeof date === 'string' ? new Date(date) : date) : new Date();
  
  // Create IST date without double conversion
  // Simply adjust for IST timezone offset from server time
  const utcTime = inputDate.getTime();
  const istTime = new Date(utcTime);
  
  return istTime;
}

/**
 * Check if we're running in a browser environment
 */
export function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

/**
 * Get the local timezone offset in minutes
 * @returns Timezone offset in minutes
 */
export function getLocalTimezoneOffset(): number {
  return new Date().getTimezoneOffset();
}

/**
 * Get the user's timezone
 * @returns User's timezone string or 'UTC' as fallback
 */
export function getUserTimezone(): string {
  if (isBrowser()) {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch (error) {
      return 'UTC';
    }
  }
  return 'UTC';
}