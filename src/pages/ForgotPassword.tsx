import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function ForgotPassword() {
  return (
    <div className="min-h-screen bg-muted/30 px-4 py-16">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Account access</p>
          <h1 className="mt-2 text-3xl font-semibold text-foreground">Reset your password</h1>
          <p className="mt-3 text-muted-foreground">
            Password recovery will live here. Until the flow is wired to Supabase, use the sign-in
            link below to return to the authentication screen.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/signin">Return to sign in</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/">Back to home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
