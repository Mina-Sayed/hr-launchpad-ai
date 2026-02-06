-- HR SaaS Boilerplate - Complete Database Schema

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================
-- ENUMS
-- =============================================

-- Membership roles enum
CREATE TYPE public.membership_role AS ENUM ('OWNER', 'HR_MANAGER', 'RECRUITER', 'VIEWER');

-- Job status enum
CREATE TYPE public.job_status AS ENUM ('OPEN', 'CLOSED');

-- Candidate pipeline status enum
CREATE TYPE public.candidate_status AS ENUM ('NEW', 'SHORTLISTED', 'INTERVIEW', 'REJECTED', 'HIRED');

-- Subscription status enum
CREATE TYPE public.subscription_status AS ENUM ('ACTIVE', 'CANCELED', 'PAST_DUE', 'TRIALING', 'INCOMPLETE');

-- Subscription plan enum
CREATE TYPE public.subscription_plan AS ENUM ('FREE', 'PRO', 'AGENCY');

-- Invite status enum
CREATE TYPE public.invite_status AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'REVOKED');

-- =============================================
-- PROFILES TABLE (User metadata)
-- =============================================
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- =============================================
-- COMPANIES TABLE (Workspaces/Tenants)
-- =============================================
CREATE TABLE public.companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

-- =============================================
-- MEMBERSHIPS TABLE (User-Company relationship with roles)
-- =============================================
CREATE TABLE public.memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  role membership_role NOT NULL DEFAULT 'VIEWER',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, company_id)
);

ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;

-- =============================================
-- SECURITY DEFINER FUNCTIONS (No recursion)
-- =============================================

-- Check if user is a member of a company
CREATE OR REPLACE FUNCTION public.is_member_of_company(_user_id UUID, _company_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships
    WHERE user_id = _user_id AND company_id = _company_id
  )
$$;

-- Check if user has specific role in company
CREATE OR REPLACE FUNCTION public.has_role_in_company(_user_id UUID, _company_id UUID, _role membership_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships
    WHERE user_id = _user_id 
      AND company_id = _company_id 
      AND role = _role
  )
$$;

-- Check if user has at least a certain role level
CREATE OR REPLACE FUNCTION public.has_min_role_in_company(_user_id UUID, _company_id UUID, _min_role membership_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.memberships
    WHERE user_id = _user_id 
      AND company_id = _company_id 
      AND (
        CASE role
          WHEN 'OWNER' THEN 4
          WHEN 'HR_MANAGER' THEN 3
          WHEN 'RECRUITER' THEN 2
          WHEN 'VIEWER' THEN 1
        END >= CASE _min_role
          WHEN 'OWNER' THEN 4
          WHEN 'HR_MANAGER' THEN 3
          WHEN 'RECRUITER' THEN 2
          WHEN 'VIEWER' THEN 1
        END
      )
  )
$$;

-- Get user's role in company
CREATE OR REPLACE FUNCTION public.get_user_role_in_company(_user_id UUID, _company_id UUID)
RETURNS membership_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.memberships
  WHERE user_id = _user_id AND company_id = _company_id
  LIMIT 1
$$;

-- =============================================
-- COMPANIES RLS POLICIES
-- =============================================

CREATE POLICY "Members can view their companies"
  ON public.companies FOR SELECT
  TO authenticated
  USING (public.is_member_of_company(auth.uid(), id));

CREATE POLICY "Authenticated users can create companies"
  ON public.companies FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Owners can update their company"
  ON public.companies FOR UPDATE
  TO authenticated
  USING (public.has_role_in_company(auth.uid(), id, 'OWNER'));

CREATE POLICY "Owners can delete their company"
  ON public.companies FOR DELETE
  TO authenticated
  USING (public.has_role_in_company(auth.uid(), id, 'OWNER'));

-- =============================================
-- MEMBERSHIPS RLS POLICIES
-- =============================================

CREATE POLICY "Members can view memberships in their companies"
  ON public.memberships FOR SELECT
  TO authenticated
  USING (public.is_member_of_company(auth.uid(), company_id));

CREATE POLICY "Users can create their own membership"
  ON public.memberships FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Owners and HR Managers can manage memberships"
  ON public.memberships FOR UPDATE
  TO authenticated
  USING (public.has_min_role_in_company(auth.uid(), company_id, 'HR_MANAGER'));

CREATE POLICY "Owners can delete memberships"
  ON public.memberships FOR DELETE
  TO authenticated
  USING (public.has_role_in_company(auth.uid(), company_id, 'OWNER'));

-- =============================================
-- SUBSCRIPTIONS TABLE
-- =============================================
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL UNIQUE REFERENCES public.companies(id) ON DELETE CASCADE,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  plan subscription_plan NOT NULL DEFAULT 'FREE',
  status subscription_status NOT NULL DEFAULT 'ACTIVE',
  monthly_credits INTEGER NOT NULL DEFAULT 200,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  credits_reset_at TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view their company subscription"
  ON public.subscriptions FOR SELECT
  TO authenticated
  USING (public.is_member_of_company(auth.uid(), company_id));

CREATE POLICY "System can insert subscriptions"
  ON public.subscriptions FOR INSERT
  TO authenticated
  WITH CHECK (public.is_member_of_company(auth.uid(), company_id));

CREATE POLICY "Owners can update subscription"
  ON public.subscriptions FOR UPDATE
  TO authenticated
  USING (public.has_role_in_company(auth.uid(), company_id, 'OWNER'));

-- =============================================
-- CREDIT BALANCES TABLE
-- =============================================
CREATE TABLE public.credit_balances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL UNIQUE REFERENCES public.companies(id) ON DELETE CASCADE,
  credits_remaining INTEGER NOT NULL DEFAULT 200,
  credits_used_this_period INTEGER NOT NULL DEFAULT 0,
  last_reset_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.credit_balances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view their company credits"
  ON public.credit_balances FOR SELECT
  TO authenticated
  USING (public.is_member_of_company(auth.uid(), company_id));

CREATE POLICY "System can insert credit balances"
  ON public.credit_balances FOR INSERT
  TO authenticated
  WITH CHECK (public.is_member_of_company(auth.uid(), company_id));

-- Update policy handled by edge functions with service role

-- =============================================
-- AI USAGE EVENTS TABLE
-- =============================================
CREATE TABLE public.ai_usage_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  credits_used INTEGER NOT NULL,
  input_tokens INTEGER,
  output_tokens INTEGER,
  estimated_cost_usd DECIMAL(10, 6),
  provider TEXT NOT NULL DEFAULT 'lovable-ai',
  model TEXT NOT NULL,
  latency_ms INTEGER,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_usage_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view their company AI usage"
  ON public.ai_usage_events FOR SELECT
  TO authenticated
  USING (public.is_member_of_company(auth.uid(), company_id));

CREATE POLICY "Authenticated users can insert AI usage events"
  ON public.ai_usage_events FOR INSERT
  TO authenticated
  WITH CHECK (public.is_member_of_company(auth.uid(), company_id) AND user_id = auth.uid());

-- =============================================
-- JOBS TABLE
-- =============================================
CREATE TABLE public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  required_skills TEXT[] DEFAULT '{}',
  experience_level TEXT,
  location TEXT,
  salary_range TEXT,
  status job_status NOT NULL DEFAULT 'OPEN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view jobs in their companies"
  ON public.jobs FOR SELECT
  TO authenticated
  USING (public.is_member_of_company(auth.uid(), company_id));

CREATE POLICY "Recruiters+ can create jobs"
  ON public.jobs FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_min_role_in_company(auth.uid(), company_id, 'RECRUITER')
    AND created_by = auth.uid()
  );

CREATE POLICY "Recruiters+ can update jobs"
  ON public.jobs FOR UPDATE
  TO authenticated
  USING (public.has_min_role_in_company(auth.uid(), company_id, 'RECRUITER'));

CREATE POLICY "HR Managers+ can delete jobs"
  ON public.jobs FOR DELETE
  TO authenticated
  USING (public.has_min_role_in_company(auth.uid(), company_id, 'HR_MANAGER'));

-- =============================================
-- CANDIDATES TABLE
-- =============================================
CREATE TABLE public.candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  job_id UUID REFERENCES public.jobs(id) ON DELETE SET NULL,
  added_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  status candidate_status NOT NULL DEFAULT 'NEW',
  -- CV storage info
  cv_bucket TEXT,
  cv_path TEXT,
  cv_filename TEXT,
  cv_mime_type TEXT,
  cv_size_bytes INTEGER,
  -- AI analysis results
  ai_summary TEXT,
  ai_score INTEGER,
  extracted_skills TEXT[] DEFAULT '{}',
  extracted_experience TEXT,
  extracted_education TEXT,
  match_score INTEGER,
  match_reasons TEXT[],
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view candidates in their companies"
  ON public.candidates FOR SELECT
  TO authenticated
  USING (public.is_member_of_company(auth.uid(), company_id));

CREATE POLICY "Recruiters+ can create candidates"
  ON public.candidates FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_min_role_in_company(auth.uid(), company_id, 'RECRUITER')
    AND added_by = auth.uid()
  );

CREATE POLICY "Recruiters+ can update candidates"
  ON public.candidates FOR UPDATE
  TO authenticated
  USING (public.has_min_role_in_company(auth.uid(), company_id, 'RECRUITER'));

CREATE POLICY "HR Managers+ can delete candidates"
  ON public.candidates FOR DELETE
  TO authenticated
  USING (public.has_min_role_in_company(auth.uid(), company_id, 'HR_MANAGER'));

-- =============================================
-- INVITES TABLE
-- =============================================
CREATE TABLE public.invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  invited_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role membership_role NOT NULL DEFAULT 'VIEWER',
  status invite_status NOT NULL DEFAULT 'PENDING',
  token TEXT NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(32), 'hex'),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view invites in their companies"
  ON public.invites FOR SELECT
  TO authenticated
  USING (public.is_member_of_company(auth.uid(), company_id));

CREATE POLICY "HR Managers+ can create invites"
  ON public.invites FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_min_role_in_company(auth.uid(), company_id, 'HR_MANAGER')
    AND invited_by = auth.uid()
  );

CREATE POLICY "HR Managers+ can update invites"
  ON public.invites FOR UPDATE
  TO authenticated
  USING (public.has_min_role_in_company(auth.uid(), company_id, 'HR_MANAGER'));

-- =============================================
-- STORAGE BUCKET FOR CVS
-- =============================================
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('cvs', 'cvs', false, 10485760);  -- 10MB limit

-- Storage policies for CVs
CREATE POLICY "Members can view CVs from their companies"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'cvs' 
    AND public.is_member_of_company(
      auth.uid(), 
      (storage.foldername(name))[1]::uuid
    )
  );

CREATE POLICY "Recruiters+ can upload CVs"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'cvs'
    AND public.has_min_role_in_company(
      auth.uid(),
      (storage.foldername(name))[1]::uuid,
      'RECRUITER'
    )
  );

CREATE POLICY "HR Managers+ can delete CVs"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'cvs'
    AND public.has_min_role_in_company(
      auth.uid(),
      (storage.foldername(name))[1]::uuid,
      'HR_MANAGER'
    )
  );

-- =============================================
-- TRIGGERS FOR UPDATED_AT
-- =============================================
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON public.companies
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_memberships_updated_at BEFORE UPDATE ON public.memberships
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_credit_balances_updated_at BEFORE UPDATE ON public.credit_balances
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_jobs_updated_at BEFORE UPDATE ON public.jobs
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_candidates_updated_at BEFORE UPDATE ON public.candidates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- =============================================
-- TRIGGER: Auto-create profile on user signup
-- =============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name'),
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- =============================================
-- TRIGGER: Auto-create subscription & credits on company creation
-- =============================================
CREATE OR REPLACE FUNCTION public.handle_new_company()
RETURNS TRIGGER AS $$
BEGIN
  -- Create free subscription
  INSERT INTO public.subscriptions (company_id, plan, status, monthly_credits, credits_reset_at)
  VALUES (NEW.id, 'FREE', 'ACTIVE', 200, now() + interval '30 days');
  
  -- Create credit balance
  INSERT INTO public.credit_balances (company_id, credits_remaining, last_reset_at)
  VALUES (NEW.id, 200, now());
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_company_created
  AFTER INSERT ON public.companies
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_company();

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================
CREATE INDEX idx_memberships_user_id ON public.memberships(user_id);
CREATE INDEX idx_memberships_company_id ON public.memberships(company_id);
CREATE INDEX idx_jobs_company_id ON public.jobs(company_id);
CREATE INDEX idx_jobs_status ON public.jobs(status);
CREATE INDEX idx_candidates_company_id ON public.candidates(company_id);
CREATE INDEX idx_candidates_job_id ON public.candidates(job_id);
CREATE INDEX idx_candidates_status ON public.candidates(status);
CREATE INDEX idx_ai_usage_company_id ON public.ai_usage_events(company_id);
CREATE INDEX idx_ai_usage_created_at ON public.ai_usage_events(created_at);
CREATE INDEX idx_invites_token ON public.invites(token);
CREATE INDEX idx_invites_email ON public.invites(email);
