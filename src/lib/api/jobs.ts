import { supabase } from '@/lib/supabase';
import { Job, JobStatus } from '@/types/database';

export interface JobPayload {
  title: string;
  description?: string | null;
  required_skills: string[];
  experience_level?: string | null;
  location?: string | null;
  salary_range?: string | null;
  status?: JobStatus;
}

export async function listJobs(companyId: string) {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data as Job[];
}

export async function getJob(jobId: string) {
  const { data, error } = await supabase
    .from('jobs')
    .select('*')
    .eq('id', jobId)
    .single();

  if (error) {
    throw error;
  }

  return data as Job;
}

export async function createJob(companyId: string, userId: string, payload: JobPayload) {
  const { data, error } = await supabase
    .from('jobs')
    .insert({
      company_id: companyId,
      created_by: userId,
      title: payload.title,
      description: payload.description ?? null,
      required_skills: payload.required_skills,
      experience_level: payload.experience_level ?? null,
      location: payload.location ?? null,
      salary_range: payload.salary_range ?? null,
      status: payload.status ?? 'OPEN',
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return data as Job;
}

export async function updateJob(jobId: string, payload: JobPayload) {
  const { data, error } = await supabase
    .from('jobs')
    .update({
      title: payload.title,
      description: payload.description ?? null,
      required_skills: payload.required_skills,
      experience_level: payload.experience_level ?? null,
      location: payload.location ?? null,
      salary_range: payload.salary_range ?? null,
      status: payload.status ?? 'OPEN',
    })
    .eq('id', jobId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return data as Job;
}

export async function deleteJob(jobId: string) {
  const { error } = await supabase
    .from('jobs')
    .delete()
    .eq('id', jobId);

  if (error) {
    throw error;
  }
}
