import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/DashboardLayout";
import { ExternalLink, Flame, Trophy, Calendar as CalendarIcon, Plus, TrendingUp, AlertCircle } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface StudyLog {
  id: string;
  log_date: string;
  hours_studied: number;
  topic_studied: string;
  completion_percentage: number;
  created_at: string;
}

const MyProgress = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [studyLogs, setStudyLogs] = useState<StudyLog[]>([]);
  
  // Form state
  const [logDate, setLogDate] = useState(new Date().toISOString().split('T')[0]);
  const [hoursStudied, setHoursStudied] = useState("");
  const [topicStudied, setTopicStudied] = useState("");
  const [completionPercentage, setCompletionPercentage] = useState("");

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
      return;
    }
    setUser(session.user);
    
    // Fetch profile
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", session.user.id)
      .maybeSingle();
    setProfile(profileData);
    
    await fetchStudyLogs(session.user.id);
    setLoading(false);
  };

  const fetchStudyLogs = async (userId: string) => {
    const { data, error } = await supabase
      .from("study_logs")
      .select("*")
      .eq("student_id", userId)
      .order("log_date", { ascending: false });
    
    if (error) {
      toast({
        title: "Error",
        description: "Failed to fetch study logs",
        variant: "destructive",
      });
      return;
    }
    
    setStudyLogs(data || []);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user) return;
    
    const hours = parseFloat(hoursStudied);
    const completion = parseInt(completionPercentage);
    
    if (isNaN(hours) || hours <= 0 || isNaN(completion) || completion < 0 || completion > 100) {
      toast({
        title: "Invalid input",
        description: "Please enter valid hours and completion percentage (0-100)",
        variant: "destructive",
      });
      return;
    }

    const { error } = await supabase
      .from("study_logs")
      .upsert({
        student_id: user.id,
        log_date: logDate,
        hours_studied: hours,
        topic_studied: topicStudied,
        completion_percentage: completion,
      }, {
        onConflict: "student_id,log_date"
      });

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Success",
      description: "Study entry saved successfully!",
    });

    // Reset form
    setLogDate(new Date().toISOString().split('T')[0]);
    setHoursStudied("");
    setTopicStudied("");
    setCompletionPercentage("");
    
    // Refresh logs
    await fetchStudyLogs(user.id);
  };

  const calculateStreak = () => {
    if (studyLogs.length === 0) return 0;
    
    const sortedLogs = [...studyLogs].sort((a, b) => 
      new Date(b.log_date).getTime() - new Date(a.log_date).getTime()
    );
    
    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    
    for (const log of sortedLogs) {
      const logDate = new Date(log.log_date);
      logDate.setHours(0, 0, 0, 0);
      
      const dayDiff = Math.floor((currentDate.getTime() - logDate.getTime()) / (1000 * 60 * 60 * 24));
      
      if (dayDiff === streak) {
        streak++;
      } else if (dayDiff > streak) {
        break;
      }
    }
    
    return streak;
  };

  const calculateWeeklyHours = () => {
    const now = new Date();
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    
    return studyLogs
      .filter(log => new Date(log.log_date) >= weekStart)
      .reduce((sum, log) => sum + parseFloat(log.hours_studied.toString()), 0);
  };

  const getUnlockedBadges = () => {
    const streak = calculateStreak();
    const badges = [
      { name: "Starter", threshold: 1, icon: "🌱", unlocked: studyLogs.length >= 1 },
      { name: "Consistency 7", threshold: 7, icon: "🔥", unlocked: streak >= 7 },
      { name: "Consistency 14", threshold: 14, icon: "⚡", unlocked: streak >= 14 },
      { name: "Consistency 30", threshold: 30, icon: "🏆", unlocked: streak >= 30 },
    ];
    return badges;
  };

  const generateCalendarHeatmap = () => {
    const today = new Date();
    const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).getDay();
    
    const logDateSet = new Set(studyLogs.map(log => log.log_date));
    
    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      days.push({
        day,
        hasEntry: logDateSet.has(dateStr),
        isPast: day <= today.getDate()
      });
    }
    
    return days;
  };

  const currentStreak = calculateStreak();
  const weeklyHours = calculateWeeklyHours();
  const weeklyGoal = 10;
  const badges = getUnlockedBadges();
  const calendarDays = generateCalendarHeatmap();

  if (loading) {
    return (
      <DashboardLayout userEmail={user?.email} userName={profile?.full_name}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userEmail={user?.email} userName={profile?.full_name}>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Learning Tracker</h1>
          <p className="text-muted-foreground">Track your daily progress and build consistency</p>
        </div>

        {/* Notice */}
        <Card className="border-amber-500/50 bg-amber-50 dark:bg-amber-950/20">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm text-amber-900 dark:text-amber-100 font-medium">
                  Live progress sync is not available due to external access restrictions. This page shows a placeholder demo of the intended design.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Go to Brototype Course Button */}
        <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-primary/10">
          <CardContent className="pt-6">
            <Button 
              size="lg" 
              className="w-full text-lg"
              onClick={() => window.open('https://learn.brototype.com/', '_blank')}
            >
              <ExternalLink className="mr-2 h-5 w-5" />
              Open Brototype Learning Portal
            </Button>
          </CardContent>
        </Card>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Streak Card */}
          <Card className="border-l-4 border-l-orange-500">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Flame className="h-5 w-5 text-orange-500" />
                Current Streak
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-foreground">{currentStreak}</div>
              <p className="text-sm text-muted-foreground mt-1">consecutive days</p>
            </CardContent>
          </Card>

          {/* Weekly Progress */}
          <Card className="border-l-4 border-l-primary">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                This Week
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-foreground">{weeklyHours.toFixed(1)}h</div>
              <Progress value={(weeklyHours / weeklyGoal) * 100} className="mt-2" />
              <p className="text-sm text-muted-foreground mt-1">of {weeklyGoal}h goal</p>
            </CardContent>
          </Card>

          {/* Total Entries */}
          <Card className="border-l-4 border-l-secondary">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Trophy className="h-5 w-5 text-secondary" />
                Total Entries
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-foreground">{studyLogs.length}</div>
              <p className="text-sm text-muted-foreground mt-1">study sessions logged</p>
            </CardContent>
          </Card>
        </div>

        {/* Daily Study Log Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Log Today's Study
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveEntry} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hours">Hours Studied</Label>
                  <Input
                    id="hours"
                    type="number"
                    step="0.5"
                    min="0"
                    placeholder="e.g., 2.5"
                    value={hoursStudied}
                    onChange={(e) => setHoursStudied(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="topic">What Topic Did You Study?</Label>
                <Input
                  id="topic"
                  type="text"
                  placeholder="e.g., React Hooks, Database Design"
                  value={topicStudied}
                  onChange={(e) => setTopicStudied(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="completion">Completion %</Label>
                <Input
                  id="completion"
                  type="number"
                  min="0"
                  max="100"
                  placeholder="0-100"
                  value={completionPercentage}
                  onChange={(e) => setCompletionPercentage(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full">
                Save Entry
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Achievement Badges */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5" />
              Achievement Badges
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {badges.map((badge) => (
                <div
                  key={badge.name}
                  className={`p-4 rounded-lg border text-center transition-all ${
                    badge.unlocked
                      ? "bg-primary/5 border-primary"
                      : "bg-muted/30 border-muted opacity-50"
                  }`}
                >
                  <div className="text-4xl mb-2">{badge.icon}</div>
                  <p className="font-medium text-sm">{badge.name}</p>
                  <Badge variant={badge.unlocked ? "default" : "secondary"} className="mt-2">
                    {badge.unlocked ? "Unlocked" : "Locked"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Calendar Heatmap */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Monthly Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <div key={day} className="text-center text-xs font-medium text-muted-foreground">
                  {day}
                </div>
              ))}
              {calendarDays.map((day, idx) => (
                <div
                  key={idx}
                  className={`aspect-square rounded-md flex items-center justify-center text-xs font-medium ${
                    day === null
                      ? ""
                      : day.hasEntry
                      ? "bg-primary text-primary-foreground"
                      : day.isPast
                      ? "bg-muted text-muted-foreground"
                      : "bg-background border border-border"
                  }`}
                >
                  {day?.day}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-primary"></div>
                <span>Study logged</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-muted"></div>
                <span>No entry</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Study Log History */}
        <Card>
          <CardHeader>
            <CardTitle>Study Log History</CardTitle>
          </CardHeader>
          <CardContent>
            {studyLogs.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No study logs yet. Start logging your study sessions above!
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Topic</TableHead>
                      <TableHead>Hours</TableHead>
                      <TableHead>Completion</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {studyLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium">
                          {new Date(log.log_date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </TableCell>
                        <TableCell>{log.topic_studied}</TableCell>
                        <TableCell>{log.hours_studied}h</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{log.completion_percentage}%</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default MyProgress;
