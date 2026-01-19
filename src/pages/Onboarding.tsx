import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function Onboarding() {
  return (
    <div className="min-h-screen bg-muted/30 px-4 py-16">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Onboarding</p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground">Let’s get you set up</h1>
          <p className="mt-3 text-muted-foreground">
            We will capture company details, hiring goals, and team preferences here. For now, this
            page confirms the onboarding route exists for post-signup navigation.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/dashboard">Go to dashboard</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/">Back to home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
