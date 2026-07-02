import React from 'react';

export function Button({
  children,
  className = '',
  variant = 'glass', // 'glass' | 'primary' | 'secondary'
  onClick,
  type = 'button',
  disabled = false,
  ...props
}) {
  const baseStyle = "px-6 py-2.5 rounded-full text-sm font-semibold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-accent-coral/50 disabled:opacity-50 disabled:cursor-not-allowed select-none flex items-center justify-center gap-2";

  let variantStyle = "";
  if (variant === 'glass') {
    variantStyle = "glass-pill text-ink hover:bg-white/60 dark:text-zinc-300 dark:hover:bg-zinc-800/80 shadow-md";
  } else if (variant === 'primary') {
    variantStyle = "bg-accent-coral text-white hover:bg-opacity-90 shadow-md shadow-accent-coral/20";
  } else if (variant === 'secondary') {
    variantStyle = "bg-ink text-cream hover:bg-opacity-95 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700 shadow-md";
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyle} ${variantStyle} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export default Button;
