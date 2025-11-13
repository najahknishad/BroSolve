import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/DashboardLayout";
import { Award, Star, Target, Trophy, Zap } from "lucide-react";

const MyBadges = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [badges, setBadges] = useState<any[]>([]);

  useEffect(() => {
    checkAuth();
    fetchBadges();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
      return;
    }
    setUser(session.user);
  };

  const fetchBadges = async () => {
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

      // Fetch badges
      const { data: badgesData } = await supabase
        .from("badges")
        .select("*")
        .eq("student_id", session.user.id)
        .order("earned_at", { ascending: false });
      setBadges(badgesData || []);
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

  const getBadgeIcon = (type: string) => {
    switch (type) {
      case "first_doubt":
        return <Award className="w-8 h-8 text-primary" />;
      case "consistent_learner":
        return <Zap className="w-8 h-8 text-secondary" />;
      case "problem_solver":
        return <Trophy className="w-8 h-8 text-accent" />;
      case "self_researcher":
        return <Target className="w-8 h-8 text-primary" />;
      case "helpful_peer":
        return <Star className="w-8 h-8 text-secondary" />;
      default:
        return <Award className="w-8 h-8 text-muted-foreground" />;
    }
  };

  const getBadgeTitle = (type: string) => {
    const titles: Record<string, string> = {
      first_doubt: "First Doubt",
      consistent_learner: "Consistent Learner",
      problem_solver: "Problem Solver",
      self_researcher: "Self Researcher",
      helpful_peer: "Helpful Peer",
      fast_learner: "Fast Learner",
      milestone_achiever: "Milestone Achiever",
    };
    return titles[type] || type.split("_").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
  };

  const nextBadgeTargets = [
    {
      icon: <Zap className="w-6 h-6 text-secondary" />,
      title: "Consistent Learner",
      description: "Maintain a 7-day learning streak",
      progress: 60,
    },
    {
      icon: <Trophy className="w-6 h-6 text-accent" />,
      title: "Problem Solver",
      description: "Submit 5 well-researched doubts",
      progress: 40,
    },
    {
      icon: <Target className="w-6 h-6 text-primary" />,
      title: "Self Researcher",
      description: "Show attempted solutions for 10 doubts",
      progress: 30,
    },
  ];

  if (loading) {
    return (
      <DashboardLayout userEmail={user?.email} userName={profile?.full_name}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading badges...</p>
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
          <h1 className="text-3xl font-bold text-foreground">My Badges</h1>
          <p className="text-muted-foreground">Achievements earned through your learning journey</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Badges</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-primary" />
                <span className="text-3xl font-bold">{badges.length}</span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Recent Badge</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Trophy className="w-5 h-5 text-accent" />
                <span className="text-lg font-semibold truncate">
                  {badges.length > 0 ? getBadgeTitle(badges[0].badge_type) : "None yet"}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Badges This Month</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-secondary" />
                <span className="text-3xl font-bold">
                  {badges.filter((b) => {
                    const badgeDate = new Date(b.earned_at);
                    const now = new Date();
                    return badgeDate.getMonth() === now.getMonth() && badgeDate.getFullYear() === now.getFullYear();
                  }).length}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Earned Badges */}
        <Card>
          <CardHeader>
            <CardTitle>Earned Badges</CardTitle>
            <CardDescription>Badges you've earned through consistent learning and effort</CardDescription>
          </CardHeader>
          <CardContent>
            {badges.length === 0 ? (
              <div className="text-center py-12">
                <Award className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">You haven't earned any badges yet</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Keep learning and submitting quality doubts to earn your first badge!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {badges.map((badge) => (
                  <Card key={badge.id} className="hover:shadow-lg transition-shadow">
                    <CardContent className="pt-6">
                      <div className="flex flex-col items-center text-center space-y-3">
                        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                          {getBadgeIcon(badge.badge_type)}
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground">
                            {getBadgeTitle(badge.badge_type)}
                          </h3>
                          <p className="text-sm text-muted-foreground mt-1">{badge.reason}</p>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {new Date(badge.earned_at).toLocaleDateString()}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Next Badge Targets */}
        <Card>
          <CardHeader>
            <CardTitle>Next Badge Targets</CardTitle>
            <CardDescription>Work towards these achievements</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {nextBadgeTargets.map((target, index) => (
                <div key={index} className="space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                      {target.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm">{target.title}</h4>
                      <p className="text-xs text-muted-foreground">{target.description}</p>
                    </div>
                    <Badge variant="outline">{target.progress}%</Badge>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden ml-13">
                    <div
                      className="h-full bg-primary transition-all duration-500"
                      style={{ width: `${target.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default MyBadges;
