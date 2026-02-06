import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function Privacy() {
  return (
    <div className="min-h-screen bg-muted/30 px-4 py-16">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Legal</p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground">Privacy Policy</h1>
          <p className="mt-3 text-muted-foreground">
            This policy explains what data HireAI processes, why it is used, and how workspace access
            controls protect candidate and team information.
          </p>
        </div>

        <section className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-foreground">Data We Process</h2>
          <p className="text-sm text-muted-foreground">
            HireAI stores account metadata, workspace membership records, candidate profile details,
            job requirements, and optional CV files uploaded by authorized team members.
          </p>
        </section>

        <section className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-foreground">How Data Is Used</h2>
          <p className="text-sm text-muted-foreground">
            Candidate and role data is used to power recruiting workflows such as pipeline tracking,
            AI resume analysis, and interview question generation. AI output is advisory and should be
            reviewed by hiring teams.
          </p>
        </section>

        <section className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-foreground">Access and Retention</h2>
          <p className="text-sm text-muted-foreground">
            Access is scoped by workspace role permissions. Data retention and deletion are managed by
            workspace administrators and subject to your internal hiring policies.
          </p>
        </section>

        <section className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-foreground">Security Controls</h2>
          <p className="text-sm text-muted-foreground">
            HireAI uses authentication, row-level security policies, and private storage controls to
            reduce unauthorized access risk across tenant workspaces.
          </p>
        </section>

        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/signup">Back to sign up</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/terms">Read terms of service</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
