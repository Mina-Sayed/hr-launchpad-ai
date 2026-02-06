import { supabase } from '@/lib/supabase';
import { Invite, InviteStatus, MembershipRole } from '@/types/database';

export async function listInvites(companyId: string) {
  const { data, error } = await supabase
    .from('invites')
    .select('*')
    .eq('company_id', companyId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return data as Invite[];
}

export async function createInvite(companyId: string, invitedBy: string, email: string, role: MembershipRole) {
  const { data, error } = await supabase
    .from('invites')
    .insert({
      company_id: companyId,
      invited_by: invitedBy,
      email,
      role,
    })
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return data as Invite;
}

export async function updateInviteStatus(inviteId: string, status: InviteStatus) {
  const { data, error } = await supabase
    .from('invites')
    .update({ status })
    .eq('id', inviteId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return data as Invite;
}

export async function revokeInvite(inviteId: string) {
  return updateInviteStatus(inviteId, 'REVOKED');
}

export async function resendInvite(invite: Invite, invitedBy: string) {
  await revokeInvite(invite.id);
  return createInvite(invite.company_id, invitedBy, invite.email, invite.role);
}

export async function acceptInvite(inviteToken: string) {
  const untypedRpcClient = supabase as unknown as {
    rpc: (
      fn: string,
      args: Record<string, unknown>
    ) => Promise<{ data: unknown; error: unknown }>;
  };

  const { data, error } = await untypedRpcClient.rpc('accept_invite', { invite_token: inviteToken });
  if (error) {
    throw error;
  }
  return data as string;
}
