import { supabase } from '@/lib/supabase';

export async function uploadCandidateCv(companyId: string, candidateId: string, file: File) {
  const safeName = file.name.replace(/\s+/g, '-');
  const path = `${companyId}/${candidateId}/${Date.now()}-${safeName}`;

  const { data, error } = await supabase.storage.from('cvs').upload(path, file, {
    contentType: file.type || 'application/octet-stream',
    upsert: true,
  });

  if (error) {
    throw error;
  }

  return { path: data.path };
}

export async function createCvSignedUrl(path: string) {
  const { data, error } = await supabase.storage.from('cvs').createSignedUrl(path, 60);
  if (error) {
    throw error;
  }
  return data.signedUrl;
}
