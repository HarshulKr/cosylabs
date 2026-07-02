import React from 'react';
import { Search } from 'lucide-react';

export function EmptyState({
  message = 'No results found',
  subMessage = 'Try adjusting your search terms or filters.'
}) {
  return (
    <div className="flex flex-col items-center justify-center p-10 text-center glass-card max-w-md mx-auto animate-fade-in w-full">
      <div className="w-12 h-12 rounded-full bg-accent-coral/10 text-accent-coral flex items-center justify-center mb-3">
        <Search size={22} />
      </div>
      <h3 className="text-base font-bold text-ink dark:text-zinc-200 mb-1">{message}</h3>
      <p className="text-xs text-ink-muted dark:text-zinc-400 leading-relaxed max-w-[280px]">
        {subMessage}
      </p>
    </div>
  );
}

export default EmptyState;
