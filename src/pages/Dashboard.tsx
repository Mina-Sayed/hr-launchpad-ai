import { Link } from 'react-router-dom';
import { Briefcase, Users, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppHeader } from '@/components/layout/AppHeader';
import { useAuth } from '@/contexts/AuthContext';

export default function Dashboard() {
  const { currentCompany, credits } = useAuth();

  return (
    <div className="min-h-screen bg-muted/30">
      <AppHeader />
      <main className="container mx-auto px-4 py-10">
        <div className="space-y-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Dashboard</p>
            <h1 className="mt-2 text-3xl font-semibold text-foreground">
              Welcome back{currentCompany ? `, ${currentCompany.name}` : ''}
            </h1>
            <p className="mt-3 text-muted-foreground">
              Track hiring momentum, manage open roles, and keep your team aligned.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Credits remaining</p>
              <p className="mt-3 text-2xl font-semibold text-foreground">{credits?.credits_remaining ?? 0}</p>
              <p className="mt-2 text-xs text-muted-foreground">Monthly credits for AI workflows.</p>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Open roles</p>
              <p className="mt-3 text-2xl font-semibold text-foreground">Manage jobs</p>
              <Button asChild className="mt-4" variant="outline" size="sm">
                <Link to="/jobs">
                  <Briefcase className="mr-2 h-4 w-4" />
                  View jobs
                </Link>
              </Button>
            </div>
            <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Your team</p>
              <p className="mt-3 text-2xl font-semibold text-foreground">Invite collaborators</p>
              <Button asChild className="mt-4" variant="outline" size="sm">
                <Link to="/team">
                  <UserPlus className="mr-2 h-4 w-4" />
                  Invite teammates
                </Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-foreground">Next steps</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button asChild className="btn-hero">
                <Link to="/jobs">
                  <Briefcase className="mr-2 h-4 w-4" />
                  Create a job
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/candidates">
                  <Users className="mr-2 h-4 w-4" />
                  Add candidates
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
