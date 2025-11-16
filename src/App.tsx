import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import MyDoubts from "./pages/MyDoubts";
import MyProgress from "./pages/MyProgress";
import MyBadges from "./pages/MyBadges";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";
import StaffDashboard from "./pages/StaffDashboard";
import DoubtChat from "./pages/DoubtChat";
import SubmitDoubt from "./pages/SubmitDoubt";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/submit-doubt" element={<SubmitDoubt />} />
          <Route path="/my-doubts" element={<MyDoubts />} />
          <Route path="/doubt/:doubtId" element={<DoubtChat />} />
          <Route path="/my-progress" element={<MyProgress />} />
          <Route path="/my-badges" element={<MyBadges />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/staff-dashboard" element={<StaffDashboard />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
