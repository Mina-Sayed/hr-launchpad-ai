import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-muted/30 px-4 py-16">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Dashboard</p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground">Welcome to HireAI</h1>
          <p className="mt-3 text-muted-foreground">
            You are signed in. This is a placeholder dashboard so navigation targets land on a real
            route while we build out analytics, pipelines, and team management.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/onboarding">Continue onboarding</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/">Back to home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
