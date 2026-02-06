import { supabase } from '@/lib/supabase';
import { Candidate, CandidateStatus } from '@/types/database';

export interface CandidatePayload {
  name: string;
  email?: string | null;
  phone?: string | null;
  status?: CandidateStatus;
  job_id?: string | null;
  notes?: string | null;
}

export async function listCandidates(companyId: string) {
  const { data, error } = await supabase
    .from('candidates')
    .select('*, job:jobs(id, title)')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data as Candidate[];
}

export async function createCandidate(companyId: string, userId: string, payload: CandidatePayload) {
  const { data, error } = await supabase
    .from('candidates')
    .insert({
      company_id: companyId,
      added_by: userId,
      name: payload.name,
      email: payload.email ?? null,
      phone: payload.phone ?? null,
      status: payload.status ?? 'NEW',
      job_id: payload.job_id ?? null,
      notes: payload.notes ?? null,
    })
    .select('*, job:jobs(id, title)')
    .single();

  if (error) {
    throw error;
  }

  return data as Candidate;
}

export async function updateCandidate(candidateId: string, payload: Partial<CandidatePayload>) {
  const { data, error } = await supabase
    .from('candidates')
    .update({
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      status: payload.status,
      job_id: payload.job_id,
      notes: payload.notes,
    })
    .eq('id', candidateId)
    .select('*, job:jobs(id, title)')
    .single();

  if (error) {
    throw error;
  }

  return data as Candidate;
}

export async function attachCandidateCv(candidateId: string, cvData: {
  cv_bucket: string;
  cv_path: string;
  cv_filename: string;
  cv_mime_type: string;
  cv_size_bytes: number;
}) {
  const { data, error } = await supabase
    .from('candidates')
    .update(cvData)
    .eq('id', candidateId)
    .select('*, job:jobs(id, title)')
    .single();

  if (error) {
    throw error;
  }

  return data as Candidate;
}

export async function deleteCandidate(candidateId: string) {
  const { error } = await supabase
    .from('candidates')
    .delete()
    .eq('id', candidateId);

  if (error) {
    throw error;
  }
}
