import { Router } from "express";
import { db } from "../storage";
import { businessCalendarSettings, insertBusinessCalendarSettingsSchema } from "@shared/schema";

const router = Router();

// GET /api/business-calendar-settings
router.get("/business-calendar-settings", async (req, res) => {
  try {
    const settings = await db.select().from(businessCalendarSettings).limit(1);
    
    // Return first settings or default if none exist
    if (settings.length === 0) {
      // Create default settings
      const defaultSettings = {
        workingHoursStart: "10:00",
        workingHoursEnd: "19:00", 
        workingDays: ['1','2','3','4','5','6'], // Monday to Saturday
        offSaturdays: "2nd-4th",
        holidays: []
      };
      
      const [newSettings] = await db.insert(businessCalendarSettings)
        .values(defaultSettings)
        .returning();
      
      res.json(newSettings);
    } else {
      res.json(settings[0]);
    }
  } catch (error) {
    console.error("Error fetching business calendar settings:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// PUT /api/business-calendar-settings
router.put("/business-calendar-settings", async (req, res) => {
  try {
    const validatedData = insertBusinessCalendarSettingsSchema.parse(req.body);
    
    // Check if settings exist
    const existingSettings = await db.select().from(businessCalendarSettings).limit(1);
    
    if (existingSettings.length === 0) {
      // Create new settings
      const [newSettings] = await db.insert(businessCalendarSettings)
        .values(validatedData)
        .returning();
      
      res.json(newSettings);
    } else {
      // Update existing settings
      const [updatedSettings] = await db.update(businessCalendarSettings)
        .set({
          ...validatedData,
          updatedAt: new Date()
        })
        .where(db.eq(businessCalendarSettings.id, existingSettings[0].id))
        .returning();
      
      res.json(updatedSettings);
    }
  } catch (error) {
    console.error("Error updating business calendar settings:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;