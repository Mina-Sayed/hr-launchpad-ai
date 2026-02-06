import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function Terms() {
  return (
    <div className="min-h-screen bg-muted/30 px-4 py-16">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Legal</p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground">Terms of Service</h1>
          <p className="mt-3 text-muted-foreground">
            These terms govern access to HireAI workspaces, candidate data workflows, and AI-powered
            recruiting features.
          </p>
        </div>

        <section className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-foreground">Account and Workspace Access</h2>
          <p className="text-sm text-muted-foreground">
            You are responsible for all activity under your account. Workspace owners manage access
            levels for team members through role-based permissions.
          </p>
        </section>

        <section className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-foreground">Acceptable Use</h2>
          <p className="text-sm text-muted-foreground">
            You must only upload and process candidate information that you are authorized to use for
            hiring purposes and in compliance with applicable employment and privacy laws.
          </p>
        </section>

        <section className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-foreground">AI Credits and Feature Usage</h2>
          <p className="text-sm text-muted-foreground">
            AI-powered actions consume workspace credits. Usage may be limited when credits are
            exhausted. Teams are responsible for reviewing AI output before making hiring decisions.
          </p>
        </section>

        <section className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-foreground">Service Availability</h2>
          <p className="text-sm text-muted-foreground">
            We continuously improve HireAI and may update features, limits, or interfaces over time.
            Material legal changes will be published on this page.
          </p>
        </section>

        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/signup">Back to sign up</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/privacy">Read privacy policy</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
