import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Plus, LogOut, Award, TrendingUp, MessageSquare, Clock } from "lucide-react";

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [doubts, setDoubts] = useState<any[]>([]);
  const [badges, setBadges] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalDoubts: 0,
    resolvedDoubts: 0,
    pendingDoubts: 0,
    totalBadges: 0,
  });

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

      // Fetch doubts
      const { data: doubtsData, error: doubtsError } = await supabase
        .from("doubts")
        .select(`
          *,
          courses(name),
          topics(name)
        `)
        .eq("student_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(5);

      if (doubtsError) throw doubtsError;
      setDoubts(doubtsData || []);

      // Fetch badges
      const { data: badgesData, error: badgesError } = await supabase
        .from("badges")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });

      if (badgesError) throw badgesError;
      setBadges(badgesData || []);

      // Calculate stats
      const totalDoubts = doubtsData?.length || 0;
      const resolvedDoubts = doubtsData?.filter(d => d.status === "resolved" || d.status === "closed").length || 0;
      const pendingDoubts = doubtsData?.filter(d => d.status === "submitted" || d.status === "in_progress").length || 0;

      setStats({
        totalDoubts,
        resolvedDoubts,
        pendingDoubts,
        totalBadges: badgesData?.length || 0,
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

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "submitted":
        return "bg-blue-500";
      case "in_progress":
        return "bg-yellow-500";
      case "resolved":
        return "bg-green-500";
      case "closed":
        return "bg-gray-500";
      case "escalated":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const getStatusText = (status: string) => {
    return status.split("_").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-10 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Student Dashboard</h1>
              <p className="text-sm text-muted-foreground">Welcome back, {user?.email}</p>
            </div>
            <div className="flex gap-3">
              <Button onClick={() => navigate("/submit-doubt")} className="gap-2">
                <Plus className="w-4 h-4" />
                New Doubt
              </Button>
              <Button variant="outline" onClick={handleSignOut} className="gap-2">
                <LogOut className="w-4 h-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Doubts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary" />
                <span className="text-3xl font-bold">{stats.totalDoubts}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pending</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-secondary" />
                <span className="text-3xl font-bold">{stats.pendingDoubts}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Resolved</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-accent" />
                <span className="text-3xl font-bold">{stats.resolvedDoubts}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Badges Earned</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-primary" />
                <span className="text-3xl font-bold">{stats.totalBadges}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Doubts */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Recent Doubts</CardTitle>
            <CardDescription>Your latest submitted doubts and their status</CardDescription>
          </CardHeader>
          <CardContent>
            {doubts.length === 0 ? (
              <div className="text-center py-12">
                <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No doubts submitted yet</p>
                <Button onClick={() => navigate("/submit-doubt")}>
                  Submit Your First Doubt
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {doubts.map((doubt) => (
                  <div
                    key={doubt.id}
                    className="flex items-start gap-4 p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer"
                    onClick={() => navigate(`/doubt/${doubt.id}`)}
                  >
                    <div className={`w-3 h-3 rounded-full mt-2 ${getStatusColor(doubt.status)}`} />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground mb-1">{doubt.title}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                        {doubt.description}
                      </p>
                      <div className="flex flex-wrap gap-2 items-center">
                        <Badge variant="outline">{getStatusText(doubt.status)}</Badge>
                        {doubt.courses && (
                          <Badge variant="secondary">{doubt.courses.name}</Badge>
                        )}
                        {doubt.topics && (
                          <Badge variant="outline">{doubt.topics.name}</Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {new Date(doubt.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Badges Section */}
        {badges.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Your Badges</CardTitle>
              <CardDescription>Achievements and milestones</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {badges.map((badge) => (
                  <div
                    key={badge.id}
                    className="flex flex-col items-center p-4 bg-muted rounded-lg"
                  >
                    <Award className="w-8 h-8 text-primary mb-2" />
                    <p className="text-sm font-medium text-center">
                      {badge.badge_type.split("_").map((w: string) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                    </p>
                    <p className="text-xs text-muted-foreground text-center mt-1">
                      {new Date(badge.created_at).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;
