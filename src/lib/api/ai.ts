import { supabase } from '@/lib/supabase';
import { Candidate, InterviewQuestion } from '@/types/database';

export interface ResumeAnalysisResponse {
  candidate: Candidate;
  credits_remaining: number;
}

export interface InterviewQuestionsResponse {
  interview_question: InterviewQuestion;
  credits_remaining: number;
}

const normalizeEdgeAuthError = (error: unknown) => {
  const message =
    error && typeof error === 'object' && 'message' in error && typeof (error as { message: unknown }).message === 'string'
      ? (error as { message: string }).message
      : null;

  if (message?.toLowerCase().includes('invalid jwt')) {
    return new Error(
      'Invalid JWT. Fix: set VITE_SUPABASE_ANON_KEY (anon/public API key) in your frontend .env, restart dev server, clear site data/localStorage, then sign in again.'
    );
  }

  return error instanceof Error ? error : new Error('AI request failed');
};

const ensureAccessToken = async () => {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw error;
  }

  let session = data.session;
  if (session?.expires_at && session.expires_at * 1000 < Date.now() + 60_000) {
    const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
    if (refreshError) {
      throw refreshError;
    }
    session = refreshData.session ?? session;
  }

  if (!session?.access_token) {
    throw new Error('Not authenticated. Please sign in again.');
  }

  return session.access_token;
};

export async function analyzeResume(companyId: string, candidateId: string, jobId?: string | null) {
  const accessToken = await ensureAccessToken();
  const { data, error } = await supabase.functions.invoke<ResumeAnalysisResponse>('resume-analyze', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: {
      company_id: companyId,
      candidate_id: candidateId,
      job_id: jobId ?? null,
    },
  });

  if (error) {
    throw normalizeEdgeAuthError(error);
  }

  return data;
}

export async function generateInterviewQuestions(
  companyId: string,
  jobId: string | null,
  candidateId: string | null,
  count = 6
) {
  const accessToken = await ensureAccessToken();
  const { data, error } = await supabase.functions.invoke<InterviewQuestionsResponse>('interview-questions', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: {
      company_id: companyId,
      job_id: jobId,
      candidate_id: candidateId,
      count,
    },
  });

  if (error) {
    throw normalizeEdgeAuthError(error);
  }

  return data;
}

export async function listInterviewQuestions(companyId: string) {
  const { data, error } = await supabase
    .from('interview_questions')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data as InterviewQuestion[];
}
