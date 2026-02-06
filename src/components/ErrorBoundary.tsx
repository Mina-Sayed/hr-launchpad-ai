import { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { reportClientError } from '@/lib/observability';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportClientError(error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-6 text-center shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">Something went wrong</p>
            <h1 className="text-2xl font-semibold text-foreground">We hit an unexpected error</h1>
            <p className="text-sm text-muted-foreground">
              Try reloading the page. If the problem continues, contact support.
            </p>
            <Button onClick={this.handleReload} className="btn-hero w-full">
              Reload
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
