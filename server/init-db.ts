import { db } from "./db";
import { users, departments, businessCalendarSettings, holidays } from "@shared/schema";
import { eq } from "drizzle-orm";

export async function initializeDatabase() {
  try {

    // Check if users already exist
    const existingUsers = await db.select().from(users);
    
    if (existingUsers.length === 0) {

      const defaultUsers = [
        {
          name: "Mubasshir Pawle",
          email: "mubasshir@eiosys.com",
          role: "admin" as const,
          departments: ["Development"],
          isActive: true,
          salary: 45000,
        },
        {
          name: "Saurabh Mishra",
          email: "saurabh.mishra@eiosys.com",
          role: "admin" as const,
          departments: ["SEO", "QA"],
          isActive: true,
          salary: 45000,
        }
      ];

      await db.insert(users).values(defaultUsers);
    }

    // Check if business calendar settings exist
    const existingSettings = await db.select().from(businessCalendarSettings).limit(1);
    
    if (existingSettings.length === 0) {

      await db.insert(businessCalendarSettings).values({
        workingHoursStart: "10:00",
        workingHoursEnd: "19:00",
        workingDays: ["1", "2", "3", "4", "5", "6"],
        offSaturdays: "2nd-4th",
        holidays: [],
        timezone: "Asia/Kolkata",
      });
    }


  } catch (error) {

    throw error;
  }
}