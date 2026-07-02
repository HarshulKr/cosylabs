import React from 'react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center bg-cream dark:bg-zinc-950 transition-colors duration-300">
          <div className="glass-card max-w-md w-full p-8 border border-white/50 dark:border-zinc-800/80 shadow-2xl flex flex-col items-center text-center gap-6">
            <h1 className="text-xl font-extrabold text-ink dark:text-zinc-100">
              Something went wrong
            </h1>
            <p className="text-sm text-ink-muted dark:text-zinc-400 max-w-sm">
              An unexpected error occurred in the application. Please try reloading the page.
            </p>
            {this.state.error && (
              <pre className="text-[10px] text-left p-3 rounded-lg bg-zinc-100/50 dark:bg-zinc-900/50 border border-zinc-200/20 dark:border-zinc-800 text-red-500 overflow-auto max-w-full max-h-32 w-full font-mono">
                {this.state.error.toString()}
              </pre>
            )}
            <button
              type="button"
              onClick={this.handleReset}
              className="px-6 py-2.5 rounded-xl bg-accent-coral hover:bg-accent-coral/95 hover:scale-[1.02] text-white text-xs font-bold uppercase tracking-wider transition-all duration-300 shadow-md shadow-accent-coral/25"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
