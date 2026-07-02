import React, { useRef, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function Carousel({ children, autoRotateInterval = 5000 }) {
  const containerRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);

  const scroll = (direction) => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    // Detect card dimensions dynamically
    const firstCard = container.firstElementChild;
    const gap = 16; // gap-4 is 16px
    const scrollAmount = firstCard ? firstCard.clientWidth + gap : container.clientWidth * 0.8;

    if (direction === 'left') {
      // Loop back to end if we are at the start
      if (container.scrollLeft <= 10) {
        container.scrollTo({ left: container.scrollWidth, behavior: 'smooth' });
      } else {
        container.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
      }
    } else {
      // Loop back to start if we are at the end
      const maxScroll = container.scrollWidth - container.clientWidth;
      if (container.scrollLeft >= maxScroll - 10) {
        container.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      }
    }
  };

  // Implement auto-rotate
  useEffect(() => {
    if (autoRotateInterval <= 0 || isHovered) return;

    const timer = setInterval(() => {
      scroll('right');
    }, autoRotateInterval);

    return () => clearInterval(timer);
  }, [autoRotateInterval, isHovered]);

  return (
    <div
      className="relative w-full group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Previous Button */}
      <button
        type="button"
        onClick={() => scroll('left')}
        className="absolute left-[-16px] md:left-[-24px] top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full flex items-center justify-center glass-pill hover:bg-white/80 dark:hover:bg-zinc-800/90 hover:scale-105 active:scale-95 transition-all duration-300 opacity-0 group-hover:opacity-100 focus:opacity-100 shadow-md"
        aria-label="Previous cocktail"
      >
        <ChevronLeft size={20} className="text-ink dark:text-zinc-200" />
      </button>

      {/* Scrolling Viewport */}
      <div
        ref={containerRef}
        className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth snap-x snap-mandatory py-2"
        style={{ scrollbarWidth: 'none' }}
      >
        {React.Children.map(children, (child) => (
          <div className="snap-start shrink-0 select-none">
            {child}
          </div>
        ))}
      </div>

      {/* Next Button */}
      <button
        type="button"
        onClick={() => scroll('right')}
        className="absolute right-[-16px] md:right-[-24px] top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full flex items-center justify-center glass-pill hover:bg-white/80 dark:hover:bg-zinc-800/90 hover:scale-105 active:scale-95 transition-all duration-300 opacity-0 group-hover:opacity-100 focus:opacity-100 shadow-md"
        aria-label="Next cocktail"
      >
        <ChevronRight size={20} className="text-ink dark:text-zinc-200" />
      </button>
    </div>
  );
}

export default Carousel;
