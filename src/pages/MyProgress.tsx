import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/DashboardLayout";
import { TrendingUp, Clock, Target, Flame, CheckCircle2 } from "lucide-react";

const MyProgress = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [progressData, setProgressData] = useState<any[]>([]);
  const [engagementMetrics, setEngagementMetrics] = useState<any>(null);

  useEffect(() => {
    checkAuth();
    fetchProgressData();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
      return;
    }
    setUser(session.user);
  };

  const fetchProgressData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      // Fetch profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();
      setProfile(profileData);

      // Fetch progress
      const { data: progress } = await supabase
        .from("student_progress")
        .select(`
          *,
          courses(name),
          modules(name)
        `)
        .eq("student_id", session.user.id)
        .order("last_accessed", { ascending: false });
      setProgressData(progress || []);

      // Fetch engagement metrics
      const { data: metrics } = await supabase
        .from("engagement_metrics")
        .select("*")
        .eq("student_id", session.user.id)
        .single();
      setEngagementMetrics(metrics);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  if (loading) {
    return (
      <DashboardLayout userEmail={user?.email} userName={profile?.full_name}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading progress...</p>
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
          <h1 className="text-3xl font-bold text-foreground">My Progress</h1>
          <p className="text-muted-foreground">Track your learning journey and achievements</p>
        </div>

        {/* Engagement Metrics */}
        {engagementMetrics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="hover:shadow-lg transition-shadow border-l-4 border-primary">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Clock className="w-4 h-4 text-primary" />
                  </div>
                  Active Learning Time
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-3xl font-bold text-foreground">
                  {formatTime(engagementMetrics.total_active_time_minutes || 0)}
                </span>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow border-l-4 border-secondary">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <div className="p-2 bg-secondary/10 rounded-lg">
                    <Flame className="w-4 h-4 text-secondary" />
                  </div>
                  Current Streak
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-3xl font-bold text-foreground">
                  {engagementMetrics.current_streak_days || 0} days
                </span>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow border-l-4 border-accent">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <div className="p-2 bg-accent/10 rounded-lg">
                    <Target className="w-4 h-4 text-accent" />
                  </div>
                  Longest Streak
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-3xl font-bold text-foreground">
                  {engagementMetrics.longest_streak_days || 0} days
                </span>
              </CardContent>
            </Card>

            <Card className="hover:shadow-lg transition-shadow border-l-4 border-primary">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <CheckCircle2 className="w-4 h-4 text-primary" />
                  </div>
                  Days Active
                </CardTitle>
              </CardHeader>
              <CardContent>
                <span className="text-3xl font-bold text-foreground">
                  {engagementMetrics.days_active || 0}
                </span>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Course Progress */}
        <Card>
          <CardHeader>
            <CardTitle>Course Progress</CardTitle>
            <CardDescription>Your completion status across all courses</CardDescription>
          </CardHeader>
          <CardContent>
            {progressData.length === 0 ? (
              <div className="text-center py-12">
                <TrendingUp className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No progress data available yet</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Start learning to track your progress
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {progressData.map((progress) => (
                  <div key={progress.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground">
                          {progress.courses?.name || "Unknown Course"}
                        </h3>
                        {progress.modules && (
                          <p className="text-sm text-muted-foreground">
                            {progress.modules.name}
                          </p>
                        )}
                      </div>
                      <Badge variant="outline">
                        {Math.round(progress.completion_percentage || 0)}%
                      </Badge>
                    </div>
                    <Progress value={progress.completion_percentage || 0} className="h-2" />
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        Last accessed: {new Date(progress.last_accessed).toLocaleDateString()}
                      </span>
                      {progress.time_spent_minutes > 0 && (
                        <span>Time spent: {formatTime(progress.time_spent_minutes)}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Weekly Activity */}
        {engagementMetrics && (
          <Card>
            <CardHeader>
              <CardTitle>Engagement Summary</CardTitle>
              <CardDescription>Your learning consistency over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Total Sessions</span>
                  <span className="font-semibold">{engagementMetrics.total_sessions || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Average Session Duration</span>
                  <span className="font-semibold">
                    {formatTime(
                      Math.round((engagementMetrics.total_active_time_minutes || 0) / (engagementMetrics.total_sessions || 1))
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Last Active</span>
                  <span className="font-semibold">
                    {engagementMetrics.last_active_date
                      ? new Date(engagementMetrics.last_active_date).toLocaleDateString()
                      : "N/A"}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MyProgress;
