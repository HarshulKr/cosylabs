import React from 'react';

export function Skeleton({ className = '', ...props }) {
  return (
    <div
      className={`animate-pulse bg-zinc-400/20 dark:bg-zinc-700/40 rounded-2xl ${className}`}
      {...props}
    />
  );
}

export function CardSkeleton() {
  return (
    <div className="glass-card p-4 flex flex-col gap-3 h-[240px] w-full">
      <Skeleton className="h-[130px] w-full" />
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
    </div>
  );
}

export default Skeleton;
