import { useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { AppHeader } from '@/components/layout/AppHeader';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { acceptInvite } from '@/lib/api/invites';
import { useAuth } from '@/contexts/AuthContext';

export default function AcceptInvite() {
  const [searchParams] = useSearchParams();
  const token = useMemo(() => {
    const queryToken = searchParams.get('token');
    if (queryToken) {
      return queryToken;
    }
    return sessionStorage.getItem('invite_token') ?? '';
  }, [searchParams]);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { refreshCompanies, switchCompany, refreshCredits, user, loading } = useAuth();

  const acceptMutation = useMutation({
    mutationFn: async () => {
      if (!token) {
        throw new Error('Missing invite token.');
      }
      return acceptInvite(token);
    },
    onSuccess: async (companyId) => {
      sessionStorage.removeItem('invite_token');
      sessionStorage.removeItem('post_auth_next');
      switchCompany(companyId);
      await refreshCompanies();
      await refreshCredits(companyId);
      toast({ title: 'Invite accepted', description: 'Welcome to your new workspace.' });
      navigate('/dashboard');
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : 'Unable to accept invite.';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    },
  });
  const { mutate } = acceptMutation;

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!user) {
      if (token) {
        sessionStorage.setItem('invite_token', token);
      }
      sessionStorage.setItem('post_auth_next', '/accept-invite');
      navigate('/signin?next=/accept-invite', { replace: true });
      return;
    }

    if (token) {
      mutate();
    }
  }, [loading, navigate, token, mutate, user]);

  useEffect(() => {
    if (token) {
      sessionStorage.setItem('invite_token', token);
    }
  }, [token]);

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader />
      <main className="container mx-auto px-4 py-10">
        <div className="mx-auto max-w-xl space-y-4 rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
          <h1 className="text-2xl font-semibold text-foreground">Accepting invite</h1>
          <p className="text-sm text-muted-foreground">
            {acceptMutation.isPending && 'Hang tight while we connect you to the workspace.'}
            {acceptMutation.isError && 'Something went wrong while accepting the invite.'}
            {acceptMutation.isSuccess && 'Invite accepted. Redirecting to your dashboard...'}
            {!token && 'This invite link is missing a token.'}
          </p>
          {!acceptMutation.isPending && (
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="outline" onClick={() => navigate('/dashboard')}>
                Go to dashboard
              </Button>
              <Button variant="ghost" onClick={() => navigate('/signin')}>
                Sign in with another account
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
