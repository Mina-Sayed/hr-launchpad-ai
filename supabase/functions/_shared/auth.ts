import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
const SB_PUBLISHABLE_KEY = Deno.env.get('SB_PUBLISHABLE_KEY') ?? '';

type VerifiedAuth =
  | { kind: 'authenticated'; token: string; userId: string }
  | { kind: 'service_role'; token: string };

const getBearerToken = (authHeader: string) => authHeader.replace(/^Bearer\s+/i, '').trim();

const getClaimString = (claims: unknown, key: string) => {
  if (!claims || typeof claims !== 'object' || !(key in claims)) return null;
  const value = (claims as Record<string, unknown>)[key];
  return typeof value === 'string' ? value : null;
};

export async function verifyRequestAuth(authHeader: string): Promise<VerifiedAuth> {
  if (!SUPABASE_URL || (!SUPABASE_ANON_KEY && !SB_PUBLISHABLE_KEY)) {
    throw new Error('Supabase environment is not configured');
  }

  const token = getBearerToken(authHeader);
  if (!token) {
    throw new Error('Missing bearer token');
  }

  const authClient = createClient(SUPABASE_URL, SB_PUBLISHABLE_KEY || SUPABASE_ANON_KEY);
  const { data, error } = await authClient.auth.getClaims(token);
  if (error || !data?.claims) {
    throw new Error('Invalid JWT');
  }

  const role = getClaimString(data.claims, 'role');
  if (role === 'service_role') {
    return { kind: 'service_role', token };
  }

  const userId = getClaimString(data.claims, 'sub');
  if (role === 'authenticated' && userId) {
    return { kind: 'authenticated', token, userId };
  }

  throw new Error('Invalid JWT');
}

