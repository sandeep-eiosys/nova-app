import { UseFormReturn } from "react-hook-form";
import { FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Repeat, Clock, Hash } from "lucide-react";

interface TaskRecurrenceFormProps {
  form: UseFormReturn<any>;
}

export function TaskRecurrenceForm({ form }: TaskRecurrenceFormProps) {
  const isRecurring = form.watch("isRecurring");

  return (
    <Card className="p-4 space-y-4">
      <div className="flex items-center gap-2">
        <Repeat className="h-4 w-4" />
        <h4 className="font-medium">Recurring Task Settings</h4>
      </div>

      <FormField
        control={form.control}
        name="isRecurring"
        render={({ field }) => (
          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
            <div className="space-y-0.5">
              <FormLabel className="text-base">Enable Recurrence</FormLabel>
              <div className="text-sm text-muted-foreground">
                Create recurring instances of this task
              </div>
            </div>
            <FormControl>
              <Switch
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </FormControl>
          </FormItem>
        )}
      />

      {isRecurring && (
        <div className="space-y-4 pl-4 border-l-2 border-muted">
          <FormField
            control={form.control}
            name="recurrenceFrequency"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Frequency
                </FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="recurrenceCount"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="flex items-center gap-2">
                  <Hash className="h-4 w-4" />
                  Total Occurrences
                </FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min="1"
                    max="100"
                    placeholder="Number of times to repeat (optional)"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : null)}
                  />
                </FormControl>
                <div className="text-sm text-muted-foreground">
                  Leave empty for unlimited recurrence
                </div>
              </FormItem>
            )}
          />
        </div>
      )}
    </Card>
  );
}