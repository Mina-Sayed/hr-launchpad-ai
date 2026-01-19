import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import { InfoPage } from "./pages/InfoPage";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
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
          <Route
            path="/about"
            element={
              <InfoPage
                title="About HireAI"
                description="Learn how HireAI helps HR teams move faster with AI-driven sourcing, screening, and interview workflows."
              />
            }
          />
          <Route
            path="/blog"
            element={
              <InfoPage
                title="HireAI Blog"
                description="Product updates, recruiting insights, and AI best practices for modern talent teams."
              />
            }
          />
          <Route
            path="/careers"
            element={
              <InfoPage
                title="Careers at HireAI"
                description="We're building the future of hiring. Explore open roles and join the team."
              />
            }
          />
          <Route
            path="/docs"
            element={
              <InfoPage
                title="Documentation"
                description="Guides, API references, and onboarding resources to help you launch HireAI quickly."
              />
            }
          />
          <Route
            path="/help"
            element={
              <InfoPage
                title="Help Center"
                description="Find answers to common questions and get support for your HireAI workspace."
              />
            }
          />
          <Route
            path="/contact"
            element={
              <InfoPage
                title="Contact Sales"
                description="Tell us about your hiring goals and we'll connect you with the right solutions."
              />
            }
          />
          <Route
            path="/privacy"
            element={
              <InfoPage
                title="Privacy Policy"
                description="Our commitment to protecting your data and maintaining transparency."
              />
            }
          />
          <Route
            path="/terms"
            element={
              <InfoPage
                title="Terms of Service"
                description="Review the terms that govern your use of HireAI."
              />
            }
          />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
