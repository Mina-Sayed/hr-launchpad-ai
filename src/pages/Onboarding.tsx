import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { AppHeader } from '@/components/layout/AppHeader';
import { useAuth } from '@/contexts/AuthContext';
import { createCompanyWithMembership } from '@/lib/api/companies';

export default function Onboarding() {
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, currentCompany, companies, refreshCompanies, switchCompany, refreshCredits } = useAuth();

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) {
      return;
    }

    setLoading(true);
    try {
      const company = await createCompanyWithMembership(user.id, companyName.trim());
      switchCompany(company.id);
      await refreshCompanies();
      await refreshCredits(company.id);
      toast({ title: 'Workspace created', description: `${company.name} is ready to go.` });
      navigate('/dashboard');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to create workspace.';
      toast({ title: 'Error', description: message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader />
      <main className="container mx-auto px-4 py-10">
        <div className="mx-auto max-w-2xl space-y-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Onboarding</p>
            <h1 className="mt-2 text-3xl font-semibold text-foreground">Set up your workspace</h1>
            <p className="mt-3 text-muted-foreground">
              Create a company workspace to start managing jobs, candidates, and your hiring team.
            </p>
          </div>

          {currentCompany ? (
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <p className="text-sm text-muted-foreground">You are already connected to:</p>
              <p className="mt-2 text-lg font-semibold text-foreground">{currentCompany.name}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button onClick={() => navigate('/dashboard')} className="btn-hero">
                  Go to dashboard
                </Button>
                <Button variant="outline" onClick={() => navigate('/jobs')}>
                  View jobs
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
              <div className="space-y-2">
                <Label htmlFor="companyName">Company name</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="companyName"
                    placeholder="Acme Recruiting"
                    value={companyName}
                    onChange={(event) => setCompanyName(event.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
              <Button type="submit" className="w-full btn-hero" disabled={loading || !companyName.trim()}>
                {loading ? 'Creating workspace...' : 'Create workspace'}
              </Button>
            </form>
          )}

          {companies.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Your workspaces</h2>
              <div className="mt-3 grid gap-3">
                {companies.map((membership) => (
                  <button
                    key={membership.company_id}
                    type="button"
                    onClick={() => {
                      switchCompany(membership.company_id);
                      refreshCredits(membership.company_id);
                      navigate('/dashboard');
                    }}
                    className="flex items-center justify-between rounded-xl border border-border px-4 py-3 text-left hover:bg-muted/50"
                  >
                    <span className="font-medium text-foreground">{membership.company?.name}</span>
                    <span className="text-xs text-muted-foreground">{membership.role}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
