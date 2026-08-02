import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import { publicAsset } from '../lib/publicAsset';
import GlassCard from '../components/ui/GlassCard';
import CocktailCard, { getCocktailId } from '../components/ui/CocktailCard';
import IngredientCard from '../components/ui/IngredientCard';
import Button from '../components/ui/Button';
import { CardSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';

const PAGE_SIZE = 10;

const parseList = (value) => (value || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

const parseRange = (value, fallback) => {
  const [min, max] = (value || '').split('-');
  if (min === undefined || max === undefined || min === '' || max === '') return fallback;
  return { min: Number(min), max: Number(max) };
};

const unwrapList = (data) => {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    const list = data.payload || data.results || data.data || [];
    return Array.isArray(list) ? list : [];
  }
  return [];
};

// Human-readable description of the current search, shown under the heading.
const describeSearch = (params) => {
  const type = params.get('type') || 'title';
  if (type === 'title') return `Cocktails matching “${params.get('q') || ''}”`;
  if (type === 'flavor') return `Flavor compounds matching “${params.get('q') || ''}”`;
  if (type === 'ingredient_search') return `Ingredients matching “${params.get('q') || ''}”`;
  if (type === 'ingredient') {
    const used = parseList(params.get('used'));
    const notUsed = parseList(params.get('notUsed'));
    const parts = [];
    if (used.length) parts.push(`with ${used.join(', ')}`);
    if (notUsed.length) parts.push(`without ${notUsed.join(', ')}`);
    return `Cocktails ${parts.join(' and ') || 'by ingredient'}`;
  }
  if (type === 'nutrition-field') {
    return `Cocktails by ${params.get('field')} between ${params.get('min')} and ${params.get('max')}`;
  }
  return 'Cocktails matching your nutritional filters';
};

export function SearchResults({ onViewCocktail, onViewFlavor, onViewIngredient, onBack }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const abortRef = useRef(null);

  const type = searchParams.get('type') || 'title';
  const page = Math.max(1, parseInt(searchParams.get('page'), 10) || 1);
  const isFlavorSearch = type === 'flavor';
  const isIngredientSearch = type === 'ingredient_search';

  const runSearch = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    setResults([]);

    try {
      const opts = { signal: controller.signal };
      let data = [];

      if (type === 'title') {
        data = await apiClient.get(
          `/cocktails/search/title?q=${encodeURIComponent(searchParams.get('q') || '')}`,
          opts
        );
      } else if (type === 'flavor') {
        data = await apiClient.get(
          `/flavors/search?q=${encodeURIComponent(searchParams.get('q') || '')}&page=${page}`,
          opts
        );
      } else if (type === 'ingredient_search') {
        data = await apiClient.get(
          `/ingredients/search?q=${encodeURIComponent(searchParams.get('q') || '')}&page=${page}`,
          opts
        );
      } else if (type === 'ingredient') {
        data = await apiClient.post('/cocktails/search/ingredients', {
          used: parseList(searchParams.get('used')),
          notUsed: parseList(searchParams.get('notUsed')),
          page
        }, opts);
      } else if (type === 'nutrition-field') {
        data = await apiClient.get('/cocktails/search/nutrition', {
          params: {
            field: searchParams.get('field'),
            min: searchParams.get('min'),
            max: searchParams.get('max')
          },
          signal: controller.signal
        });
      } else {
        data = await apiClient.post('/cocktails/search/nutrition-all', {
          energy: parseRange(searchParams.get('calories'), { min: 0, max: 1000 }),
          carbohydrates: parseRange(searchParams.get('carbohydrates'), { min: 0, max: 200 }),
          protein: parseRange(searchParams.get('protein'), { min: 0, max: 50 }),
          fat: parseRange(searchParams.get('fat'), { min: 0, max: 50 }),
          page
        }, opts);
      }

      if (controller.signal.aborted) return;

      const list = unwrapList(data);
      setResults(list);
      setHasMore(list.length >= PAGE_SIZE);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'An error occurred while executing the search.');
      setResults([]);
      setHasMore(false);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
    // Re-runs whenever the URL changes, so back-navigation restores results.
  }, [searchParams, type, page]);

  useEffect(() => {
    runSearch();
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [runSearch]);

  const goToPage = (nextPage) => {
    if (nextPage < 1) return;
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="w-full pt-24 pb-16 animate-fade-in flex flex-col min-h-screen">
      <section className="max-w-6xl w-full mx-auto px-6 flex flex-col gap-8">

        {/* Header */}
        <div className="flex flex-col gap-3 select-none">
          <button
            type="button"
            onClick={onBack}
            className="self-start inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-colors"
          >
            <ArrowLeft size={12} />
            Back to search
          </button>

          <div className="text-center">
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-ink dark:text-zinc-100 flex items-center justify-center gap-2.5">
              <Search className="text-accent-coral" size={26} />
              Search Results
            </h1>
            <p className="text-sm text-ink-muted dark:text-zinc-400 font-medium mt-2">
              {describeSearch(searchParams)}
            </p>
            {!loading && !error && results.length > 0 && (
              <p className="text-xs text-ink-muted dark:text-zinc-500 font-semibold mt-1">
                Showing {results.length} result{results.length === 1 ? '' : 's'}
                {page > 1 ? ` · page ${page}` : ''}
              </p>
            )}
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : error ? (
          error.includes('coming soon') ? (
            <EmptyState
              message="Flavor compound search is coming soon"
              subMessage="This feature is not supported by the upstream database API yet. We will make it available as soon as it ships."
            />
          ) : (
            <ErrorState message={error} onRetry={runSearch} />
          )
        ) : results.length === 0 ? (
          <EmptyState
            message="No matching results found"
            subMessage="Try a different search term or widen your filters."
          />
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {results.map((item) => {
                if (isFlavorSearch) {
                  const id = item.pubchem_id;
                  const name = item.common_name || 'Unknown Compound';
                  const weight = item.molecular_weight || 'N/A';
                  const activate = () => onViewFlavor && onViewFlavor(id);

                  return (
                    <GlassCard
                      key={id}
                      role="button"
                      tabIndex={0}
                      aria-label={`View ${name} profile`}
                      onClick={activate}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          activate();
                        }
                      }}
                      className="flex flex-col p-4 h-full border border-white/50 dark:border-zinc-800/80 cursor-pointer group/card hover:border-accent-coral/40 hover:shadow-xl hover:scale-[1.015] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-accent-coral/40"
                    >
                      <div className="w-full h-40 sm:h-44 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 flex items-center justify-center p-3 shadow-inner select-none">
                        <img
                          src={`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${id}/PNG`}
                          alt={name}
                          loading="lazy"
                          className="max-h-full max-w-full object-contain dark:invert"
                          onError={(e) => {
                            e.target.src = publicAsset('/flavor_placeholder.jpg');
                          }}
                        />
                      </div>

                      <div className="flex flex-col gap-1 mt-3 flex-grow select-none text-center">
                        <span className="text-[9px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-extrabold">
                          Wt: {weight}
                        </span>
                        <h3 className="text-sm md:text-base font-bold text-ink dark:text-zinc-200 line-clamp-2 leading-tight group-hover/card:text-accent-coral transition-colors">
                          {name}
                        </h3>
                      </div>
                    </GlassCard>
                  );
                }

                if (isIngredientSearch) {
                  const ingId = item.Ingredient_ID || item.id || item.Ingredient;
                  return (
                    <IngredientCard
                      key={ingId || item.Ingredient}
                      ingredient={item}
                      onView={() => onViewIngredient && onViewIngredient(ingId)}
                    />
                  );
                }

                return (
                  <CocktailCard
                    key={getCocktailId(item)}
                    cocktail={item}
                    onView={() => onViewCocktail(item)}
                  />
                );
              })}
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-center gap-4 select-none pt-2">
              <Button
                variant="glass"
                disabled={page === 1}
                onClick={() => goToPage(page - 1)}
                className="py-1.5 px-4 text-xs font-bold uppercase tracking-wider"
              >
                <ChevronLeft size={14} />
                Previous
              </Button>
              <span className="text-xs font-bold text-ink dark:text-zinc-300">
                Page {page}
              </span>
              <Button
                variant="glass"
                disabled={!hasMore}
                onClick={() => goToPage(page + 1)}
                className="py-1.5 px-4 text-xs font-bold uppercase tracking-wider"
              >
                Next
                <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default SearchResults;
