/**
 * Holidays List 2025 for Eiosys
 * Based on the official holidays list provided
 */

export interface Holiday {
  date: string; // YYYY-MM-DD format
  name: string;
  type: 'mandatory' | 'optional';
  day: string;
}

export const HOLIDAYS_2025: Holiday[] = [
  { date: '2025-01-01', name: 'New Year\'s Day', type: 'mandatory', day: 'Wednesday' },
  { date: '2025-01-14', name: 'Makar Sankranti', type: 'optional', day: 'Tuesday' },
  { date: '2025-01-26', name: 'Republic Day', type: 'mandatory', day: 'Sunday' },
  { date: '2025-02-19', name: 'Chhatrapati Shivaji Maharaj Jayanti', type: 'optional', day: 'Wednesday' },
  { date: '2025-02-26', name: 'Maha Shivaratri', type: 'optional', day: 'Wednesday' },
  { date: '2025-03-14', name: 'Holi', type: 'mandatory', day: 'Friday' },
  { date: '2025-03-30', name: 'Gudi Padwa', type: 'optional', day: 'Sunday' },
  { date: '2025-03-31', name: 'Eid ul-Fitr', type: 'optional', day: 'Monday' },
  { date: '2025-04-06', name: 'Ram Navami', type: 'optional', day: 'Sunday' },
  { date: '2025-04-10', name: 'Mahavir Jayanti', type: 'optional', day: 'Thursday' },
  { date: '2025-04-14', name: 'Ambedkar Jayanti', type: 'optional', day: 'Monday' },
  { date: '2025-04-18', name: 'Good Friday', type: 'optional', day: 'Friday' },
  { date: '2025-05-01', name: 'Maharashtra Day', type: 'mandatory', day: 'Thursday' },
  { date: '2025-05-12', name: 'Buddha Purnima', type: 'optional', day: 'Monday' },
  { date: '2025-06-07', name: 'Bakri Eid/Eid ul-Adha', type: 'optional', day: 'Saturday' },
  { date: '2025-07-06', name: 'Muharram', type: 'optional', day: 'Sunday' },
  { date: '2025-08-09', name: 'Raksha Bandhan', type: 'optional', day: 'Saturday' },
  { date: '2025-08-15', name: 'Independence Day', type: 'mandatory', day: 'Friday' },
  { date: '2025-08-16', name: 'Janmashtami', type: 'optional', day: 'Saturday' },
  { date: '2025-08-27', name: 'Ganesh Chaturthi', type: 'optional', day: 'Wednesday' },
  { date: '2025-09-05', name: 'Onam', type: 'optional', day: 'Friday' },
  { date: '2025-09-05', name: 'Milad-un-Nabi', type: 'optional', day: 'Friday' },
  { date: '2025-10-02', name: 'Dussehra', type: 'optional', day: 'Thursday' },
  { date: '2025-10-02', name: 'Gandhi Jayanti', type: 'mandatory', day: 'Thursday' },
  { date: '2025-10-20', name: 'Diwali', type: 'mandatory', day: 'Monday' },
  { date: '2025-11-05', name: 'Guru Nanak Jayanti', type: 'optional', day: 'Wednesday' },
  { date: '2025-12-25', name: 'Christmas Day', type: 'mandatory', day: 'Thursday' }
];

/**
 * Check if a given date is a holiday
 */
export function isHoliday(date: Date): { isHoliday: boolean; holiday?: Holiday } {
  const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD format
  const holiday = HOLIDAYS_2025.find(h => h.date === dateStr);
  return {
    isHoliday: !!holiday,
    holiday
  };
}

/**
 * Check if a date is a non-working day (Sunday, holiday, or off Saturday)
 */
export function isNonWorkingDay(date: Date, saturdayOff: boolean = true): boolean {
  const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday
  
  // Check if Sunday
  if (dayOfWeek === 0) return true;
  
  // Check if Saturday and Saturday is off
  if (dayOfWeek === 6 && saturdayOff) return true;
  
  // Check if holiday
  const { isHoliday: isHol } = isHoliday(date);
  return isHol;
}

/**
 * Get the next working day from a given date
 */
export function getNextWorkingDay(date: Date, saturdayOff: boolean = true): Date {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);
  
  while (isNonWorkingDay(nextDay, saturdayOff)) {
    nextDay.setDate(nextDay.getDate() + 1);
  }
  
  return nextDay;
}