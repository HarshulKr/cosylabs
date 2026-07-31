import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Paged grid carousel: shows `pageSize` children at a time in a grid
 * (4 columns x 2 rows on desktop by default) with prev/next chevrons,
 * clickable page dots, and a "Page X" indicator. Auto-advances
 * unless hovered and not on the last page.
 */
export function PagedCarousel({
  children,
  pageSize = 8,
  autoRotateInterval = 6000,
  gridClassName = 'grid-cols-2 md:grid-cols-4'
}) {
  const items = React.Children.toArray(children);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const [page, setPage] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  // Keep the page in range when the item list shrinks or grows
  useEffect(() => {
    if (page >= totalPages) setPage(totalPages - 1);
  }, [totalPages, page]);

  const goTo = useCallback((direction) => {
    setPage((prev) => {
      if (direction === 'next') {
        return prev < totalPages - 1 ? prev + 1 : prev;
      } else {
        return prev > 0 ? prev - 1 : prev;
      }
    });
  }, [totalPages]);

  // Auto-advance pages, paused while the user hovers the carousel or when hitting the last page
  useEffect(() => {
    if (isHovered || totalPages <= 1 || autoRotateInterval <= 0) return;
    const timer = setInterval(() => {
      setPage((prev) => {
        if (prev < totalPages - 1) {
          return prev + 1;
        }
        return prev; // Stop auto-advancing on the last page
      });
    }, autoRotateInterval);
    return () => clearInterval(timer);
  }, [isHovered, totalPages, autoRotateInterval]);

  if (items.length === 0) return null;

  const pageItems = items.slice(page * pageSize, page * pageSize + pageSize);

  return (
    <div>
      <div
        className="relative group"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {totalPages > 1 && (
          <button
            type="button"
            disabled={page === 0}
            onClick={() => goTo('prev')}
            className={`absolute left-[-16px] md:left-[-24px] top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full flex items-center justify-center glass-pill shadow-md transition-all duration-300 ${
              page === 0
                ? 'opacity-40 cursor-not-allowed'
                : 'hover:bg-white/80 dark:hover:bg-zinc-800/90 hover:scale-105 active:scale-95 cursor-pointer'
            }`}
            aria-label="Previous page"
          >
            <ChevronLeft size={20} className="text-ink dark:text-zinc-200" />
          </button>
        )}

        <div key={page} className={`grid ${gridClassName} gap-4 animate-fade-in`}>
          {pageItems}
        </div>

        {totalPages > 1 && (
          <button
            type="button"
            disabled={page === totalPages - 1}
            onClick={() => goTo('next')}
            className={`absolute right-[-16px] md:right-[-24px] top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full flex items-center justify-center glass-pill shadow-md transition-all duration-300 ${
              page === totalPages - 1
                ? 'opacity-40 cursor-not-allowed'
                : 'hover:bg-white/80 dark:hover:bg-zinc-800/90 hover:scale-105 active:scale-95 cursor-pointer'
            }`}
            aria-label="Next page"
          >
            <ChevronRight size={20} className="text-ink dark:text-zinc-200" />
          </button>
        )}
      </div>

      {/* Page indicator */}
      {totalPages > 1 && (
        <div className="flex flex-col items-center gap-2 mt-6 select-none">
          <div className="flex items-center gap-2">
            {[...Array(totalPages)].map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setPage(i)}
                aria-label={`Go to page ${i + 1}`}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === page
                    ? 'w-6 bg-accent-coral'
                    : 'w-2 bg-zinc-300 dark:bg-zinc-700 hover:bg-zinc-400 dark:hover:bg-zinc-600'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-bold text-ink-muted dark:text-zinc-400">
            Page {page + 1}
          </span>
        </div>
      )}
    </div>
  );
}

export default PagedCarousel;
