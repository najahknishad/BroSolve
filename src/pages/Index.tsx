import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { MessageSquare, Users, TrendingUp, Award, Clock, Shield } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-light">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary via-secondary to-primary py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center animate-fade-in">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6">
              BroMentor
            </h1>
            <p className="text-xl sm:text-2xl text-white/90 mb-8 max-w-3xl mx-auto">
              Your doubt. Our support. Resolved in record time.
            </p>
            <p className="text-lg text-white/80 mb-10 max-w-2xl mx-auto">
              Brototype's comprehensive learning support platform connecting students with mentors for instant doubt resolution and progress tracking.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                className="text-lg px-8 py-6 bg-white text-primary hover:bg-white/90 shadow-lg hover:shadow-xl transition-all"
                onClick={() => navigate("/auth")}
              >
                Get Started
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="text-lg px-8 py-6 bg-transparent border-2 border-white text-white hover:bg-white/10"
                onClick={() => navigate("/auth")}
              >
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-light">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-dark mb-4">
              Why Choose BroMentor?
            </h2>
            <p className="text-lg text-dark/70 max-w-2xl mx-auto">
              Built specifically for Brocamp students to ensure every doubt gets resolved efficiently
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="p-6 bg-white shadow-card hover:shadow-card-hover transition-shadow animate-fade-in border-0">
              <div className="mb-4 w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                <MessageSquare className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-dark">Instant Doubt Submission</h3>
              <p className="text-dark/70">
                Submit doubts with text, voice, attachments, and attempted solutions for faster resolution.
              </p>
            </Card>

            <Card className="p-6 bg-white shadow-card hover:shadow-card-hover transition-shadow animate-fade-in border-0">
              <div className="mb-4 w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                <Clock className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-dark">48-Hour SLA</h3>
              <p className="text-dark/70">
                Guaranteed response within 48 hours, with automatic escalation for urgent cases.
              </p>
            </Card>

            <Card className="p-6 bg-white shadow-card hover:shadow-card-hover transition-shadow animate-fade-in border-0">
              <div className="mb-4 w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-dark">Progress Tracking</h3>
              <p className="text-dark/70">
                Visual progress bars and engagement metrics to monitor your learning journey.
              </p>
            </Card>

            <Card className="p-6 bg-white shadow-card hover:shadow-card-hover transition-shadow animate-fade-in border-0">
              <div className="mb-4 w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                <Award className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-dark">Gamification & Badges</h3>
              <p className="text-dark/70">
                Earn verified badges for quality doubts, learning streaks, and achievements.
              </p>
            </Card>

            <Card className="p-6 bg-white shadow-card hover:shadow-card-hover transition-shadow animate-fade-in border-0">
              <div className="mb-4 w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-secondary" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-dark">Expert Support Staff</h3>
              <p className="text-dark/70">
                Dedicated support team with role-based dashboards and real-time notifications.
              </p>
            </Card>

            <Card className="p-6 bg-white shadow-card hover:shadow-card-hover transition-shadow animate-fade-in border-0">
              <div className="mb-4 w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2 text-dark">Transparent Workflow</h3>
              <p className="text-dark/70">
                Track every doubt from submission to resolution with complete transparency.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-dark mb-4">
              How It Works
            </h2>
            <p className="text-lg text-dark/70">
              Simple, transparent, and efficient doubt resolution process
            </p>
          </div>

          <div className="space-y-8">
            {[
              {
                step: "1",
                title: "Submit Your Doubt",
                description: "Create a doubt with description, attempted solution, and optional attachments. Select the course, module, and topic.",
              },
              {
                step: "2",
                title: "Get Assigned to Support",
                description: "Your doubt is automatically assigned to available support staff who specializes in that topic.",
              },
              {
                step: "3",
                title: "Receive Expert Guidance",
                description: "Support staff responds with detailed solutions via text or voice messages. Screen sharing available for complex issues.",
              },
              {
                step: "4",
                title: "Confirm & Earn Badges",
                description: "Mark as resolved when satisfied. Earn verified badges for quality doubts and consistent learning.",
              },
            ].map((item) => (
              <div key={item.step} className="flex gap-6 items-start animate-fade-in">
                <div className="flex-shrink-0 w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center text-xl font-bold">
                  {item.step}
                </div>
                <div>
                  <h3 className="text-xl font-semibold mb-2 text-dark">{item.title}</h3>
                  <p className="text-dark/70">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-light">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-6 text-dark">
            Ready to Get Your Doubts Resolved?
          </h2>
          <p className="text-lg text-dark/70 mb-8">
            Join BroMentor today and experience the fastest doubt resolution support for Brocamp students.
          </p>
          <Button
            size="lg"
            className="text-lg px-8 py-6 bg-primary text-white hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all"
            onClick={() => navigate("/auth")}
          >
            Sign Up Now
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-6 lg:px-8 bg-white border-t border-gray-200">
        <div className="max-w-7xl mx-auto text-center text-dark/70">
          <p>&copy; 2025 BroMentor - Brototype Learning Support Platform. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
