import React, { useRef } from 'react';

export function Tabs({
  tabs,
  activeTab,
  onChange,
  ariaLabel = 'Navigation Tabs',
  className = ''
}) {
  const tabRefs = useRef([]);

  const handleKeyDown = (e, index) => {
    let targetIndex = -1;
    if (e.key === 'ArrowRight') {
      targetIndex = (index + 1) % tabs.length;
      // Skip disabled tabs
      while (tabs[targetIndex]?.disabled && targetIndex !== index) {
        targetIndex = (targetIndex + 1) % tabs.length;
      }
    } else if (e.key === 'ArrowLeft') {
      targetIndex = (index - 1 + tabs.length) % tabs.length;
      // Skip disabled tabs
      while (tabs[targetIndex]?.disabled && targetIndex !== index) {
        targetIndex = (targetIndex - 1 + tabs.length) % tabs.length;
      }
    }

    if (targetIndex !== -1 && targetIndex !== index && !tabs[targetIndex]?.disabled) {
      tabRefs.current[targetIndex]?.focus();
      onChange(tabs[targetIndex].id);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex border-b border-zinc-200 dark:border-zinc-800/80 gap-1 md:gap-4 overflow-x-auto no-scrollbar ${className}`}
    >
      {tabs.map((tab, idx) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            role="tab"
            aria-selected={isActive}
            aria-controls={`panel-${tab.id}`}
            tabIndex={isActive ? 0 : -1}
            disabled={tab.disabled}
            ref={(el) => (tabRefs.current[idx] = el)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            onClick={() => !tab.disabled && onChange(tab.id)}
            className={`px-3 py-2 text-xs md:text-sm font-semibold transition-all duration-300 border-b-2 outline-none focus:ring-2 focus:ring-accent-coral/20 select-none whitespace-nowrap flex items-center gap-1.5
              ${isActive
                ? 'border-accent-coral text-accent-coral'
                : 'border-transparent text-ink-muted hover:text-ink hover:border-zinc-300 dark:text-zinc-400 dark:hover:text-zinc-200'}
              ${tab.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
            `}
          >
            {tab.label}
            {tab.disabled && (
              <span className="text-[9px] scale-90 uppercase tracking-widest bg-zinc-200 dark:bg-zinc-800 text-ink-muted px-1.5 py-0.5 rounded font-normal">
                Soon
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default Tabs;
