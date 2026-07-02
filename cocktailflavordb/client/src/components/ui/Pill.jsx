import React from 'react';

export function Pill({ children, className = '', active = false, onClick, ...props }) {
  const baseStyle = "px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-300 select-none";
  const style = active
    ? "bg-accent-coral text-white shadow-sm shadow-accent-coral/20"
    : "glass-pill text-ink hover:bg-white/60 dark:text-zinc-300 dark:hover:bg-zinc-800/80";

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseStyle} ${style} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }

  return (
    <span className={`${baseStyle} ${style} ${className}`} {...props}>
      {children}
    </span>
  );
}

export default Pill;
