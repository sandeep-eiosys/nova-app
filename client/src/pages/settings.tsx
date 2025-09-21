import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useRBAC } from "@/hooks/use-rbac";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, Clock, Plus, X, Settings as SettingsIcon, Save } from "lucide-react";
import { format } from "date-fns";
import type { BusinessCalendarSettings } from "@shared/schema";

const DAYS_OF_WEEK = [
  { value: '0', label: 'Sunday' },
  { value: '1', label: 'Monday' },
  { value: '2', label: 'Tuesday' },
  { value: '3', label: 'Wednesday' },
  { value: '4', label: 'Thursday' },
  { value: '5', label: 'Friday' },
  { value: '6', label: 'Saturday' }
];

const SATURDAY_OPTIONS = [
  { value: 'none', label: 'All Saturdays are working days' },
  { value: '2nd-4th', label: '2nd and 4th Saturdays are off' },
  { value: 'all', label: 'All Saturdays are off' }
];

export default function Settings() {
  const { user } = useAuth();
  const { canUpdateResource } = useRBAC();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newHolidayDate, setNewHolidayDate] = useState<Date>();
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [selectedSettingsSection, setSelectedSettingsSection] = useState("business-calendar");

  const { data: settings, isLoading } = useQuery({
    queryKey: ["/api/business-calendar-settings"],
  });

  const [formData, setFormData] = useState<{
    workingHoursStart: string;
    workingHoursEnd: string;
    workingDays: string[];
    offSaturdays: string;
    holidays: string[];
  }>({
    workingHoursStart: "10:00",
    workingHoursEnd: "19:00",
    workingDays: ['1','2','3','4','5','6'],
    offSaturdays: "2nd-4th",
    holidays: []
  });

  // Update form when data loads using useEffect
  useEffect(() => {
    if (settings && !isLoading) {
      setFormData({
        workingHoursStart: (settings as any).workingHoursStart || "10:00",
        workingHoursEnd: (settings as any).workingHoursEnd || "19:00",
        workingDays: (settings as any).workingDays || ['1','2','3','4','5','6'],
        offSaturdays: (settings as any).offSaturdays || "2nd-4th",
        holidays: (settings as any).holidays || []
      });
    }
  }, [settings, isLoading]);

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return await apiRequest("PUT", "/api/business-calendar-settings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/business-calendar-settings"] });
      toast({
        title: "Success",
        description: "Business calendar settings updated successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update settings",
        variant: "destructive",
      });
    },
  });

  const handleWorkingDayToggle = (dayValue: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      workingDays: checked 
        ? [...prev.workingDays, dayValue]
        : prev.workingDays.filter(d => d !== dayValue)
    }));
  };

  const handleAddHoliday = () => {
    if (newHolidayDate) {
      const holidayString = format(newHolidayDate, 'yyyy-MM-dd');
      if (!formData.holidays.includes(holidayString)) {
        setFormData(prev => ({
          ...prev,
          holidays: [...prev.holidays, holidayString].sort()
        }));
      }
      setNewHolidayDate(undefined);
      setIsCalendarOpen(false);
    }
  };

  const handleRemoveHoliday = (holidayToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      holidays: prev.holidays.filter(h => h !== holidayToRemove)
    }));
  };

  const handleSave = () => {
    updateSettingsMutation.mutate(formData);
  };


  const settingsSections = [
    { value: "business-calendar", label: "Business Calendar", icon: CalendarIcon }
  ];

  const renderBusinessCalendarContent = () => (
    <div className="grid gap-6">
        {/* Working Hours */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-blue-600" />
              Working Hours
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startTime">Start Time</Label>
                <Input
                  id="startTime"
                  type="time"
                  value={formData.workingHoursStart}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    workingHoursStart: e.target.value
                  }))}
                  disabled={!canUpdateResource('business-calendar')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endTime">End Time</Label>
                <Input
                  id="endTime"
                  type="time"
                  value={formData.workingHoursEnd}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    workingHoursEnd: e.target.value
                  }))}
                  disabled={!canUpdateResource('business-calendar')}
                />
              </div>
            </div>
            <p className="text-sm text-gray-600">
              Current: {formData.workingHoursStart} - {formData.workingHoursEnd}
            </p>
          </CardContent>
        </Card>

        {/* Working Days */}
        <Card>
          <CardHeader>
            <CardTitle>Working Days</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {DAYS_OF_WEEK.map((day) => (
                <div key={day.value} className="flex items-center space-x-2">
                  <Checkbox
                    id={`day-${day.value}`}
                    checked={formData.workingDays.includes(day.value)}
                    onCheckedChange={(checked) => 
                      handleWorkingDayToggle(day.value, checked as boolean)
                    }
                    disabled={!canUpdateResource('business-calendar')}
                  />
                  <Label htmlFor={`day-${day.value}`} className="text-sm">
                    {day.label}
                  </Label>
                </div>
              ))}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="saturdayRule">Saturday Rule</Label>
              <Select
                value={formData.offSaturdays}
                onValueChange={(value) => setFormData(prev => ({
                  ...prev,
                  offSaturdays: value
                }))}
                disabled={!canUpdateResource('business-calendar')}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SATURDAY_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Holidays */}
        <Card>
          <CardHeader>
            <CardTitle>Holidays</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-[280px] justify-start text-left font-normal">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {newHolidayDate ? format(newHolidayDate, "PPP") : "Pick a holiday date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={newHolidayDate}
                    onSelect={setNewHolidayDate}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <Button 
                onClick={handleAddHoliday} 
                disabled={!newHolidayDate || !canUpdateResource('business-calendar')}
                size="sm"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Holiday
              </Button>
            </div>

            {formData.holidays.length > 0 ? (
              <div className="space-y-2">
                <Label>Current Holidays ({formData.holidays.length})</Label>
                <div className="flex flex-wrap gap-2">
                  {formData.holidays.map((holiday) => (
                    <Badge key={holiday} variant="secondary" className="flex items-center gap-1">
                      {format(new Date(holiday), "MMM d, yyyy")}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-auto p-0 ml-1"
                        onClick={() => handleRemoveHoliday(holiday)}
                        disabled={!canUpdateResource('business-calendar')}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-gray-500">No holidays configured</p>
            )}
          </CardContent>
        </Card>

        {/* Preview */}
        <Card>
          <CardHeader>
            <CardTitle>Current Configuration</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <p><strong>Working Hours:</strong> {formData.workingHoursStart} - {formData.workingHoursEnd}</p>
              <p><strong>Working Days:</strong> {
                DAYS_OF_WEEK
                  .filter(day => formData.workingDays.includes(day.value))
                  .map(day => day.label)
                  .join(', ')
              }</p>
              <p><strong>Saturday Rule:</strong> {
                SATURDAY_OPTIONS.find(opt => opt.value === formData.offSaturdays)?.label
              }</p>
              <p><strong>Holidays:</strong> {formData.holidays.length} configured</p>
            </div>
          </CardContent>
        </Card>
      </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <SettingsIcon className="h-6 w-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
        </div>
        {selectedSettingsSection === "business-calendar" && canUpdateResource('business-calendar') && (
          <Button onClick={handleSave} disabled={updateSettingsMutation.isPending}>
            <Save className="h-4 w-4 mr-2" />
            {updateSettingsMutation.isPending ? "Saving..." : "Save Settings"}
          </Button>
        )}
      </div>

      {/* Settings Section Dropdown */}
      <div className="space-y-4">
        <div className="w-64">
          <Label>Settings Section</Label>
          <Select value={selectedSettingsSection} onValueChange={setSelectedSettingsSection}>
            <SelectTrigger>
              <SelectValue placeholder="Select settings section..." />
            </SelectTrigger>
            <SelectContent>
              {settingsSections.map((section) => (
                <SelectItem key={section.value} value={section.value}>
                  <div className="flex items-center gap-2">
                    <section.icon className="h-4 w-4" />
                    {section.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Render Selected Section Content */}
        {selectedSettingsSection === "business-calendar" && (
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <CalendarIcon className="h-5 w-5 text-blue-600" />
              Business Calendar Settings
            </h3>
            {renderBusinessCalendarContent()}
          </div>
        )}
      </div>
    </div>
  );
}