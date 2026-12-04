import React from 'react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Detail goes to the console only, never to the page.
    console.error('Uncaught error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div role="alert" className="p-6 pt-24">
          <h2 className="text-xl font-semibold text-destructive">Something went wrong</h2>
          <p className="mt-2">Reload the page to try again. If it keeps happening, contact support.</p>
          <button
            type="button"
            className="mt-4 rounded-md border border-border px-4 py-2"
            onClick={() => window.location.reload()}
          >
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
