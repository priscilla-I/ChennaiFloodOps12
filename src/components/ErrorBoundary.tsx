import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

/**
 * Catches unexpected rendering errors in child subtrees and presents an accessible recovery panel.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected interface error occurred.',
    };
  }

  public componentDidCatch(error: Error): void {
    console.error('[FloodOps] UI boundary caught error:', error.message);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="m-6 rounded-lg border border-red-300 bg-red-50 p-6 text-red-900"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-red-700 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold">Dashboard Section Unavailable</h2>
              <p className="mt-1 text-sm text-red-800">{this.state.message}</p>
              <button
                type="button"
                onClick={this.handleReset}
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-red-800 px-4 py-2 text-sm font-medium text-white hover:bg-red-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reload Panel
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
