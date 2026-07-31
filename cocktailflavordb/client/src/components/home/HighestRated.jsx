import React, { useCallback } from 'react';
import { apiClient } from '../../lib/apiClient';
import { useApi } from '../../hooks/useApi';
import CocktailCard, { getCocktailId } from '../ui/CocktailCard';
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
        {list.map((cocktail) => (
          <CocktailCard
            key={getCocktailId(cocktail)}
            cocktail={cocktail}
            onView={() => onShowPlaceholder(cocktail)}
          />
        ))}
      </PagedCarousel>
    </section>
  );
}

export default HighestRated;
