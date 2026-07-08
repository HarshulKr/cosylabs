import React, { useCallback } from 'react';
import { Star } from 'lucide-react';
import { apiClient, getImageUrl } from '../../lib/apiClient';
import { publicAsset } from '../../lib/publicAsset';
import { useApi } from '../../hooks/useApi';
import GlassCard from '../ui/GlassCard';
import PagedCarousel from '../ui/PagedCarousel';
import { CardSkeleton } from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';

export function HighestRated({ onShowPlaceholder }) {
  // 40 cocktails -> 5 pages of 8 (4 columns x 2 rows on desktop)
  const fetchTopRated = useCallback(() => apiClient.get('/cocktails/top-rated?limit=40'), []);
  const { data: list, loading, error, execute } = useApi(fetchTopRated);

  if (loading) {
    return (
      <section className="py-12 w-full max-w-6xl mx-auto px-6 overflow-hidden" id="highest-rated">
        <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-ink dark:text-zinc-100 mb-8 text-center">
          Highest Rated Cocktails
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-12 w-full max-w-6xl mx-auto px-6" id="highest-rated">
        <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-ink dark:text-zinc-100 mb-8 text-center">
          Highest Rated Cocktails
        </h2>
        <ErrorState message={error} onRetry={execute} />
      </section>
    );
  }

  if (!list || list.length === 0) return null;

  return (
    <section className="py-12 w-full max-w-6xl mx-auto px-6" id="highest-rated">
      <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-ink dark:text-zinc-100 mb-8 text-center">
        Highest Rated Cocktails
      </h2>

      <PagedCarousel>
        {list.map((cocktail) => {
          const id = cocktail.Cocktail_ID || cocktail.id;
          const title = cocktail.Cocktail_Title || cocktail.name;
          const rating = parseFloat(cocktail.Ratings || cocktail.rating || 0).toFixed(1);
          const imageUrl = getImageUrl(cocktail.Image_ID);
          const category = cocktail.Categories || 'Cocktail';

          return (
            <GlassCard
              key={id}
              role="button"
              tabIndex={0}
              aria-label={`View ${title} recipe`}
              onClick={() => onShowPlaceholder(cocktail)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onShowPlaceholder(cocktail);
                }
              }}
              className="flex flex-col p-4 border border-white/50 dark:border-zinc-800/80 cursor-pointer group/card hover:border-accent-coral/40 hover:shadow-xl hover:scale-[1.015] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-accent-coral/40"
            >
              {/* Card Image Block */}
              <div className="w-full h-40 sm:h-44 rounded-xl overflow-hidden relative shadow-inner">
                <img
                  src={imageUrl}
                  alt={title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover/card:scale-105 transition-all duration-500"
                  onError={(e) => {
                    e.target.src = publicAsset('/logo.png');
                  }}
                />

                {/* Rating Badge Overlay */}
                <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-yellow-400 text-[10px] font-bold flex items-center gap-1">
                  <Star size={9} fill="currentColor" />
                  <span>{rating}</span>
                </div>
              </div>

              {/* Title & Category Info */}
              <div className="flex flex-col gap-1.5 mt-3 select-none text-center">
                <h3 className="text-sm md:text-base font-bold text-ink dark:text-zinc-200 line-clamp-2 leading-tight">
                  {title}
                </h3>
                <span className="text-[10px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-extrabold">
                  {category}
                </span>
              </div>
            </GlassCard>
          );
        })}
      </PagedCarousel>
    </section>
  );
}

export default HighestRated;
