import React, { useCallback } from 'react';
import { Calendar, Clock, Star, ThumbsUp, Tag } from 'lucide-react';
import { apiClient, getImageUrl } from '../../lib/apiClient';
import { publicAsset } from '../../lib/publicAsset';
import { useApi } from '../../hooks/useApi';
import GlassCard from '../ui/GlassCard';
import Skeleton from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';

export function CocktailOfTheDay({ onViewCocktail }) {
  const fetchCocktail = useCallback(() => apiClient.get('/cocktails/of-the-day'), []);
  const { data: cocktail, loading, error, execute } = useApi(fetchCocktail);

  const getFormattedDate = () => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date().toLocaleDateString(undefined, options);
  };

  if (loading) {
    return (
      <section className="py-12 w-full max-w-6xl mx-auto px-6 animate-fade-in" id="cocktails">
        <div className="h-6 w-48 mb-2 bg-zinc-300 dark:bg-zinc-800 rounded animate-pulse" />
        <div className="h-4 w-64 mb-6 bg-zinc-200 dark:bg-zinc-800 rounded animate-pulse" />
        <div className="glass-card p-6 flex flex-col md:flex-row gap-8 items-center min-h-[350px]">
          <Skeleton className="w-full md:w-1/2 h-[260px] md:h-[350px] rounded-2xl shrink-0" />
          <div className="w-full md:w-1/2 flex flex-col gap-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-16 w-full" />
            <div className="grid grid-cols-2 gap-3 mt-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-12 w-full max-w-6xl mx-auto px-6" id="cocktails">
        <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-ink dark:text-zinc-100 mb-2 text-center">
          Cocktail of the Day
        </h2>
        <p className="text-xs text-ink-muted dark:text-zinc-400 mb-6 flex items-center justify-center gap-1.5">
          <Calendar size={14} /> {getFormattedDate()}
        </p>
        <ErrorState message={error} onRetry={execute} />
      </section>
    );
  }

  if (!cocktail) return null;

  const {
    Cocktail_Title = 'Featured Cocktail',
    Instructions = '',
    Categories = 'Cocktail',
    Total_Time = '',
    Prep_Time = '',
    Votes = '0',
    Ratings = '0.0',
    Image_ID = ''
  } = cocktail;

  const imageUrl = getImageUrl(Image_ID);
  const blurb = Instructions
    ? Instructions.length > 180
      ? `${Instructions.slice(0, 180)}...`
      : Instructions
    : 'No descriptive instructions available for this recipe.';

  const timeVal = Total_Time || Prep_Time || '5 mins';

  return (
    <section className="py-12 w-full max-w-6xl mx-auto px-6 animate-fade-in" id="cocktails">
      <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-ink dark:text-zinc-100 mb-2 text-center">
        Cocktail of the Day
      </h2>
      <p className="text-sm text-ink-muted dark:text-zinc-400 mb-8 flex items-center justify-center gap-1.5 font-medium">
        <Calendar size={14} className="text-accent-coral" /> {getFormattedDate()}
      </p>

      <GlassCard
        role="button"
        tabIndex={0}
        aria-label={`View ${Cocktail_Title} recipe`}
        onClick={() => onViewCocktail(cocktail)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onViewCocktail(cocktail);
          }
        }}
        className="flex flex-col md:flex-row gap-8 items-stretch overflow-hidden border border-white/50 dark:border-zinc-800/80 p-5 md:p-7 cursor-pointer group/card hover:border-accent-coral/40 hover:shadow-xl hover:scale-[1.005] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-accent-coral/40">
        {/* Left: Responsive Image */}
        <div className="w-full md:w-1/2 min-h-[250px] md:min-h-[350px] relative rounded-2xl overflow-hidden shadow-inner group">
          <img
            src={imageUrl}
            alt={Cocktail_Title}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover group-hover/card:scale-105 transition-all duration-700"
            onError={(e) => {
              e.target.src = publicAsset('/logo.png');
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        </div>

        {/* Right: Info details and stat pills */}
        <div className="w-full md:w-1/2 flex flex-col justify-between py-1 gap-6">
          <div className="flex flex-col gap-3">
            <h3 className="text-xl md:text-3xl font-extrabold text-ink dark:text-zinc-100 leading-tight">
              {Cocktail_Title}
            </h3>
            <div className="w-10 h-0.5 bg-accent-coral rounded" />
            <p className="text-xs md:text-sm text-ink-muted dark:text-zinc-400 mt-1 leading-relaxed font-medium italic">
              "{blurb}"
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4">
            {/* Category */}
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white/40 dark:bg-zinc-800/30 border border-white/50 dark:border-zinc-800/40 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-accent-coral/10 text-accent-coral flex items-center justify-center shrink-0">
                <Tag size={15} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[9px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-bold">Category</span>
                <span className="text-xs font-bold text-ink dark:text-zinc-200 truncate">{Categories}</span>
              </div>
            </div>

            {/* Total Time */}
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white/40 dark:bg-zinc-800/30 border border-white/50 dark:border-zinc-800/40 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                <Clock size={15} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[9px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-bold">Total Time</span>
                <span className="text-xs font-bold text-ink dark:text-zinc-200 truncate">{timeVal}</span>
              </div>
            </div>

            {/* Votes */}
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white/40 dark:bg-zinc-800/30 border border-white/50 dark:border-zinc-800/40 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                <ThumbsUp size={15} />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[9px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-bold">Votes</span>
                <span className="text-xs font-bold text-ink dark:text-zinc-200 truncate">{Votes}</span>
              </div>
            </div>

            {/* Rating */}
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-white/40 dark:bg-zinc-800/30 border border-white/50 dark:border-zinc-800/40 shadow-sm">
              <div className="w-8 h-8 rounded-full bg-yellow-500/10 text-yellow-500 flex items-center justify-center shrink-0">
                <Star size={15} fill="currentColor" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[9px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-bold">Rating</span>
                <span className="text-xs font-bold text-ink dark:text-zinc-200 truncate">{Ratings} / 5.0</span>
              </div>
            </div>
          </div>
        </div>
      </GlassCard>
    </section>
  );
}

export default CocktailOfTheDay;
