import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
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
import { CalendarIcon, Clock, Plus, X, Save, Trash2, Edit3, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { BusinessCalendarSettings, Holiday } from "@shared/schema";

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

// 2025 Holidays from PDF
const HOLIDAYS_2025 = [
  { name: "New Year's Day", date: "2025-01-01", type: "mandatory" as const },
  { name: "Makar Sankranti", date: "2025-01-14", type: "optional" as const },
  { name: "Republic Day", date: "2025-01-26", type: "mandatory" as const },
  { name: "Chhatrapati Shivaji Maharaj Jayanti", date: "2025-02-19", type: "optional" as const },
  { name: "Maha Shivaratri", date: "2025-02-26", type: "optional" as const },
  { name: "Holi", date: "2025-03-14", type: "mandatory" as const },
  { name: "Gudi Padwa", date: "2025-03-30", type: "optional" as const },
  { name: "Eid ul-Fitr", date: "2025-03-31", type: "optional" as const },
  { name: "Ram Navami", date: "2025-04-06", type: "optional" as const },
  { name: "Mahavir Jayanti", date: "2025-04-10", type: "optional" as const },
  { name: "Ambedkar Jayanti", date: "2025-04-14", type: "optional" as const },
  { name: "Good Friday", date: "2025-04-18", type: "optional" as const },
  { name: "Maharashtra Day", date: "2025-05-01", type: "mandatory" as const },
  { name: "Buddha Purnima", date: "2025-05-12", type: "optional" as const },
  { name: "Bakri Eid/Eid ul-Adha", date: "2025-06-07", type: "optional" as const },
  { name: "Muharram", date: "2025-07-06", type: "optional" as const },
  { name: "Raksha Bandhan", date: "2025-08-09", type: "optional" as const },
  { name: "Independence Day", date: "2025-08-15", type: "mandatory" as const },
  { name: "Janmashtami", date: "2025-08-16", type: "optional" as const },
  { name: "Ganesh Chaturthi", date: "2025-08-27", type: "optional" as const },
  { name: "Onam", date: "2025-09-05", type: "optional" as const },
  { name: "Milad-un-Nabi", date: "2025-09-05", type: "optional" as const },
  { name: "Dussehra", date: "2025-10-02", type: "optional" as const },
  { name: "Gandhi Jayanti", date: "2025-10-02", type: "mandatory" as const },
  { name: "Diwali", date: "2025-10-20", type: "mandatory" as const },
  { name: "Guru Nanak Jayanti", date: "2025-11-05", type: "optional" as const },
  { name: "Christmas Day", date: "2025-12-25", type: "mandatory" as const }
];

export default function BusinessCalendarSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newHolidayDate, setNewHolidayDate] = useState<Date>();
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<Holiday | null>(null);
  const [newHolidayName, setNewHolidayName] = useState("");
  const [newHolidayType, setNewHolidayType] = useState<"mandatory" | "optional">("mandatory");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const { data: settings, isLoading } = useQuery({
    queryKey: ["/api/business-calendar-settings"],
  });

  const { data: holidays = [], isLoading: holidaysLoading } = useQuery<Holiday[]>({
    queryKey: ["/api/holidays"],
  });

  // Auto-populate holidays on first load if empty
  const [hasAutoImported, setHasAutoImported] = useState(false);
  useEffect(() => {
    if (!holidaysLoading && holidays.length === 0 && !bulkImportHolidaysMutation.isPending && !hasAutoImported) {
      // Auto-import 2025 holidays if table is empty
      setHasAutoImported(true);
      bulkImportHolidaysMutation.mutate(HOLIDAYS_2025);
    }
  }, [holidaysLoading, holidays.length, hasAutoImported]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const createHolidayMutation = useMutation({
    mutationFn: async (holiday: { name: string; date: string; type: "mandatory" | "optional" }) => {
      return await apiRequest("POST", "/api/holidays", {
        ...holiday,
        year: new Date(holiday.date).getFullYear()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/holidays"] });
      setNewHolidayName("");
      setNewHolidayDate(undefined);
      toast({
        title: "Success",
        description: "Holiday added successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create holiday",
        variant: "destructive",
      });
    },
  });

  const updateHolidayMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: number; name: string; date: string; type: "mandatory" | "optional" }) => {
      return await apiRequest("PUT", `/api/holidays/${id}`, {
        ...data,
        year: new Date(data.date).getFullYear()
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/holidays"] });
      setEditingHoliday(null);
      toast({
        title: "Success",
        description: "Holiday updated successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update holiday",
        variant: "destructive",
      });
    },
  });

  const deleteHolidayMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest("DELETE", `/api/holidays/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/holidays"] });
      toast({
        title: "Success",
        description: "Holiday deleted successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete holiday",
        variant: "destructive",
      });
    },
  });

  const bulkImportHolidaysMutation = useMutation({
    mutationFn: async (holidays: { name: string; date: string; type: "mandatory" | "optional" }[]) => {
      return await apiRequest("POST", "/api/holidays/bulk-import", { 
        holidays: holidays.map(h => ({ ...h, year: new Date(h.date).getFullYear() }))
      });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/holidays"] });
      // Only show toast for manual operations, not auto-import
      if (!hasAutoImported) {
        toast({
          title: "Success",
          description: `${variables.length} holidays imported successfully`,
          className: "bg-green-100 border-green-400 text-green-800",
        });
      } else {
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to import holidays",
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

  // Sort holidays by date and apply pagination
  const sortedHolidays = [...holidays].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const totalPages = Math.ceil(sortedHolidays.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedHolidays = sortedHolidays.slice(startIndex, endIndex);

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  if (user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h2>
          <p className="text-gray-600">
            Only administrators can access settings.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <CalendarIcon className="h-6 w-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-900">Business Calendar Settings</h2>
        </div>
        <Button onClick={handleSave} disabled={updateSettingsMutation.isPending}>
          <Save className="h-4 w-4 mr-2" />
          {updateSettingsMutation.isPending ? "Saving..." : "Save Settings"}
        </Button>
      </div>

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
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Saturday rule" />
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

        {/* Holidays Management */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Holidays Management</span>
              <div className="flex gap-2">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button size="sm">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Holiday
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add New Holiday</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="holiday-name">Holiday Name</Label>
                        <Input
                          id="holiday-name"
                          value={newHolidayName}
                          onChange={(e) => setNewHolidayName(e.target.value)}
                          placeholder="Enter holiday name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Holiday Date</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="outline" className="w-full justify-start text-left font-normal">
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {newHolidayDate ? format(newHolidayDate, "PPP") : "Pick a date"}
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
                      </div>
                      <div className="space-y-2">
                        <Label>Type</Label>
                        <Select value={newHolidayType} onValueChange={(value: "mandatory" | "optional") => setNewHolidayType(value)}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="mandatory">Mandatory</SelectItem>
                            <SelectItem value="optional">Optional</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button 
                        onClick={() => {
                          if (newHolidayName && newHolidayDate) {
                            createHolidayMutation.mutate({
                              name: newHolidayName,
                              date: format(newHolidayDate, 'yyyy-MM-dd'),
                              type: newHolidayType
                            });
                          }
                        }}
                        disabled={!newHolidayName || !newHolidayDate || createHolidayMutation.isPending}
                        className="w-full"
                      >
                        {createHolidayMutation.isPending ? "Adding..." : "Add Holiday"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {holidaysLoading ? (
              <div className="text-center py-4">Loading holidays...</div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-16">Serial</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead className="w-32">Date</TableHead>
                      <TableHead className="w-24">Type</TableHead>
                      <TableHead className="w-20">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedHolidays.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-4 text-gray-500">
                          No holidays configured. Import holidays or add manually.
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedHolidays.map((holiday: Holiday, index: number) => (
                        <TableRow key={holiday.id}>
                          <TableCell className="font-medium">{startIndex + index + 1}</TableCell>
                          <TableCell>
                            {editingHoliday?.id === holiday.id ? (
                              <Input
                                value={editingHoliday.name}
                                onChange={(e) => setEditingHoliday({ ...editingHoliday, name: e.target.value })}
                                className="h-8"
                              />
                            ) : (
                              holiday.name
                            )}
                          </TableCell>
                          <TableCell>
                            {editingHoliday?.id === holiday.id ? (
                              <Input
                                type="date"
                                value={editingHoliday.date}
                                onChange={(e) => setEditingHoliday({ ...editingHoliday, date: e.target.value })}
                                className="h-8"
                              />
                            ) : (
                              format(new Date(holiday.date), "MMM dd, yyyy")
                            )}
                          </TableCell>
                          <TableCell>
                            {editingHoliday?.id === holiday.id ? (
                              <Select 
                                value={editingHoliday.type} 
                                onValueChange={(value: "mandatory" | "optional") => 
                                  setEditingHoliday({ ...editingHoliday, type: value })
                                }
                              >
                                <SelectTrigger className="h-8">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="mandatory">Mandatory</SelectItem>
                                  <SelectItem value="optional">Optional</SelectItem>
                                </SelectContent>
                              </Select>
                            ) : (
                              <Badge variant={holiday.type === "mandatory" ? "default" : "secondary"}>
                                {holiday.type}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {editingHoliday?.id === holiday.id ? (
                                <>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => {
                                      updateHolidayMutation.mutate({
                                        id: editingHoliday.id,
                                        name: editingHoliday.name,
                                        date: editingHoliday.date,
                                        type: editingHoliday.type
                                      });
                                    }}
                                    disabled={updateHolidayMutation.isPending}
                                  >
                                    <Check className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setEditingHoliday(null)}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </>
                              ) : (
                                <>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setEditingHoliday(holiday)}
                                  >
                                    <Edit3 className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => deleteHolidayMutation.mutate(holiday.id)}
                                    disabled={deleteHolidayMutation.isPending}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
            
            {/* Pagination */}
            {sortedHolidays.length > itemsPerPage && (
              <div className="flex items-center justify-between px-2 py-4">
                <div className="text-sm text-gray-700">
                  Showing {startIndex + 1} to {Math.min(endIndex, sortedHolidays.length)} of {sortedHolidays.length} holidays
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToPreviousPage}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <span className="text-sm">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToNextPage}
                    disabled={currentPage === totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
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
    </div>
  );
}