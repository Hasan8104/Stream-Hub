import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error?.message || 'Unexpected application error' };
  }

  override render() {
    if (this.state.hasError) {
      let friendly = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendly = `Database operation (${parsed.operationType}) failed: ${parsed.error}`;
        }
      } catch {
        // Keep raw error string
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#0F0F0F] text-[#0F0F0F] dark:text-[#F1F1F1] p-6">
          <div className="max-w-md w-full rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-50 dark:bg-[#181818] p-6 text-center space-y-4 shadow-xl">
            <div className="w-12 h-12 rounded-full bg-red-500/15 text-[#FF0000] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="text-lg font-bold">Something went wrong</h1>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-9 px-5 rounded-full bg-[#FF0000] text-white text-xs font-semibold inline-flex items-center gap-2 hover:bg-[#CC0000]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reload StreamHub
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
