import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppHeader } from '@/components/layout/AppHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { createInvite, listInvites, resendInvite, revokeInvite } from '@/lib/api/invites';
import { Invite, MembershipRole } from '@/types/database';

const roleOptions: MembershipRole[] = ['HR_MANAGER', 'RECRUITER', 'VIEWER'];

const resolveInviteStatus = (invite: Invite) => {
  if (invite.status === 'PENDING' && new Date(invite.expires_at).getTime() <= Date.now()) {
    return 'EXPIRED';
  }
  return invite.status;
};

export default function Team() {
  const { currentCompany, currentMembership, user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<MembershipRole>('RECRUITER');

  const canInvite = currentMembership?.role === 'OWNER' || currentMembership?.role === 'HR_MANAGER';

  const inviteQuery = useQuery({
    queryKey: ['invites', currentCompany?.id],
    queryFn: () => listInvites(currentCompany?.id ?? ''),
    enabled: Boolean(currentCompany?.id),
  });

  const invalidateInvites = async () => {
    await queryClient.invalidateQueries({ queryKey: ['invites', currentCompany?.id] });
  };

  const inviteMutation = useMutation({
    mutationFn: async () => {
      if (!currentCompany || !user) {
        throw new Error('Workspace not ready');
      }
      return createInvite(currentCompany.id, user.id, email, role);
    },
    onSuccess: async () => {
      toast({ title: 'Invite sent', description: 'Share the invite link with your teammate.' });
      setEmail('');
      await invalidateInvites();
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Unable to create invite.';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (inviteId: string) => revokeInvite(inviteId),
    onSuccess: async () => {
      toast({ title: 'Invite revoked', description: 'The previous invite link is no longer valid.' });
      await invalidateInvites();
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Unable to revoke invite.';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    },
  });

  const resendMutation = useMutation({
    mutationFn: async (invite: Invite) => {
      if (!user) {
        throw new Error('User session is missing.');
      }
      return resendInvite(invite, user.id);
    },
    onSuccess: async (invite) => {
      toast({
        title: 'Invite resent',
        description: `A new invite link was generated for ${invite.email}.`,
      });
      await invalidateInvites();
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Unable to resend invite.';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    },
  });

  const inviteLinks = useMemo(() => {
    if (typeof window === 'undefined') {
      return {} as Record<string, string>;
    }
    return (inviteQuery.data ?? []).reduce<Record<string, string>>((acc, invite) => {
      acc[invite.id] = `${window.location.origin}/accept-invite?token=${invite.token}`;
      return acc;
    }, {});
  }, [inviteQuery.data]);

  if (!currentCompany) {
    return (
      <div className="min-h-screen bg-muted/30">
        <AppHeader />
        <main className="container mx-auto px-4 py-10">
          <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
            Create or select a workspace before inviting teammates.
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader />
      <main className="container mx-auto px-4 py-10">
        <div className="mx-auto max-w-4xl space-y-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Team</p>
            <h1 className="mt-2 text-3xl font-semibold text-foreground">Invite teammates</h1>
            <p className="mt-3 text-muted-foreground">
              Add collaborators to {currentCompany.name}. Roles control access to jobs and candidates.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-foreground">New invite</h2>
            {!canInvite ? (
              <p className="mt-2 text-sm text-muted-foreground">
                You need an HR Manager or Owner role to invite teammates.
              </p>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  inviteMutation.mutate();
                }}
                className="mt-4 grid gap-4 md:grid-cols-[2fr_1fr_auto]"
              >
                <div className="space-y-2">
                  <Label htmlFor="inviteEmail">Email</Label>
                  <Input
                    id="inviteEmail"
                    type="email"
                    placeholder="teammate@company.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select value={role} onValueChange={(value) => setRole(value as MembershipRole)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {roleOptions.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option.replace('_', ' ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button type="submit" className="w-full btn-hero" disabled={inviteMutation.isPending}>
                    {inviteMutation.isPending ? 'Sending...' : 'Send invite'}
                  </Button>
                </div>
              </form>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-foreground">Invites</h2>
            {inviteQuery.isLoading ? (
              <p className="mt-3 text-sm text-muted-foreground">Loading invites...</p>
            ) : inviteQuery.data && inviteQuery.data.length > 0 ? (
              <div className="mt-4 space-y-3">
                {inviteQuery.data.map((invite) => {
                  const status = resolveInviteStatus(invite);
                  const canUseLink = status === 'PENDING';
                  const expiresAt = new Date(invite.expires_at);
                  const link = inviteLinks[invite.id];
                  const isRevoking = revokeMutation.isPending && revokeMutation.variables === invite.id;
                  const isResending = resendMutation.isPending && resendMutation.variables?.id === invite.id;

                  return (
                    <div key={invite.id} className="flex flex-col gap-3 rounded-xl border border-border p-4 md:flex-row md:items-center md:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{invite.email}</p>
                        <p className="text-xs text-muted-foreground">
                          Role: {invite.role.replace('_', ' ')} · Expires: {expiresAt.toLocaleString()}
                        </p>
                        <div className="mt-2">
                          <Badge variant={status === 'PENDING' ? 'secondary' : 'outline'}>{status}</Badge>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!canUseLink}
                          onClick={() => {
                            if (!link) {
                              return;
                            }
                            navigator.clipboard.writeText(link).then(() => {
                              toast({ title: 'Invite link copied' });
                            });
                          }}
                        >
                          Copy link
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={!canUseLink}
                          onClick={() => {
                            if (!link) {
                              return;
                            }
                            window.open(link, '_blank', 'noopener,noreferrer');
                          }}
                        >
                          Open
                        </Button>
                        {canInvite && status === 'PENDING' && (
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={isRevoking}
                            onClick={() => revokeMutation.mutate(invite.id)}
                          >
                            {isRevoking ? 'Revoking...' : 'Revoke'}
                          </Button>
                        )}
                        {canInvite && status !== 'ACCEPTED' && (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={isResending}
                            onClick={() => resendMutation.mutate(invite)}
                          >
                            {isResending ? 'Resending...' : 'Resend'}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">No invites sent yet.</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
