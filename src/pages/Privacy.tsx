import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function Privacy() {
  return (
    <div className="min-h-screen bg-muted/30 px-4 py-16">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Legal</p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground">Privacy Policy</h1>
          <p className="mt-3 text-muted-foreground">
            We will document how we handle candidate data, analytics, and communications here. This
            placeholder ensures the privacy link points to a live route.
          </p>
        </div>
        <Button variant="outline" asChild className="w-fit">
          <Link to="/signup">Back to sign up</Link>
        </Button>
      </div>
    </div>
  );
}
