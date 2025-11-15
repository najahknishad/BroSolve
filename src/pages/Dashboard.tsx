import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/DashboardLayout";
import { MessageSquare, Award, TrendingUp, Clock, Plus, CheckCircle2, HelpCircle } from "lucide-react";

const Dashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState({
    totalDoubts: 0,
    resolvedDoubts: 0,
    pendingDoubts: 0,
    badgesEarned: 0,
    courseProgress: 0,
    lastActive: "",
  });
  const [recentNotifications, setRecentNotifications] = useState<any[]>([]);

  useEffect(() => {
    checkAuth();
    fetchDashboardData();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
      return;
    }
    setUser(session.user);
  };

  const fetchDashboardData = async () => {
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

      // Fetch doubts stats
      const { data: doubtsData } = await supabase
        .from("doubts")
        .select("status")
        .eq("student_id", session.user.id);

      const totalDoubts = doubtsData?.length || 0;
      const resolvedDoubts = doubtsData?.filter((d) => d.status === "resolved" || d.status === "closed").length || 0;
      const pendingDoubts = doubtsData?.filter((d) => d.status === "submitted" || d.status === "in_progress").length || 0;

      // Fetch badges
      const { data: badgesData } = await supabase
        .from("badges")
        .select("id")
        .eq("user_id", session.user.id);

      // Fetch progress
      const { data: progressData } = await supabase
        .from("student_progress")
        .select("completion_percentage")
        .eq("student_id", session.user.id);

      let avgProgress = 0;
      if (progressData && progressData.length > 0) {
        let sum = 0;
        for (const p of (progressData as any[])) {
          sum += (p?.completion_percentage ?? 0) as number;
        }
        avgProgress = sum / progressData.length;
      }

      // Fetch recent notifications
      const { data: notificationsData } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(5);

      setRecentNotifications(notificationsData || []);

      setStats({
        totalDoubts,
        resolvedDoubts,
        pendingDoubts,
        badgesEarned: badgesData?.length || 0,
        courseProgress: Math.round(avgProgress),
        lastActive: new Date().toLocaleDateString(),
      });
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

  if (loading) {
    return (
      <DashboardLayout userEmail={user?.email} userName={profile?.full_name}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading dashboard...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout
      userEmail={user?.email}
      userName={profile?.full_name}
      notificationCount={recentNotifications.filter((n) => !n.read).length}
    >
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">
          Welcome back, {profile?.full_name || "Student"}! 👋
        </h1>
        <p className="text-muted-foreground">
          Here's what's happening with your learning journey today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="hover:shadow-lg transition-shadow border-l-4 border-primary">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <MessageSquare className="w-4 h-4 text-primary" />
              </div>
              Total Doubts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-3xl font-bold text-foreground">{stats.totalDoubts}</span>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow border-l-4 border-accent">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <div className="p-2 bg-accent/10 rounded-lg">
                <CheckCircle2 className="w-4 h-4 text-accent" />
              </div>
              Doubts Resolved
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-3xl font-bold text-foreground">{stats.resolvedDoubts}</span>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow border-l-4 border-secondary">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <div className="p-2 bg-secondary/10 rounded-lg">
                <Award className="w-4 h-4 text-secondary" />
              </div>
              Badges Earned
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-3xl font-bold text-foreground">{stats.badgesEarned}</span>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow border-l-4 border-primary">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-lg">
                <TrendingUp className="w-4 h-4 text-primary" />
              </div>
              Course Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-3xl font-bold text-foreground">{stats.courseProgress}%</span>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Get started with common tasks</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Button onClick={() => navigate("/my-doubts")} className="w-full justify-start gap-2 bg-primary hover:bg-primary/90">
              <Plus className="w-4 h-4" />
              Ask a Doubt
            </Button>
            <Button variant="outline" onClick={() => navigate("/my-progress")} className="w-full justify-start gap-2 border-primary text-primary hover:bg-primary/10">
              <TrendingUp className="w-4 h-4" />
              View Progress
            </Button>
          </CardContent>
        </Card>

        {/* Recent Notifications */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Notifications</CardTitle>
            <CardDescription>Stay updated with your learning</CardDescription>
          </CardHeader>
          <CardContent>
            {recentNotifications.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No recent notifications</p>
            ) : (
              <div className="space-y-3">
                {recentNotifications.slice(0, 3).map((notification) => (
                  <div
                    key={notification.id}
                    className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => navigate("/notifications")}
                  >
                    <Clock className="w-4 h-4 text-muted-foreground mt-1" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{notification.title}</p>
                      <p className="text-xs text-muted-foreground line-clamp-1">{notification.message}</p>
                    </div>
                    {!notification.read && (
                      <Badge variant="destructive" className="h-2 w-2 p-0 rounded-full" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Pending Doubts */}
      {stats.pendingDoubts > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending Doubts</CardTitle>
            <CardDescription>You have {stats.pendingDoubts} doubts awaiting resolution</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={() => navigate("/my-doubts")} className="w-full">
              View All Doubts
            </Button>
          </CardContent>
        </Card>
      )}
    </DashboardLayout>
  );
};

export default Dashboard;
