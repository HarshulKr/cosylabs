import React from 'react';
import { publicAsset } from '../../lib/publicAsset';
import GlassCard from './GlassCard';

export const getIngredientName = (ingredient) => (
  ingredient?.Ingredient || ingredient?.name || 'Ingredient'
);

/**
 * The single ingredient card used across the app (ingredients catalog and
 * search results). The whole card is clickable — there are no separate
 * "wikipedia" / "view details" buttons.
 */
export function IngredientCard({ ingredient, onView }) {
  const name = getIngredientName(ingredient);
  const nameCapitalized = name.charAt(0).toUpperCase() + name.slice(1);
  const image = ingredient?.Wikipedia_Img_Link || publicAsset('/ingredient_placeholder.jpg');
  const generic = ingredient?.Generic_Name || 'Ingredient';
  const frequency = Number(ingredient?.Frequency || 0);

  const activate = () => onView && onView(ingredient);

  return (
    <GlassCard
      role="button"
      tabIndex={0}
      aria-label={`View ${nameCapitalized} details`}
      onClick={activate}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      }}
      className="flex flex-col p-4 h-full border border-white/50 dark:border-zinc-800/80 cursor-pointer group/card hover:border-accent-coral/40 hover:shadow-xl hover:scale-[1.015] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-accent-coral/40"
    >
      <div className="w-full h-40 sm:h-44 rounded-xl overflow-hidden relative shadow-inner select-none">
        <img
          src={image}
          alt={nameCapitalized}
          loading="lazy"
          className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-500"
          onError={(e) => {
            e.target.src = publicAsset('/ingredient_placeholder.jpg');
          }}
        />
      </div>

      <div className="flex flex-col gap-1 mt-3 flex-grow select-none text-center">
        <span className="text-[9px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-extrabold line-clamp-1">
          {generic}
        </span>
        <h3 className="text-sm md:text-base font-bold text-ink dark:text-zinc-200 line-clamp-2 leading-tight group-hover/card:text-accent-coral transition-colors">
          {nameCapitalized}
        </h3>
        {frequency > 0 && (
          <p className="text-[9px] font-semibold text-ink-muted dark:text-zinc-500">
            Used in {frequency.toLocaleString()} recipes
          </p>
        )}
      </div>
    </GlassCard>
  );
}

export default IngredientCard;
