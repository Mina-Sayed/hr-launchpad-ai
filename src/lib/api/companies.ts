import { supabase } from '@/lib/supabase';
import { Company } from '@/types/database';

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');

export async function createCompanyWithMembership(userId: string, name: string) {
  const baseSlug = slugify(name);
  const slug = baseSlug
    ? `${baseSlug}-${Math.random().toString(36).slice(2, 8)}`
    : Math.random().toString(36).slice(2, 8);

  const { data: company, error: companyError } = await supabase
    .from('companies')
    .insert({ name, slug, created_by: userId })
    .select('*')
    .single();

  if (companyError) {
    throw companyError;
  }

  const { error: membershipError } = await supabase
    .from('memberships')
    .insert({
      user_id: userId,
      company_id: company.id,
      role: 'OWNER',
    });

  if (membershipError) {
    throw membershipError;
  }

  return company as Company;
}
