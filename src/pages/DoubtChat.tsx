import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Loader2, Send, Clock, User } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const DoubtChat = () => {
  const { doubtId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [doubt, setDoubt] = useState<any>(null);
  const [responses, setResponses] = useState<any[]>([]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    checkAuth();
    if (doubtId) {
      fetchDoubtDetails();
    }
  }, [doubtId]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
      return;
    }
    setUser(session.user);
  };

  const fetchDoubtDetails = async () => {
    try {
      const { data: doubtData, error: doubtError } = await supabase
        .from("doubts")
        .select(`
          *,
          courses(name),
          modules(name),
          topics(name)
        `)
        .eq("id", doubtId)
        .single();

      if (doubtError) throw doubtError;
      setDoubt(doubtData);

      const { data: responsesData, error: responsesError } = await supabase
        .from("doubt_responses")
        .select(`
          *,
          profiles(full_name)
        `)
        .eq("doubt_id", doubtId)
        .order("created_at", { ascending: true });

      if (responsesError) throw responsesError;
      setResponses(responsesData || []);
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

  const handleSendMessage = async () => {
    if (!message.trim() || !user) return;

    setSending(true);
    try {
      const { error } = await supabase
        .from("doubt_responses")
        .insert({
          doubt_id: doubtId,
          staff_id: user.id,
          message: message.trim(),
        });

      if (error) throw error;

      setMessage("");
      fetchDoubtDetails();
      
      toast({
        title: "Message sent",
        description: "Your response has been added.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: any = {
      submitted: "secondary",
      in_progress: "default",
      resolved: "outline",
      closed: "outline",
      escalated: "destructive",
    };
    return <Badge variant={variants[status] || "secondary"}>{status.replace("_", " ")}</Badge>;
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chat Area */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-xl">{doubt?.title}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-2">{doubt?.description}</p>
                </div>
                {getStatusBadge(doubt?.status)}
              </div>
            </CardHeader>
          </Card>

          {/* Messages */}
          <Card>
            <CardContent className="p-6 space-y-4">
              {responses.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No responses yet</p>
              ) : (
                responses.map((response) => (
                  <div key={response.id} className="space-y-2">
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-icon-bg flex items-center justify-center flex-shrink-0">
                        <User className="h-4 w-4 text-primary" />
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">{response.profiles?.full_name}</span>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(response.created_at), { addSuffix: true })}
                          </span>
                        </div>
                        <div className="bg-muted rounded-lg p-3">
                          <p className="text-sm">{response.message}</p>
                        </div>
                      </div>
                    </div>
                    <Separator />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Message Input */}
          {doubt?.status !== "closed" && (
            <Card>
              <CardContent className="p-4">
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Type your response..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={3}
                    className="flex-1"
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={sending || !message.trim()}
                    className="self-end"
                  >
                    {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Doubt Details Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Doubt Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Course</p>
                <p className="text-sm">{doubt?.courses?.name || "N/A"}</p>
              </div>
              <Separator />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Module</p>
                <p className="text-sm">{doubt?.modules?.name || "N/A"}</p>
              </div>
              <Separator />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Topic</p>
                <p className="text-sm">{doubt?.topics?.name || "N/A"}</p>
              </div>
              <Separator />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Status</p>
                <div className="mt-1">{getStatusBadge(doubt?.status)}</div>
              </div>
              <Separator />
              <div>
                <p className="text-sm font-medium text-muted-foreground">Submitted</p>
                <div className="flex items-center gap-2 mt-1">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm">
                    {formatDistanceToNow(new Date(doubt?.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DoubtChat;
