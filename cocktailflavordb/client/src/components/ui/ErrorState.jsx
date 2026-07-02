import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import Button from './Button';

export function ErrorState({
  message = 'An error occurred while fetching information.',
  onRetry
}) {
  return (
    <div className="flex flex-col items-center justify-center p-10 text-center glass-card max-w-md mx-auto animate-fade-in border-red-200/30 w-full">
      <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/20 text-red-500 dark:text-red-400 flex items-center justify-center mb-3">
        <AlertCircle size={22} />
      </div>
      <h3 className="text-base font-bold text-ink dark:text-zinc-200 mb-1">Unable to Load</h3>
      <p className="text-xs text-ink-muted dark:text-zinc-400 leading-relaxed max-w-[280px] mb-4">
        {message}
      </p>
      {onRetry && (
        <Button variant="primary" onClick={onRetry} className="py-2 px-5 text-xs">
          <RefreshCw size={14} />
          Try Again
        </Button>
      )}
    </div>
  );
}

export default ErrorState;
