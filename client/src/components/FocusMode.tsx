import { useEffect, useState, useRef, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Calendar, Paperclip, X, Eye, User as UserIcon, Clock, AlertTriangle, Play, Pause, Square } from "lucide-react";
import { format } from "date-fns";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Task, User, TimerSession } from "@shared/schema";

interface FocusModeProps {
  task: Task | null;
  users: User[];
  isOpen: boolean;
  onClose: () => void;
  onTaskView?: (task: Task) => void;
}

const getPriorityColor = (priority: string) => {
  switch (priority?.toLowerCase()) {
    case 'high':
      return 'border-red-500 bg-red-50 text-red-700';
    case 'medium':
      return 'border-yellow-500 bg-yellow-50 text-yellow-700';
    case 'low':
      return 'border-green-500 bg-green-50 text-green-700';
    default:
      return 'border-gray-500 bg-gray-50 text-gray-700';
  }
};

// Fix date handling to support both string and Date types
const getDueDateStatus = (dueDate: Date | string | null) => {
  if (!dueDate) return null;
  
  const due = typeof dueDate === 'string' ? new Date(dueDate) : new Date(dueDate);
  const now = new Date();
  
  // Validate the date
  if (isNaN(due.getTime())) return null;
  
  const diffTime = due.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays < 0) {
    return { label: 'Overdue', color: 'border-red-500 bg-red-50 text-red-700' };
  } else if (diffDays === 0) {
    return { label: 'Due Today', color: 'border-orange-500 bg-orange-50 text-orange-700' };
  } else if (diffDays === 1) {
    return { label: 'Due Tomorrow', color: 'border-yellow-500 bg-yellow-50 text-yellow-700' };
  } else if (diffDays <= 3) {
    return { label: 'Due Soon', color: 'border-blue-500 bg-blue-50 text-blue-700' };
  }
  return null;
};

export function FocusMode({ task, users, isOpen, onClose, onTaskView }: FocusModeProps) {
  const queryClient = useQueryClient();
  
  // Local state for display
  const [displayTime, setDisplayTime] = useState(0); // in seconds
  const [isLocalTracking, setIsLocalTracking] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastUpdateTimeRef = useRef<number>(0);

  // Persistence: Save focus mode state to localStorage when opened
  useEffect(() => {
    if (isOpen && task) {
      localStorage.setItem('focusMode_isOpen', 'true');
      localStorage.setItem('focusMode_taskId', task.id.toString());
    } else if (!isOpen) {
      localStorage.removeItem('focusMode_isOpen');
      localStorage.removeItem('focusMode_taskId');
    }
  }, [isOpen, task]);

  // Fetch active timer session for this task
  const { data: timerSession, isLoading: isLoadingTimer, refetch: refetchTimer } = useQuery({
    queryKey: ['/api/tasks', task?.id, 'timer'],
    queryFn: async (): Promise<TimerSession | null> => {
      if (!task?.id) return null;
      try {
        const response = await apiRequest('GET', `/api/tasks/${task.id}/timer`);
        if (response.status === 404) return null; // No active session
        if (!response.ok) throw new Error('Failed to fetch timer session');
        return response.json();
      } catch (error: any) {
        console.error('Error fetching timer session:', error);
        return null;
      }
    },
    enabled: !!task?.id && isOpen,
    refetchInterval: 5000, // Refetch every 5 seconds to stay in sync
  });

  // Start timer mutation
  const startTimerMutation = useMutation({
    mutationFn: async () => {
      if (!task?.id) throw new Error('No task ID');
      const response = await apiRequest('POST', `/api/tasks/${task.id}/timer/start`);
      if (!response.ok) throw new Error('Failed to start timer');
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/tasks', task?.id, 'timer'] });
      setIsLocalTracking(true);
    },
    onError: (error) => {
      console.error('Failed to start timer:', error);
    },
  });

  // Pause timer mutation
  const pauseTimerMutation = useMutation({
    mutationFn: async () => {
      if (!task?.id) throw new Error('No task ID');
      const response = await apiRequest('PUT', `/api/tasks/${task.id}/timer/pause`);
      if (!response.ok) throw new Error('Failed to pause timer');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tasks', task?.id, 'timer'] });
      setIsLocalTracking(false);
      clearInterval(intervalRef.current!);
      intervalRef.current = null;
    },
  });

  // Resume timer mutation
  const resumeTimerMutation = useMutation({
    mutationFn: async () => {
      if (!task?.id) throw new Error('No task ID');
      const response = await apiRequest('PUT', `/api/tasks/${task.id}/timer/resume`);
      if (!response.ok) throw new Error('Failed to resume timer');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tasks', task?.id, 'timer'] });
      setIsLocalTracking(true);
    },
  });

  // Stop timer mutation
  const stopTimerMutation = useMutation({
    mutationFn: async () => {
      if (!task?.id) throw new Error('No task ID');
      const response = await apiRequest('PUT', `/api/tasks/${task.id}/timer/stop`, {
        totalTimeSeconds: displayTime,
      });
      if (!response.ok) throw new Error('Failed to stop timer');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/tasks', task?.id, 'timer'] });
      setIsLocalTracking(false);
      clearInterval(intervalRef.current!);
      intervalRef.current = null;
    },
  });

  // Calculate total time from session data
  const calculateTotalTime = useCallback((session: TimerSession | null) => {
    if (!session) return 0;
    
    let totalSeconds = session.totalTimeSeconds || 0;
    
    // If session is active and not paused, add elapsed time since last resume/start
    if (session.isActive && !session.isPaused) {
      const startTime = session.resumedAt ? new Date(session.resumedAt).getTime() : new Date(session.startedAt).getTime();
      const elapsedMs = Date.now() - startTime;
      const elapsedSeconds = Math.floor(elapsedMs / 1000);
      totalSeconds += elapsedSeconds;
    }
    
    return Math.max(0, totalSeconds);
  }, []);

  // Update display time based on timer session
  useEffect(() => {
    if (timerSession) {
      const newTime = calculateTotalTime(timerSession);
      setDisplayTime(newTime);
      setIsLocalTracking(Boolean(timerSession.isActive && !timerSession.isPaused));
    } else {
      setDisplayTime(0);
      setIsLocalTracking(false);
    }
  }, [timerSession, calculateTotalTime]);

  // Local timer for smooth UI updates
  useEffect(() => {
    if (isLocalTracking && timerSession?.isActive && !timerSession.isPaused) {
      // Prevent duplicate intervals
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      
      intervalRef.current = setInterval(() => {
        setDisplayTime(prev => prev + 1);
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isLocalTracking, timerSession]);

  // Robust timer control functions with idempotency
  const handleStartTimer = useCallback(() => {
    // Idempotent check - don't start if already starting or running
    if (startTimerMutation.isPending || (timerSession?.isActive && !timerSession.isPaused)) {
      return;
    }
    startTimerMutation.mutate();
  }, [startTimerMutation, timerSession]);

  const handlePauseTimer = useCallback(() => {
    if (pauseTimerMutation.isPending || !timerSession?.isActive || timerSession.isPaused) {
      return;
    }
    pauseTimerMutation.mutate();
  }, [pauseTimerMutation, timerSession]);

  const handleResumeTimer = useCallback(() => {
    if (resumeTimerMutation.isPending || !timerSession?.isActive || !timerSession.isPaused) {
      return;
    }
    resumeTimerMutation.mutate();
  }, [resumeTimerMutation, timerSession]);

  const handleStopTimer = useCallback(() => {
    if (stopTimerMutation.isPending || !timerSession?.isActive) {
      return;
    }
    stopTimerMutation.mutate();
  }, [stopTimerMutation, timerSession]);

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  // Don't render if closed or no task
  if (!isOpen || !task) return null;

  const assignee = users.find(u => u.id === task.assigneeId);
  const dueDateStatus = getDueDateStatus(task.dueDate);

  // Full-screen overlay implementation
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center">
      {/* Prevent click-through but don't close on overlay click */}
      <div 
        className="absolute inset-0" 
        onClick={(e) => e.stopPropagation()}
      />
      
      {/* Focus Mode Content */}
      <div className="relative w-full max-w-4xl mx-4 h-full max-h-[90vh] overflow-auto">
        {/* Close button */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute -top-2 -right-2 z-10 bg-white shadow-lg rounded-full h-10 w-10 hover:bg-gray-100"
          onClick={onClose}
          data-testid="focus-mode-close"
        >
          <X className="h-5 w-5" />
        </Button>

        {/* Focused Task Card */}
        <Card className="bg-white shadow-2xl border-2 border-primary/20 transition-all duration-300">
          <CardHeader className="pb-4">
            <div className="flex items-start justify-between">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm text-muted-foreground">#{task.id}</span>
                  <Badge 
                    variant="outline" 
                    className={`${getPriorityColor(task.priority || "Medium")}`}
                  >
                    {task.priority || "Medium"} Priority
                  </Badge>
                </div>
                <CardTitle className="text-2xl leading-relaxed">
                  {task.title}
                </CardTitle>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Description */}
            {task.description && (
              <div className="space-y-2">
                <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Description</h4>
                <div className="text-sm leading-relaxed bg-muted/30 p-4 rounded-lg whitespace-pre-wrap">
                  {task.description.replace(/<[^>]*>/g, '').trim()}
                </div>
              </div>
            )}
            
            {/* Task Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Due Date */}
              {task.dueDate && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Due Date</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm">
                      {task.dueDate ? format(typeof task.dueDate === 'string' ? new Date(task.dueDate) : task.dueDate, "EEEE, MMMM d, yyyy 'at' h:mm a") : "No due date"}
                    </span>
                    {dueDateStatus && (
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${dueDateStatus.color}`}
                      >
                        {dueDateStatus.label}
                      </Badge>
                    )}
                  </div>
                </div>
              )}
              
              {/* Assignee */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <UserIcon className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Assignee</span>
                </div>
                {assignee ? (
                  <div className="flex items-center gap-2">
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={assignee.profilePictureUrl || undefined} alt={assignee.name} />
                      <AvatarFallback className="text-xs">
                        {assignee.name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm">{assignee.name}</span>
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">Unassigned</span>
                )}
              </div>
              
              {/* Status */}
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Status</span>
                </div>
                <Badge variant="outline" className="capitalize">
                  {(task.status || 'unknown').replace('_', ' ')}
                </Badge>
              </div>
              
              {/* Attachments */}
              {task.attachments && task.attachments.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Paperclip className="h-4 w-4 text-muted-foreground" />
                    <span className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Attachments</span>
                  </div>
                  <span className="text-sm">
                    {task.attachments.length} {task.attachments.length === 1 ? 'file' : 'files'} attached
                  </span>
                </div>
              )}
            </div>
            
            {/* Time Tracking Section */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-lg border border-blue-200">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-semibold text-lg text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Time Tracking
                </h4>
                <div className="text-4xl font-mono font-bold text-primary">
                  {formatTime(displayTime)}
                </div>
              </div>
              
              {/* Timer status indicator */}
              {timerSession && (
                <div className="flex items-center gap-2 mb-4 text-sm">
                  {timerSession.isActive && !timerSession.isPaused && (
                    <span className="flex items-center gap-1 text-green-600">
                      <div className="w-2 h-2 rounded-full bg-green-600 animate-pulse" />
                      Active
                    </span>
                  )}
                  {timerSession.isActive && timerSession.isPaused && (
                    <span className="flex items-center gap-1 text-yellow-600">
                      <div className="w-2 h-2 rounded-full bg-yellow-600" />
                      Paused
                    </span>
                  )}
                </div>
              )}
              
              <div className="flex items-center gap-3 justify-center">
                {!timerSession?.isActive ? (
                  <Button 
                    onClick={handleStartTimer}
                    disabled={startTimerMutation.isPending || isLoadingTimer}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-lg px-6 py-3"
                    data-testid="focus-mode-start-timer"
                  >
                    <Play className="h-5 w-5" />
                    {startTimerMutation.isPending ? 'Starting...' : 'Start Tracking'}
                  </Button>
                ) : (
                  <>
                    {timerSession.isPaused ? (
                      <Button 
                        onClick={handleResumeTimer}
                        disabled={resumeTimerMutation.isPending}
                        className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-lg px-6 py-3"
                        data-testid="focus-mode-resume-timer"
                      >
                        <Play className="h-5 w-5" />
                        {resumeTimerMutation.isPending ? 'Resuming...' : 'Resume'}
                      </Button>
                    ) : (
                      <Button 
                        onClick={handlePauseTimer}
                        disabled={pauseTimerMutation.isPending}
                        variant="outline"
                        className="flex items-center gap-2 text-lg px-6 py-3"
                        data-testid="focus-mode-pause-timer"
                      >
                        <Pause className="h-5 w-5" />
                        {pauseTimerMutation.isPending ? 'Pausing...' : 'Pause'}
                      </Button>
                    )}
                    <Button 
                      onClick={handleStopTimer}
                      disabled={stopTimerMutation.isPending}
                      variant="destructive"
                      className="flex items-center gap-2 text-lg px-6 py-3"
                      data-testid="focus-mode-stop-timer"
                    >
                      <Square className="h-5 w-5" />
                      {stopTimerMutation.isPending ? 'Stopping...' : 'Stop'}
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-center gap-3 pt-4">
              <Button 
                onClick={() => {
                  onTaskView?.(task);
                  onClose();
                }}
                className="flex items-center gap-2 text-lg px-6 py-3"
                data-testid="focus-mode-view-details"
              >
                <Eye className="h-5 w-5" />
                View Full Details
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}