import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/DashboardLayout";
import { Plus, Search, Filter, MessageSquare, Clock, CheckCircle2, AlertCircle, Paperclip } from "lucide-react";
import { z } from "zod";

const doubtSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be less than 200 characters"),
  description: z.string().min(5, "Description must be at least 5 characters").max(2000, "Description must be less than 2000 characters"),
  attemptedSolution: z.string().max(2000, "Attempted solution must be less than 2000 characters").optional(),
});

const MyDoubts = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [doubts, setDoubts] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [modules, setModules] = useState<any[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    courseId: "",
    moduleId: "",
    topicId: "",
    hasAttempted: false,
    attemptedSolution: "",
  });

  useEffect(() => {
    checkAuth();
    fetchData();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
      return;
    }
    setUser(session.user);
  };

  const fetchData = async () => {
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

      // Fetch doubts
      const { data: doubtsData } = await supabase
        .from("doubts")
        .select(`
          *,
          courses(name),
          modules(name),
          topics(name)
        `)
        .eq("student_id", session.user.id)
        .order("created_at", { ascending: false });
      setDoubts(doubtsData || []);

      // Fetch courses
      const { data: coursesData } = await supabase
        .from("courses")
        .select("*")
        .order("name");
      setCourses(coursesData || []);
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

  const fetchModules = async (courseId: string) => {
    const { data } = await supabase
      .from("modules")
      .select("*")
      .eq("course_id", courseId)
      .order("name");
    setModules(data || []);
  };

  const fetchTopics = async (moduleId: string) => {
    const { data } = await supabase
      .from("topics")
      .select("*")
      .eq("module_id", moduleId)
      .order("name");
    setTopics(data || []);
  };

  const handleSubmitDoubt = async () => {
    // Validate with zod schema
    try {
      doubtSchema.parse({
        title: formData.title,
        description: formData.description,
        attemptedSolution: formData.hasAttempted ? formData.attemptedSolution : undefined,
      });
    } catch (error: any) {
      toast({
        title: "Validation Error",
        description: error.errors[0]?.message || "Please check your input",
        variant: "destructive",
      });
      return;
    }

    if (!formData.courseId) {
      toast({
        title: "Validation Error",
        description: "Please select a course",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const { error } = await supabase.from("doubts").insert({
        student_id: session.user.id,
        title: formData.title,
        description: formData.description,
        course_id: formData.courseId,
        module_id: formData.moduleId || null,
        topic_id: formData.topicId || null,
        attempted_solution: formData.hasAttempted ? formData.attemptedSolution : null,
        status: "submitted",
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Your doubt has been submitted successfully!",
      });

      setDialogOpen(false);
      setFormData({
        title: "",
        description: "",
        courseId: "",
        moduleId: "",
        topicId: "",
        hasAttempted: false,
        attemptedSolution: "",
      });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "submitted":
        return <Clock className="w-4 h-4 text-primary" />;
      case "in_progress":
        return <MessageSquare className="w-4 h-4 text-secondary" />;
      case "resolved":
      case "closed":
        return <CheckCircle2 className="w-4 h-4 text-accent" />;
      case "escalated":
        return <AlertCircle className="w-4 h-4 text-destructive" />;
      default:
        return <Clock className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, string> = {
      submitted: "Submitted",
      in_progress: "In Progress",
      resolved: "Resolved",
      closed: "Closed",
      escalated: "Escalated",
    };
    return statusMap[status] || status;
  };

  const filteredDoubts = doubts.filter((doubt) => {
    const matchesSearch = doubt.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doubt.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === "all" || doubt.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <DashboardLayout userEmail={user?.email} userName={profile?.full_name}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading doubts...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userEmail={user?.email} userName={profile?.full_name}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-foreground">My Doubts</h1>
            <p className="text-muted-foreground">Manage and track your learning doubts</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Ask Doubt
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Submit a Doubt</DialogTitle>
                <DialogDescription>
                  Describe your doubt in detail. Our mentors will help you resolve it.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title *</Label>
                  <Input
                    id="title"
                    placeholder="Brief title for your doubt"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Explain your doubt in detail..."
                    rows={4}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="course">Course *</Label>
                    <Select
                      value={formData.courseId}
                      onValueChange={(value) => {
                        setFormData({ ...formData, courseId: value, moduleId: "", topicId: "" });
                        fetchModules(value);
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select course" />
                      </SelectTrigger>
                      <SelectContent>
                        {courses.map((course) => (
                          <SelectItem key={course.id} value={course.id}>
                            {course.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="module">Module</Label>
                    <Select
                      value={formData.moduleId}
                      onValueChange={(value) => {
                        setFormData({ ...formData, moduleId: value, topicId: "" });
                        fetchTopics(value);
                      }}
                      disabled={!formData.courseId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select module" />
                      </SelectTrigger>
                      <SelectContent>
                        {modules.map((module) => (
                          <SelectItem key={module.id} value={module.id}>
                            {module.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="topic">Topic</Label>
                    <Select
                      value={formData.topicId}
                      onValueChange={(value) => setFormData({ ...formData, topicId: value })}
                      disabled={!formData.moduleId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select topic" />
                      </SelectTrigger>
                      <SelectContent>
                        {topics.map((topic) => (
                          <SelectItem key={topic.id} value={topic.id}>
                            {topic.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="attempted"
                    checked={formData.hasAttempted}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, hasAttempted: checked as boolean })
                    }
                  />
                  <Label htmlFor="attempted" className="cursor-pointer">
                    I have already tried to solve this
                  </Label>
                </div>
                {formData.hasAttempted && (
                  <div className="space-y-2">
                    <Label htmlFor="attempted-solution">What did you try?</Label>
                    <Textarea
                      id="attempted-solution"
                      placeholder="Describe your attempted solution..."
                      rows={3}
                      value={formData.attemptedSolution}
                      onChange={(e) => setFormData({ ...formData, attemptedSolution: e.target.value })}
                    />
                  </div>
                )}
                <Button onClick={handleSubmitDoubt} disabled={submitting} className="w-full">
                  {submitting ? "Submitting..." : "Submit Doubt"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search doubts..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full md:w-[200px]">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="escalated">Escalated</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Doubts List */}
        {filteredDoubts.length === 0 ? (
          <Card>
            <CardContent className="pt-12 pb-12">
              <div className="text-center">
                <MessageSquare className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  {searchTerm || filterStatus !== "all"
                    ? "No doubts found matching your filters"
                    : "You haven't submitted any doubts yet"}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredDoubts.map((doubt) => (
              <Card key={doubt.id} className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className="mt-1">{getStatusIcon(doubt.status)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h3 className="font-semibold text-foreground mb-1">{doubt.title}</h3>
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">
                            {doubt.description}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 items-center">
                        <Badge variant="outline">{getStatusBadge(doubt.status)}</Badge>
                        {doubt.courses && (
                          <Badge variant="secondary">{doubt.courses.name}</Badge>
                        )}
                        {doubt.is_escalated && (
                          <Badge variant="destructive">Escalated</Badge>
                        )}
                        <span className="text-xs text-muted-foreground ml-auto">
                          {new Date(doubt.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MyDoubts;
