import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, ArrowLeft, Upload, X } from "lucide-react";
import { z } from "zod";

const doubtSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters").max(200, "Title must be less than 200 characters"),
  description: z.string().min(20, "Description must be at least 20 characters").max(2000, "Description must be less than 2000 characters"),
  attemptedSolution: z.string().max(2000, "Attempted solution must be less than 2000 characters").optional(),
});

const SubmitDoubt = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState<any[]>([]);
  const [modules, setModules] = useState<any[]>([]);
  const [topics, setTopics] = useState<any[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    attemptedSolution: "",
    courseId: "",
    moduleId: "",
    topicId: "",
  });

  useEffect(() => {
    checkAuth();
    fetchCourses();
  }, []);

  useEffect(() => {
    if (formData.courseId) {
      fetchModules(formData.courseId);
    } else {
      setModules([]);
      setTopics([]);
    }
  }, [formData.courseId]);

  useEffect(() => {
    if (formData.moduleId) {
      fetchTopics(formData.moduleId);
    } else {
      setTopics([]);
    }
  }, [formData.moduleId]);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
    }
  };

  const fetchCourses = async () => {
    const { data, error } = await supabase
      .from("courses")
      .select("*")
      .order("name");

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load courses",
        variant: "destructive",
      });
    } else {
      setCourses(data || []);
    }
  };

  const fetchModules = async (courseId: string) => {
    const { data, error } = await supabase
      .from("modules")
      .select("*")
      .eq("course_id", courseId)
      .order("order_index");

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load modules",
        variant: "destructive",
      });
    } else {
      setModules(data || []);
    }
  };

  const fetchTopics = async (moduleId: string) => {
    const { data, error } = await supabase
      .from("topics")
      .select("*")
      .eq("module_id", moduleId)
      .order("order_index");

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load topics",
        variant: "destructive",
      });
    } else {
      setTopics(data || []);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length + selectedFiles.length > 5) {
      toast({
        title: "Too many files",
        description: "You can upload a maximum of 5 files",
        variant: "destructive",
      });
      return;
    }
    setSelectedFiles([...selectedFiles, ...files]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(selectedFiles.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validate form data
      doubtSchema.parse({
        title: formData.title,
        description: formData.description,
        attemptedSolution: formData.attemptedSolution,
      });

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Not authenticated");
      }

      // Create doubt
      const { data: doubtData, error: doubtError } = await supabase
        .from("doubts")
        .insert({
          student_id: session.user.id,
          title: formData.title,
          description: formData.description,
          attempted_solution: formData.attemptedSolution || null,
          course_id: formData.courseId || null,
          module_id: formData.moduleId || null,
          topic_id: formData.topicId || null,
          status: "submitted",
        })
        .select()
        .single();

      if (doubtError) throw doubtError;

      // Upload files if any
      if (selectedFiles.length > 0) {
        for (const file of selectedFiles) {
          const fileExt = file.name.split('.').pop();
          const fileName = `${session.user.id}/${doubtData.id}/${Date.now()}.${fileExt}`;

          const { error: uploadError } = await supabase.storage
            .from("doubt-attachments")
            .upload(fileName, file);

          if (uploadError) throw uploadError;

          // Create attachment record
          const { error: attachmentError } = await supabase
            .from("doubt_attachments")
            .insert({
              doubt_id: doubtData.id,
              file_path: fileName,
              file_type: file.type,
              file_name: file.name,
            });

          if (attachmentError) throw attachmentError;
        }
      }

      toast({
        title: "Success!",
        description: "Your doubt has been submitted successfully.",
      });

      navigate("/student-dashboard");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to submit doubt. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card border-b border-border">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Button
            variant="ghost"
            onClick={() => navigate("/student-dashboard")}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Card>
          <CardHeader>
            <CardTitle>Submit a Doubt</CardTitle>
            <CardDescription>
              Provide detailed information about your doubt for faster resolution
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title">Doubt Title *</Label>
                <Input
                  id="title"
                  placeholder="Brief summary of your doubt"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Detailed Description *</Label>
                <Textarea
                  id="description"
                  placeholder="Explain your doubt in detail..."
                  rows={6}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="attemptedSolution">What Have You Tried?</Label>
                <Textarea
                  id="attemptedSolution"
                  placeholder="Describe your attempted solution or approach..."
                  rows={4}
                  value={formData.attemptedSolution}
                  onChange={(e) => setFormData({ ...formData, attemptedSolution: e.target.value })}
                />
                <p className="text-sm text-muted-foreground">
                  Showing your attempted solution helps us provide better guidance
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="course">Course</Label>
                  <Select
                    value={formData.courseId}
                    onValueChange={(value) =>
                      setFormData({ ...formData, courseId: value, moduleId: "", topicId: "" })
                    }
                  >
                    <SelectTrigger id="course">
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
                    onValueChange={(value) =>
                      setFormData({ ...formData, moduleId: value, topicId: "" })
                    }
                    disabled={!formData.courseId || modules.length === 0}
                  >
                    <SelectTrigger id="module">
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
                    onValueChange={(value) =>
                      setFormData({ ...formData, topicId: value })
                    }
                    disabled={!formData.moduleId || topics.length === 0}
                  >
                    <SelectTrigger id="topic">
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

              <div className="space-y-2">
                <Label htmlFor="files">Attachments (Optional)</Label>
                <div className="border-2 border-dashed border-border rounded-lg p-6 text-center hover:border-primary transition-colors">
                  <input
                    id="files"
                    type="file"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/*,video/*,.pdf,.doc,.docx"
                  />
                  <label htmlFor="files" className="cursor-pointer">
                    <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Click to upload files or drag and drop
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Max 5 files (Images, Videos, PDF, Documents)
                    </p>
                  </label>
                </div>

                {selectedFiles.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {selectedFiles.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-2 bg-muted rounded-lg"
                      >
                        <span className="text-sm truncate">{file.name}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFile(index)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-4">
                <Button type="submit" disabled={loading} className="flex-1">
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    "Submit Doubt"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/student-dashboard")}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SubmitDoubt;
