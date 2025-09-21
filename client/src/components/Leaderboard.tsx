import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trophy, Medal, Award, TrendingUp, Clock } from 'lucide-react';
import { useState } from 'react';

interface LeaderboardEntry {
  userId: number;
  userName: string;
  userEmail: string;
  department: string;
  rewardPoints: number;
  tasksCompleted: number;
  tasksOverdue: number;
  completionStreak: number;
  longestStreak: number;
  lastActivity: string | null;
}

interface LeaderboardProps {
  selectedUserId?: number | "all";
  canViewAllUsers?: boolean;
}

export function Leaderboard({ selectedUserId = "all", canViewAllUsers = false }: LeaderboardProps = {}) {
  const [period, setPeriod] = useState<'lifetime' | 'monthly' | 'weekly'>('lifetime');
  const [department, setDepartment] = useState<string>('all');

  // Fetch departments for dynamic filtering
  const { data: departments = [] } = useQuery({ queryKey: ["/api/departments"] });

  const { data: leaderboardData, isLoading } = useQuery({
    queryKey: [`/api/leaderboard`, period, department, selectedUserId],
    queryFn: async (): Promise<LeaderboardEntry[]> => {
      const params = new URLSearchParams();
      params.append('period', period);
      if (department !== 'all') {
        params.append('department', department);
      }
      const response = await fetch(`/api/leaderboard?${params}`);
      if (!response.ok) throw new Error('Failed to fetch leaderboard');
      const data = await response.json();
      
      // Filter by selected user if applicable
      if (canViewAllUsers && selectedUserId !== "all") {
        return data.filter((entry: LeaderboardEntry) => entry.userId === selectedUserId);
      }
      
      return data;
    }
  });

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="h-5 w-5 text-yellow-500" />;
      case 2:
        return <Medal className="h-5 w-5 text-gray-400" />;
      case 3:
        return <Award className="h-5 w-5 text-amber-600" />;
      default:
        return <span className="h-5 w-5 flex items-center justify-center text-sm font-semibold text-muted-foreground">#{rank}</span>;
    }
  };

  const getRankBadgeColor = (rank: number) => {
    switch (rank) {
      case 1:
        return "bg-yellow-100 text-yellow-800 border-yellow-300";
      case 2:
        return "bg-gray-100 text-gray-800 border-gray-300";
      case 3:
        return "bg-amber-100 text-amber-800 border-amber-300";
      default:
        return "bg-blue-100 text-blue-800 border-blue-300";
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Leaderboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5" />
          Team Leaderboard
        </CardTitle>
        <CardDescription>
          Track team performance and reward points across different time periods
        </CardDescription>
        
        <div className="flex gap-4 mt-4">
          <Select value={period} onValueChange={(value: 'lifetime' | 'monthly' | 'weekly') => setPeriod(value)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lifetime">All Time</SelectItem>
              <SelectItem value="monthly">This Month</SelectItem>
              <SelectItem value="weekly">This Week</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={department} onValueChange={setDepartment}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="All Departments" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              {(departments as any[]).map((dept: any) => (
                <SelectItem key={dept.id} value={dept.name}>
                  {dept.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      
      <CardContent>
        {!leaderboardData || leaderboardData.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No data available for the selected period.
          </div>
        ) : (
          <div className="space-y-4">
            {leaderboardData.map((entry, index) => {
              const rank = index + 1;
              return (
                <div
                  key={entry.userId}
                  className={`flex items-center justify-between p-4 rounded-lg border ${
                    rank <= 3 ? 'bg-gradient-to-r from-amber-50 to-yellow-50' : 'bg-muted/30'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    {getRankIcon(rank)}
                    
                    <div>
                      <div className="font-semibold">{entry.userName}</div>
                      <div className="text-sm text-muted-foreground">{entry.department}</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <div className="flex items-center gap-1 text-lg font-bold text-primary">
                        <TrendingUp className="h-4 w-4" />
                        {entry.rewardPoints}
                      </div>
                      <div className="text-xs text-muted-foreground">Points</div>
                    </div>
                    
                    <div className="text-center">
                      <div className="text-sm font-semibold text-green-600">
                        {entry.tasksCompleted}
                      </div>
                      <div className="text-xs text-muted-foreground">Completed</div>
                    </div>
                    
                    {entry.tasksOverdue > 0 && (
                      <div className="text-center">
                        <div className="text-sm font-semibold text-red-600">
                          {entry.tasksOverdue}
                        </div>
                        <div className="text-xs text-muted-foreground">Overdue</div>
                      </div>
                    )}
                    
                    {entry.completionStreak > 0 && (
                      <div className="text-center">
                        <Badge variant="outline" className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {entry.completionStreak}
                        </Badge>
                        <div className="text-xs text-muted-foreground mt-1">Streak</div>
                      </div>
                    )}
                    
                    <Badge className={getRankBadgeColor(rank)}>
                      #{rank}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        
        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="font-semibold text-blue-900 mb-2">How Points Work</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• +1 point for completing tasks on time</li>
            <li>• 0 points for completing overdue tasks (completion without penalty)</li>
            <li>• Build streaks by completing tasks without going overdue</li>
            <li>• Statistics reset weekly/monthly for fresh competitions</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}