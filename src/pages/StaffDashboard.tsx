import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { LogOut, MessageSquare, Clock, CheckCircle2, AlertCircle } from "lucide-react";

const StaffDashboard = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [doubts, setDoubts] = useState<any[]>([]);
  const [stats, setStats] = useState({
    assigned: 0,
    inProgress: 0,
    resolved: 0,
    escalated: 0,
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

      // Fetch assigned doubts
      const { data: doubtsData, error: doubtsError } = await supabase
        .from("doubts")
        .select(`
          *,
          courses(name),
          topics(name),
          profiles!doubts_student_id_fkey(full_name, email)
        `)
        .eq("assigned_staff_id", session.user.id)
        .order("created_at", { ascending: false });

      if (doubtsError) throw doubtsError;
      setDoubts(doubtsData || []);

      // Calculate stats
      const assigned = doubtsData?.filter(d => d.status === "submitted").length || 0;
      const inProgress = doubtsData?.filter(d => d.status === "in_progress").length || 0;
      const resolved = doubtsData?.filter(d => d.status === "resolved" || d.status === "closed").length || 0;
      const escalated = doubtsData?.filter(d => d.is_escalated).length || 0;

      setStats({ assigned, inProgress, resolved, escalated });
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
              <h1 className="text-2xl font-bold text-foreground">Staff Dashboard</h1>
              <p className="text-sm text-muted-foreground">Manage assigned doubts</p>
            </div>
            <Button variant="outline" onClick={handleSignOut} className="gap-2">
              <LogOut className="w-4 h-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Newly Assigned</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-primary" />
                <span className="text-3xl font-bold">{stats.assigned}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">In Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-secondary" />
                <span className="text-3xl font-bold">{stats.inProgress}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Resolved</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-accent" />
                <span className="text-3xl font-bold">{stats.resolved}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Escalated</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-destructive" />
                <span className="text-3xl font-bold">{stats.escalated}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Assigned Doubts */}
        <Card>
          <CardHeader>
            <CardTitle>Assigned Doubts</CardTitle>
            <CardDescription>Doubts that need your attention</CardDescription>
          </CardHeader>
          <CardContent>
            {doubts.length === 0 ? (
              <div className="text-center py-12">
                <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No doubts assigned yet</p>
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
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-semibold text-foreground mb-1">{doubt.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            Student: {doubt.profiles?.full_name || "Unknown"}
                          </p>
                        </div>
                        {doubt.is_escalated && (
                          <Badge variant="destructive" className="ml-2">Escalated</Badge>
                        )}
                      </div>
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
      </div>
    </div>
  );
};

export default StaffDashboard;
