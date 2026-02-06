// HR SaaS Database Types

export type MembershipRole = 'OWNER' | 'HR_MANAGER' | 'RECRUITER' | 'VIEWER';
export type JobStatus = 'OPEN' | 'CLOSED';
export type CandidateStatus = 'NEW' | 'SHORTLISTED' | 'INTERVIEW' | 'REJECTED' | 'HIRED';
export type SubscriptionStatus = 'ACTIVE' | 'CANCELED' | 'PAST_DUE' | 'TRIALING' | 'INCOMPLETE';
export type SubscriptionPlan = 'FREE' | 'PRO' | 'AGENCY';
export type InviteStatus = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED';

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Membership {
  id: string;
  user_id: string;
  company_id: string;
  role: MembershipRole;
  created_at: string;
  updated_at: string;
  // Joined fields
  company?: Company;
  profile?: Profile;
}

export interface Subscription {
  id: string;
  company_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  monthly_credits: number;
  current_period_start: string | null;
  current_period_end: string | null;
  credits_reset_at: string | null;
  cancel_at_period_end: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreditBalance {
  id: string;
  company_id: string;
  credits_remaining: number;
  credits_used_this_period: number;
  last_reset_at: string;
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: string;
  company_id: string;
  created_by: string;
  title: string;
  description: string | null;
  required_skills: string[];
  experience_level: string | null;
  location: string | null;
  salary_range: string | null;
  status: JobStatus;
  created_at: string;
  updated_at: string;
  // Computed
  candidates_count?: number;
}

export interface Candidate {
  id: string;
  company_id: string;
  job_id: string | null;
  added_by: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: CandidateStatus;
  cv_bucket: string | null;
  cv_path: string | null;
  cv_filename: string | null;
  cv_mime_type: string | null;
  cv_size_bytes: number | null;
  ai_summary: string | null;
  ai_score: number | null;
  extracted_skills: string[];
  extracted_experience: string | null;
  extracted_education: string | null;
  match_score: number | null;
  match_reasons: string[] | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  job?: Job;
}

export interface Invite {
  id: string;
  company_id: string;
  invited_by: string;
  email: string;
  role: MembershipRole;
  status: InviteStatus;
  token: string;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
  // Joined
  inviter?: Profile;
}

export interface AIUsageEvent {
  id: string;
  company_id: string;
  user_id: string;
  action_type: string;
  credits_used: number;
  input_tokens: number | null;
  output_tokens: number | null;
  estimated_cost_usd: number | null;
  provider: string;
  model: string;
  latency_ms: number | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface InterviewQuestion {
  id: string;
  company_id: string;
  job_id: string | null;
  candidate_id: string | null;
  created_by: string;
  questions: string[];
  created_at: string;
  updated_at: string;
}

export interface ClientErrorEvent {
  id: string;
  user_id: string | null;
  message: string;
  stack: string | null;
  component_stack: string | null;
  path: string | null;
  user_agent: string | null;
  created_at: string;
}

// Plan configuration
export const PLAN_CONFIG: Record<SubscriptionPlan, { credits: number; price: number; name: string; features: string[] }> = {
  FREE: {
    credits: 200,
    price: 0,
    name: 'Free',
    features: [
      '200 AI credits/month',
      '1 team member',
      '5 active jobs',
      'Basic resume analysis',
      'Email support',
    ],
  },
  PRO: {
    credits: 5000,
    price: 49,
    name: 'Pro',
    features: [
      '5,000 AI credits/month',
      'Unlimited team members',
      'Unlimited jobs',
      'Advanced AI matching',
      'Priority support',
      'API access',
    ],
  },
  AGENCY: {
    credits: 20000,
    price: 149,
    name: 'Agency',
    features: [
      '20,000 AI credits/month',
      'Unlimited team members',
      'Unlimited jobs',
      'White-label option',
      'Dedicated support',
      'Custom integrations',
      'Advanced analytics',
    ],
  },
};

// AI action costs
export const AI_ACTION_COSTS = {
  RESUME_ANALYSIS: 10,
  JOB_MATCHING: 5,
  INTERVIEW_QUESTIONS: 8,
};
