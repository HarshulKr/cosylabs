import React, { useCallback } from 'react';
import { Star, ArrowRight } from 'lucide-react';
import { apiClient, getImageUrl } from '../../lib/apiClient';
import { publicAsset } from '../../lib/publicAsset';
import { useApi } from '../../hooks/useApi';
import Carousel from '../ui/Carousel';
import GlassCard from '../ui/GlassCard';
import { CardSkeleton } from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';

export function HighestRated({ onShowPlaceholder }) {
  const fetchTopRated = useCallback(() => apiClient.get('/cocktails/top-rated?limit=10'), []);
  const { data: list, loading, error, execute } = useApi(fetchTopRated);

  if (loading) {
    return (
      <section className="py-12 w-full max-w-6xl mx-auto px-6 overflow-hidden" id="highest-rated">
        <h2 className="text-2xl md:text-3xl font-extrabold text-ink dark:text-zinc-100 mb-6">
          Highest Rated Cocktails
        </h2>
        <div className="flex gap-4 overflow-hidden">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="w-[75vw] sm:w-[260px] md:w-[220px] shrink-0">
              <CardSkeleton />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-12 w-full max-w-6xl mx-auto px-6" id="highest-rated">
        <h2 className="text-2xl md:text-3xl font-extrabold text-ink dark:text-zinc-100 mb-6">
          Highest Rated Cocktails
        </h2>
        <ErrorState message={error} onRetry={execute} />
      </section>
    );
  }

  if (!list || list.length === 0) return null;

  return (
    <section className="py-12 w-full max-w-6xl mx-auto px-6" id="highest-rated">
      <h2 className="text-2xl md:text-3xl font-extrabold text-ink dark:text-zinc-100 mb-6">
        Highest Rated Cocktails
      </h2>

      <Carousel autoRotateInterval={5000}>
        {list.map((cocktail) => {
          const id = cocktail.Cocktail_ID || cocktail.id;
          const title = cocktail.Cocktail_Title || cocktail.name;
          const rating = parseFloat(cocktail.Ratings || cocktail.rating || 0).toFixed(1);
          const imageId = cocktail.Image_ID;
          const imageUrl = getImageUrl(imageId);
          const category = cocktail.Categories || 'Cocktail';

          return (
            <GlassCard
              key={id}
              className="w-[75vw] sm:w-[260px] md:w-[220px] lg:w-[210px] h-[310px] flex flex-col justify-between p-4 border border-white/50 dark:border-zinc-800/80 hover:border-accent-coral/30 hover:scale-[1.01] transition-all duration-300"
            >
              {/* Card Image Block */}
              <div className="w-full h-36 rounded-xl overflow-hidden relative shadow-inner">
                <img
                  src={imageUrl}
                  alt={title}
                  loading="lazy"
                  className="w-full h-full object-cover"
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
              <div className="flex flex-col gap-1.5 mt-3 select-none flex-grow">
                <h3 className="text-xs md:text-sm font-bold text-ink dark:text-zinc-200 line-clamp-2 leading-tight">
                  {title}
                </h3>
                <span className="text-[9px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-extrabold">
                  {category}
                </span>
              </div>

              {/* View Recipe Button Link */}
              <button
                type="button"
                onClick={() => onShowPlaceholder(title)}
                className="w-full py-2 mt-2 rounded-xl bg-white/50 hover:bg-accent-coral hover:text-white dark:bg-zinc-800/50 dark:hover:bg-accent-coral text-[10px] font-bold uppercase tracking-wider text-ink dark:text-zinc-300 transition-all duration-300 flex items-center justify-center gap-1.5 border border-zinc-200/10"
              >
                <span>View Recipe</span>
                <ArrowRight size={11} />
              </button>
            </GlassCard>
          );
        })}
      </Carousel>
    </section>
  );
}

export default HighestRated;
