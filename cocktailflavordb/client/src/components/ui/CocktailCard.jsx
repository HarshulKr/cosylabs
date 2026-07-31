import React from 'react';
import { Star } from 'lucide-react';
import { getImageUrl } from '../../lib/apiClient';
import { publicAsset } from '../../lib/publicAsset';
import GlassCard from './GlassCard';

export const getCocktailId = (cocktail) => cocktail?.Cocktail_ID || cocktail?.id;

export const getCocktailTitle = (cocktail) => (
  cocktail?.Cocktail_Title || cocktail?.title || cocktail?.name || 'Unknown Cocktail'
);

export const isBadCocktailImage = (url) => {
  if (!url || typeof url !== 'string') return true;
  const lower = url.toLowerCase();
  return lower.includes('socialandcocktail') || lower.includes('social_and_cocktail') || lower.includes('social-and-cocktail') || lower.includes('placeholder');
};

export const getCocktailImage = (cocktail) => {
  if (!cocktail) return publicAsset('/cocktails_background.webp');
  const image = cocktail.Image_URL || cocktail.image_url || cocktail.image;
  if (image && !isBadCocktailImage(image)) return image;
  const imageId = cocktail.Image_ID || cocktail.image_id || cocktail.imageId;
  if (imageId) {
    const url = getImageUrl(imageId);
    if (!isBadCocktailImage(url)) return url;
  }
  const id = getCocktailId(cocktail);
  if (id && id >= 100000 && id < 110000) {
    const url = getImageUrl(`allrecipes_${id - 100000}`);
    if (!isBadCocktailImage(url)) return url;
  }
  return publicAsset('/cocktails_background.webp');
};

/**
 * The single cocktail card used everywhere in the app (home carousel and
 * search results, cocktails catalog and carousel). The whole card is
 * clickable — there is no separate "view recipe" button.
 */
export function CocktailCard({ cocktail, onView, isDullWhenUnrated = false }) {
  const title = getCocktailTitle(cocktail);
  const rawRating = parseFloat(cocktail?.Ratings || cocktail?.rating || 0);
  const showRating = rawRating > 0;
  const rating = rawRating.toFixed(1);
  const votes = Number(cocktail?.Votes || cocktail?.votes || 0);
  const category = cocktail?.Categories || cocktail?.Category || cocktail?.category || 'Cocktail';
  const image = getCocktailImage(cocktail);

  const isDull = isDullWhenUnrated && !showRating;
  const activate = () => onView && onView(cocktail);

  return (
    <GlassCard
      role="button"
      tabIndex={0}
      aria-label={`View ${title} recipe`}
      onClick={activate}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      }}
      className={`flex flex-col p-4 h-full border cursor-pointer group/card hover:border-accent-coral/40 hover:shadow-xl hover:scale-[1.015] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-accent-coral/40 ${
        isDull ? 'opacity-70 saturate-65 hover:opacity-100 hover:saturate-100 border-zinc-300/40 dark:border-zinc-800/40' : 'border-white/50 dark:border-zinc-800/80'
      }`}
    >
      {/* Image with rating badge */}
      <div className="w-full h-40 sm:h-44 rounded-xl overflow-hidden relative shadow-inner select-none">
        <img
          src={image}
          alt={title}
          loading="lazy"
          className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-500"
          onError={(e) => {
            e.target.src = publicAsset('/cocktails_background.webp');
          }}
        />
        {showRating ? (
          <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-yellow-400 text-[10px] font-bold flex items-center gap-1 shadow-md">
            <Star size={9} fill="currentColor" />
            <span>{rating}</span>
          </div>
        ) : isDullWhenUnrated ? (
          <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-sm text-zinc-300 text-[9px] font-medium tracking-wider uppercase">
            Unrated
          </div>
        ) : null}
      </div>

      {/* Title block */}
      <div className="flex flex-col gap-1 mt-3 flex-grow select-none text-center">
        <span className="text-[9px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-extrabold line-clamp-1">
          {category}
        </span>
        <h3 className="text-sm md:text-base font-bold text-ink dark:text-zinc-200 line-clamp-2 leading-tight group-hover/card:text-accent-coral transition-colors">
          {title}
        </h3>
        {votes > 0 && (
          <p className="text-[9px] font-semibold text-ink-muted dark:text-zinc-500">
            {votes.toLocaleString()} votes
          </p>
        )}
      </div>
    </GlassCard>
  );
}

export default CocktailCard;
