import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import ForgotPassword from "./pages/ForgotPassword";
import Index from "./pages/Index";
import { InfoPage } from "./pages/InfoPage";
import Jobs from "./pages/Jobs";
import JobEdit from "./pages/JobEdit";
import NotFound from "./pages/NotFound";
import Onboarding from "./pages/Onboarding";
import Privacy from "./pages/Privacy";
import ResetPassword from "./pages/ResetPassword";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import Terms from "./pages/Terms";
import Team from "./pages/Team";
import Candidates from "./pages/Candidates";
import AcceptInvite from "./pages/AcceptInvite";
import { ProtectedRoute } from "./components/ProtectedRoute";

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
                eyebrow="Company"
                title="About HireAI"
                description="Learn how HireAI helps HR teams move faster with AI-driven sourcing, screening, and interview workflows."
                links={[
                  { label: 'Start free trial', to: '/signup' },
                  { label: 'View pricing', to: '/#pricing' },
                ]}
                sections={[
                  {
                    title: 'Mission',
                    body: 'We build practical AI tools that remove repetitive recruiting work so teams can focus on high-signal hiring decisions.',
                  },
                  {
                    title: 'What we optimize',
                    body: 'HireAI is designed for end-to-end recruiting velocity and consistency.',
                    points: [
                      'Structured job setup and role alignment.',
                      'Pipeline visibility across candidates and statuses.',
                      'AI summaries and interview question generation with credit controls.',
                    ],
                  },
                  {
                    title: 'Security-first by default',
                    body: 'Workspace isolation is enforced with Supabase RLS and role-based permissions for jobs, candidates, invites, and storage.',
                  },
                ]}
              />
            }
          />
          <Route
            path="/blog"
            element={
              <InfoPage
                eyebrow="Updates"
                title="HireAI Blog"
                description="Product updates, recruiting insights, and AI best practices for modern talent teams."
                links={[
                  { label: 'Open docs', to: '/docs' },
                  { label: 'Contact support', to: '/help' },
                ]}
                sections={[
                  {
                    title: 'Latest product changes',
                    body: 'Recent releases focus on core hiring workflows: candidate AI analysis, interview question generation, and team invite onboarding.',
                  },
                  {
                    title: 'How-to content',
                    body: 'Planned posts cover interview rubric design, skill-based screening, and improving response time from application to first interview.',
                  },
                  {
                    title: 'Roadmap transparency',
                    body: 'We publish release notes with scope, migration details, and operational impact so teams can adopt changes confidently.',
                  },
                ]}
              />
            }
          />
          <Route
            path="/careers"
            element={
              <InfoPage
                eyebrow="Careers"
                title="Careers at HireAI"
                description="We're building the future of hiring. Explore open roles and join the team."
                links={[
                  { label: 'Contact recruiting', to: '/contact' },
                  { label: 'About HireAI', to: '/about' },
                ]}
                sections={[
                  {
                    title: 'How we work',
                    body: 'Small product teams, direct ownership, and shipping in short cycles. We value clarity, accountability, and customer outcomes.',
                  },
                  {
                    title: 'Roles we hire for',
                    body: 'We typically hire across frontend engineering, backend/platform engineering, and product design for recruiting experiences.',
                  },
                  {
                    title: 'Application process',
                    body: 'Send your profile and role interest through Contact Sales or support channels and we will route it to the hiring team.',
                  },
                ]}
              />
            }
          />
          <Route
            path="/docs"
            element={
              <InfoPage
                eyebrow="Documentation"
                title="Documentation"
                description="Guides, API references, and onboarding resources to help you launch HireAI quickly."
                links={[
                  { label: 'Create workspace', to: '/onboarding' },
                  { label: 'Invite teammates', to: '/team' },
                ]}
                sections={[
                  {
                    title: 'Getting started',
                    body: 'Sign up, create a workspace, and define your first job with required skills and hiring context.',
                    points: [
                      'Add candidate profiles and optionally upload CVs.',
                      'Generate AI summaries and interview questions.',
                      'Track usage through monthly credit balances.',
                    ],
                  },
                  {
                    title: 'Role permissions',
                    body: 'Owners and HR Managers can manage invites and destructive actions. Recruiters can create and update jobs/candidates. Viewers have read-focused access.',
                  },
                  {
                    title: 'Environment setup',
                    body: 'Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `GEMINI_API_KEY` for local or deployed environments.',
                  },
                ]}
              />
            }
          />
          <Route
            path="/help"
            element={
              <InfoPage
                eyebrow="Support"
                title="Help Center"
                description="Find answers to common questions and get support for your HireAI workspace."
                links={[
                  { label: 'Contact support', to: '/contact' },
                  { label: 'Read docs', to: '/docs' },
                ]}
                sections={[
                  {
                    title: 'Common issues',
                    body: 'Most setup problems are related to missing Supabase environment variables, expired sessions, or workspace role permissions.',
                    points: [
                      'If AI requests fail with JWT errors, sign out and sign in again after verifying env keys.',
                      'If actions fail with permission errors, confirm your workspace role.',
                    ],
                  },
                  {
                    title: 'Response times',
                    body: 'For launch-stage users we target same-business-day responses for blocking issues and next-business-day responses for non-blocking requests.',
                  },
                ]}
              />
            }
          />
          <Route
            path="/contact"
            element={
              <InfoPage
                eyebrow="Contact"
                title="Contact Sales"
                description="Tell us about your hiring goals and we'll connect you with the right solutions."
                links={[
                  { label: 'Start free trial', to: '/signup' },
                  { label: 'Help center', to: '/help' },
                ]}
                sections={[
                  {
                    title: 'What to include',
                    body: 'Share current team size, monthly hiring volume, and the parts of recruiting you want to automate first.',
                  },
                  {
                    title: 'Best channels',
                    body: 'Use your account owner email when possible so we can quickly map your request to the correct workspace.',
                  },
                  {
                    title: 'Pilot planning',
                    body: 'We can help set up a pilot covering job setup, candidate workflow migration, and success metrics for the first 30 days.',
                  },
                ]}
              />
            }
          />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/onboarding"
            element={
              <ProtectedRoute requireCompany={false}>
                <Onboarding />
              </ProtectedRoute>
            }
          />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/accept-invite" element={<AcceptInvite />} />
          <Route
            path="/jobs"
            element={
              <ProtectedRoute>
                <Jobs />
              </ProtectedRoute>
            }
          />
          <Route
            path="/jobs/new"
            element={
              <ProtectedRoute>
                <JobEdit />
              </ProtectedRoute>
            }
          />
          <Route
            path="/jobs/:jobId"
            element={
              <ProtectedRoute>
                <JobEdit />
              </ProtectedRoute>
            }
          />
          <Route
            path="/candidates"
            element={
              <ProtectedRoute>
                <Candidates />
              </ProtectedRoute>
            }
          />
          <Route
            path="/team"
            element={
              <ProtectedRoute>
                <Team />
              </ProtectedRoute>
            }
          />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
