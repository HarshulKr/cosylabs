import React, { useCallback, useEffect, useState, useRef } from 'react';
import { Search, Globe, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import { publicAsset } from '../lib/publicAsset';
import { useSessionState } from '../hooks/useSessionState';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/Skeleton';

const CATEGORIES = [
  'All Ingredients',
  'Spirit',
  'Liqueur',
  'Wine/Aperitif',
  'Mixer/Juice',
  'Herb/Spice',
  'Fruit/Vegetable',
  'Sweetener',
  'Bitter'
];

const TOP_INGREDIENTS = ['lime juice', 'vodka', 'lemon juice', 'orange juice', 'gin'];

const getWikiUrl = (link) => {
  if (!link) return '';
  if (link.startsWith('http')) return link;
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(link)}`;
};

export function Ingredients({ onViewIngredient }) {
  // Carousel states
  const [carouselData, setCarouselData] = useSessionState('ingredients_carouselList', []);
  const [carouselLoading, setCarouselLoading] = useState(false);
  const [carouselError, setCarouselError] = useState(null);
  const [carouselPage, setCarouselPage] = useSessionState('ingredients_carouselPage', 1);
  const [carouselHasMore, setCarouselHasMore] = useSessionState('ingredients_carouselHasMore', false);

  // Search/Catalog states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useSessionState('ingredients_selectedCategory', 'All Ingredients');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [searchPage, setSearchPage] = useState(1);
  const [searchTotalPages, setSearchTotalPages] = useState(1);
  const [searchTotalResults, setSearchTotalResults] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);

  // Modal states for containing cocktails list
  const [activeIngredient, setActiveIngredient] = useState(null);
  const [modalCocktails, setModalCocktails] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);

  // Autocomplete Suggestions states
  const [suggestions, setSuggestions] = useState(TOP_INGREDIENTS);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestTimeoutRef = useRef(null);

  const searchContainerRef = useRef(null);
  const searchAbortRef = useRef(null);
  const modalAbortRef = useRef(null);

  // Close suggestions on click outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const categories = CATEGORIES;

  // Fetch carousel base ingredients
  const fetchCarouselData = useCallback(async (pageToLoad) => {
    setCarouselLoading(true);
    setCarouselError(null);

    try {
      const data = await apiClient.get('/meta/base-ingredients', {
        params: {
          page: pageToLoad,
          pageSize: 20
        }
      });

      const list = Array.isArray(data) ? data : data?.results || [];
      setCarouselHasMore(Array.isArray(data) ? list.length >= 20 : (data?.page || pageToLoad) < (data?.total_pages || 1));

      if (pageToLoad === 1) {
        setCarouselData(list);
      } else {
        setCarouselData((prev) => {
          const ids = new Set(prev.map(item => item.Ingredient_ID));
          return [...prev, ...list.filter(item => !ids.has(item.Ingredient_ID))];
        });
      }
    } catch (err) {
      setCarouselError(err.message || 'Failed to load popular base ingredients catalog.');
    } finally {
      setCarouselLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!carouselData || carouselData.length === 0) {
      fetchCarouselData(1);
    }
  }, [fetchCarouselData]);

  // Autocomplete suggestions debouncer
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSuggestions(TOP_INGREDIENTS);
      return;
    }

    if (suggestTimeoutRef.current) clearTimeout(suggestTimeoutRef.current);

    suggestTimeoutRef.current = setTimeout(() => {
      apiClient.get(`/ingredients/search?q=${encodeURIComponent(trimmed)}&pageSize=5`)
        .then(data => {
          const list = data.list || data.results || data.payload || [];
          const names = list.map(item => item.Ingredient || item.name);
          setSuggestions(names.slice(0, 5));
        })
        .catch(() => setSuggestions([]));
    }, 250);

    return () => {
      if (suggestTimeoutRef.current) clearTimeout(suggestTimeoutRef.current);
    };
  }, [searchQuery]);

  const handleLoadMoreCarousel = () => {
    const next = carouselPage + 1;
    setCarouselPage(next);
    fetchCarouselData(next);
  };

  // Ingredient search executor
  const executeSearch = async (targetPage = 1, categoryOverride = selectedCategory, queryOverride = searchQuery) => {
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setSearchLoading(true);
    setSearchError(null);
    setHasSearched(true);
    setSearchPage(targetPage);

    try {
      const data = await apiClient.get('/ingredients/search', {
        params: {
          q: queryOverride,
          category: categoryOverride,
          page: targetPage,
          pageSize: 10,
          has_image: true
        },
        signal: controller.signal
      });

      if (controller.signal.aborted) return;

      let list = [];
      if (Array.isArray(data)) {
        list = data;
        setSearchTotalResults(data.length);
        setSearchTotalPages(1);
      } else if (data && typeof data === 'object') {
        list = data.results || [];
        setSearchTotalResults(data.total_results || 0);
        setSearchTotalPages(data.total_pages || Math.max(1, Math.ceil((data.total_results || 0) / 10)));
      }
      
      if (!Array.isArray(list)) {
        list = [];
      }
      
      setSearchResults(list);
    } catch (err) {
      if (err.name === 'AbortError') return;
      setSearchError(err.message || 'An error occurred during ingredient search.');
      setSearchResults([]);
    } finally {
      if (!controller.signal.aborted) {
        setSearchLoading(false);
      }
    }
  };

  // Trigger search on query or category change
  const handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    executeSearch(1);
    setShowSuggestions(false);
  };

  // Fetch cocktails containing ingredient for modal
  const viewCocktailsForIngredient = async (ingredient) => {
    if (modalAbortRef.current) {
      modalAbortRef.current.abort();
    }
    const controller = new AbortController();
    modalAbortRef.current = controller;

    setActiveIngredient(ingredient);
    setModalLoading(true);
    setModalCocktails([]);
    try {
      const data = await apiClient.post('/cocktails/search/ingredients', {
        used: [ingredient.Ingredient],
        notUsed: [],
        page: 1
      }, { signal: controller.signal });

      if (controller.signal.aborted) return;

      let list = [];
      if (Array.isArray(data)) {
        list = data;
      } else if (data && typeof data === 'object') {
        list = data.payload || data.results || data.data || [];
      }
      setModalCocktails(list.slice(0, 10));
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.warn('Failed to load cocktails for ingredient:', err.message);
    } finally {
      if (!controller.signal.aborted) {
        setModalLoading(false);
      }
    }
  };

  return (
    <div className="w-full pt-16 animate-fade-in flex flex-col min-h-screen">
      
      {/* 1. Header Banner & Search Form */}
      <section className="relative w-full min-h-[440px] h-[58vh] flex items-center overflow-hidden border-b border-zinc-200/20 dark:border-zinc-800/35">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105"
          style={{ backgroundImage: `url('${publicAsset('/cocktails_background.webp')}'), url('${publicAsset('/cocktails_background.png')}')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/30" />

        <div className="relative max-w-6xl w-full mx-auto px-6 md:px-10 text-white flex flex-col gap-6 items-center text-center">
          <div className="max-w-2xl space-y-2 select-none">
            <span className="text-[10px] md:text-xs font-bold tracking-widest text-accent-coral uppercase">
              Core Ingredients catalog
            </span>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight drop-shadow-md">
              Explore Ingredients
            </h1>
            <p className="text-xs md:text-sm text-zinc-200 font-medium leading-relaxed">
              Explore ingredients mapped by generic name, flavor compatibility index, and frequency metrics.
            </p>
          </div>

          {/* Inline search bar form */}
          <form onSubmit={handleSearchSubmit} className="w-full max-w-2xl flex flex-col sm:flex-row gap-3 mt-2 relative" ref={searchContainerRef}>
            <div className="flex-grow relative">
              <input
                type="text"
                placeholder="Search ingredient by name (e.g. Vodka, Mint, Lemon Juice)..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setHasSearched(false);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setShowSuggestions(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    executeSearch(1);
                    setShowSuggestions(false);
                  }
                }}
                className="w-full pl-12 pr-5 py-3.5 rounded-2xl bg-white/10 dark:bg-black/45 border border-white/20 dark:border-zinc-700/50 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-accent-coral/40 text-sm font-semibold text-white placeholder-zinc-400"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />

              {/* Suggestions list dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-[56px] left-0 right-0 z-35 bg-white/95 dark:bg-zinc-900/95 border border-zinc-150 dark:border-zinc-800 rounded-2xl shadow-xl backdrop-blur-md overflow-hidden animate-fade-in text-left">
                  {suggestions.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchQuery(item);
                        setShowSuggestions(false);
                        executeSearch(1, selectedCategory, item);
                      }}
                      className="w-full text-left px-5 py-3 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-ink-muted hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200 transition-all select-none"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Button variant="primary" type="submit" className="py-3.5 px-8 text-xs sm:text-sm uppercase tracking-widest font-bold shrink-0">
              Search
            </Button>
          </form>

          {/* Category Quick Filters */}
          <div className="flex flex-wrap items-center justify-center gap-2 select-none">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  executeSearch(1, cat);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-all duration-300 active:scale-95
                  ${selectedCategory === cat
                    ? 'bg-accent-coral border-accent-coral text-white shadow-md'
                    : 'bg-white/10 border-white/20 hover:bg-white/20 text-zinc-200 hover:text-white'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Main content container */}
      <div className="max-w-6xl w-full mx-auto px-6 py-12 flex flex-col gap-16 flex-grow">
        
        {/* Search results list */}
        {hasSearched && (
          <section className="space-y-6 animate-fade-in select-none">
            <div className="flex justify-between items-end border-b border-zinc-200/50 dark:border-zinc-800/80 pb-3">
              <h2 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-100">
                Search Results
              </h2>
              <span className="text-xs font-semibold text-ink-muted dark:text-zinc-400">
                Found {searchTotalResults} matching ingredients
              </span>
            </div>

            {searchLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                {[...Array(5)].map((_, index) => (
                  <CardSkeleton key={index} />
                ))}
              </div>
            ) : searchError ? (
              <ErrorState message={searchError} onRetry={() => executeSearch(searchPage)} />
            ) : searchResults.length === 0 ? (
              <EmptyState message="No matching ingredients found" subMessage="Try another ingredient name or filters." />
            ) : (
              <div className="space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
                  {searchResults.map((ing) => {
                    const wikiUrl = getWikiUrl(ing.Wikipedia_Link);
                    const ingredientName = ing.Ingredient || 'Ingredient';
                    const nameCapitalized = ingredientName.charAt(0).toUpperCase() + ingredientName.slice(1);
                    const image = ing.Wikipedia_Img_Link || publicAsset('/ingredient_placeholder.jpg');
                    
                    return (
                      <GlassCard
                        key={ing.Ingredient_ID}
                        className="flex flex-col justify-between p-4 border border-white/50 dark:border-zinc-800/80 hover:border-accent-coral/30 hover:scale-[1.01] transition-all duration-300 min-h-[300px]"
                      >
                        <div className="space-y-3.5">
                          {/* Image */}
                          <div className="w-full h-32 rounded-lg overflow-hidden relative shadow-inner select-none">
                            <img
                              src={image}
                              alt={ingredientName}
                              loading="lazy"
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = publicAsset('/ingredient_placeholder.jpg');
                              }}
                            />
                          </div>

                          <div className="flex flex-col text-left gap-0.5">
                            <h4 className="text-xs font-bold text-ink dark:text-zinc-200 line-clamp-2 leading-tight">
                              {nameCapitalized}
                            </h4>
                            <span className="text-[8px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-extrabold">
                              {ing.Generic_Name || 'Generic Ingredient'}
                            </span>
                            <span className="text-[9px] text-accent-coral font-bold mt-1">
                              Used in {ing.Frequency || 0} cocktails
                            </span>
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex flex-col gap-1.5 mt-4">
                          {wikiUrl && (
                            <a
                              href={wikiUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-850/50 dark:hover:bg-zinc-800 text-[9px] font-bold uppercase tracking-wider text-ink dark:text-zinc-300 transition-all duration-200 flex items-center justify-center gap-1 border border-zinc-200/10"
                            >
                              <Globe size={10} />
                              <span>Wikipedia</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onViewIngredient && onViewIngredient(ing.Ingredient_ID)}
                            className="w-full py-1.5 rounded-lg bg-accent-coral/10 hover:bg-accent-coral text-accent-coral hover:text-white text-[9px] font-bold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1"
                          >
                            <FileText size={10} />
                            <span>View Details</span>
                          </button>
                        </div>
                      </GlassCard>
                    );
                  })}
                </div>

                {/* Pagination - updated format */}
                <div className="flex items-center justify-center gap-4 select-none pt-4">
                  <Button
                    variant="glass"
                    disabled={searchPage === 1}
                    onClick={() => executeSearch(searchPage - 1)}
                    className="py-1.5 px-4 text-xs font-bold uppercase tracking-wider"
                  >
                    <ChevronLeft size={14} />
                    Previous
                  </Button>
                  <span className="text-xs font-bold text-ink dark:text-zinc-300">
                    Page {searchPage}
                  </span>
                  <Button
                    variant="glass"
                    disabled={searchPage >= searchTotalPages}
                    onClick={() => executeSearch(searchPage + 1)}
                    className="py-1.5 px-4 text-xs font-bold uppercase tracking-wider"
                  >
                    Next
                    <ChevronRight size={14} />
                  </Button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Base popular ingredients carousel */}
        <section className="space-y-6 text-left">
          <div className="flex justify-between items-end border-b border-zinc-250/20 dark:border-zinc-800/40 pb-3 select-none">
            <div className="space-y-0.5">
              <h2 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-100">
                Popular Base Ingredients
              </h2>
              <p className="text-[11px] text-ink-muted dark:text-zinc-400 font-medium">
                Core liquids, liquors, and bitters catalog profile list
              </p>
            </div>
          </div>

          {carouselLoading && carouselData.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {[...Array(5)].map((_, index) => (
                <CardSkeleton key={index} />
              ))}
            </div>
          ) : carouselError && carouselData.length === 0 ? (
            <ErrorState message={carouselError} onRetry={() => fetchCarouselData(1)} />
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
                {carouselData.map((ing) => {
                  const wikiUrl = getWikiUrl(ing.Wikipedia_Link);
                  const ingredientName = ing.Ingredient || 'Ingredient';
                  const nameCapitalized = ingredientName.charAt(0).toUpperCase() + ingredientName.slice(1);
                  const image = ing.Wikipedia_Img_Link || publicAsset('/ingredient_placeholder.jpg');
                  
                  return (
                    <GlassCard
                      key={ing.Ingredient_ID}
                      className="flex flex-col justify-between p-4 border border-white/50 dark:border-zinc-800/80 hover:border-accent-coral/30 hover:scale-[1.01] transition-all duration-300 min-h-[300px]"
                    >
                      <div className="space-y-3.5">
                        <div className="w-full h-32 rounded-lg overflow-hidden relative shadow-inner select-none">
                          <img
                            src={image}
                            alt={ingredientName}
                            loading="lazy"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.src = publicAsset('/ingredient_placeholder.jpg');
                            }}
                          />
                        </div>

                        <div className="flex flex-col text-left gap-0.5">
                          <h4 className="text-xs font-bold text-ink dark:text-zinc-200 line-clamp-2 leading-tight">
                            {nameCapitalized}
                          </h4>
                          <span className="text-[8px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-extrabold">
                            {ing.Generic_Name || 'Base Ingredient'}
                          </span>
                          <span className="text-[9px] text-accent-coral font-bold mt-1">
                            Used in {ing.Frequency || 0} recipes
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1.5 mt-4">
                        {wikiUrl && (
                          <a
                            href={wikiUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-1.5 rounded-lg bg-zinc-150 hover:bg-zinc-250 dark:bg-zinc-850/50 dark:hover:bg-zinc-800 text-[9px] font-bold uppercase tracking-wider text-ink dark:text-zinc-300 transition-all duration-200 flex items-center justify-center gap-1 border border-zinc-200/10 animate-fade-in"
                          >
                            <Globe size={10} />
                            <span>Wikipedia</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => onViewIngredient && onViewIngredient(ing.Ingredient_ID)}
                          className="w-full py-1.5 rounded-lg bg-accent-coral/10 hover:bg-accent-coral text-accent-coral hover:text-white text-[9px] font-bold uppercase tracking-wider transition-all duration-200 flex items-center justify-center gap-1"
                        >
                          <FileText size={10} />
                          <span>View Details</span>
                        </button>
                      </div>
                    </GlassCard>
                  );
                })}
              </div>

              {carouselHasMore && (
                <div className="flex justify-center select-none pt-4">
                  <Button
                    variant="secondary"
                    onClick={handleLoadMoreCarousel}
                    disabled={carouselLoading}
                    className="py-2.5 px-8 text-xs font-bold uppercase tracking-widest"
                  >
                    {carouselLoading ? 'Loading...' : 'Load More Ingredients'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* 3. Ingredient Cocktails Modal */}
      {activeIngredient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/45 backdrop-blur-xs animate-fade-in select-none">
          <div className="glass-card max-w-lg w-full p-6 relative border border-white/50 dark:border-zinc-800/80 shadow-2xl flex flex-col gap-4">
            
            <button
              type="button"
              onClick={() => {
                setActiveIngredient(null);
                setModalCocktails([]);
              }}
              className="absolute top-4 right-4 text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-all focus:outline-none"
              aria-label="Close modal"
            >
              <ChevronLeft size={20} className="rotate-180" />
            </button>

            <div className="text-left space-y-1">
              <span className="text-[9px] uppercase font-bold tracking-widest text-accent-coral">Cocktail List</span>
              <h3 className="text-lg font-extrabold text-ink dark:text-zinc-200 capitalize">
                Cocktails containing "{activeIngredient.Ingredient}"
              </h3>
            </div>

            <div className="max-h-60 overflow-y-auto pr-1 flex flex-col gap-2 pt-2">
              {modalLoading ? (
                <div className="py-8 flex justify-center text-xs font-bold text-zinc-500 uppercase tracking-widest">
                  Loading recipes...
                </div>
              ) : modalCocktails.length === 0 ? (
                <div className="py-8 text-center text-xs font-semibold text-zinc-450 italic">
                  No cocktail recipes found with this ingredient.
                </div>
              ) : (
                modalCocktails.map((cocktail) => (
                  <div
                    key={getCocktailId(cocktail)}
                    onClick={() => {
                      setActiveIngredient(null);
                      onViewIngredient && onViewIngredient(activeIngredient.Ingredient_ID);
                    }}
                    className="flex justify-between items-center px-4 py-2.5 rounded-xl bg-zinc-50/50 hover:bg-zinc-100 dark:bg-zinc-900/40 dark:hover:bg-zinc-900/80 border border-zinc-250/20 dark:border-zinc-800/60 cursor-pointer transition-all text-xs font-bold text-ink dark:text-zinc-200"
                  >
                    <span className="capitalize">{cocktail.Cocktail_Title || cocktail.title || cocktail.name}</span>
                    <span className="text-[10px] text-zinc-405 dark:text-zinc-500">
                      ⭐ {parseFloat(cocktail.Ratings || cocktail.rating || 4.5).toFixed(1)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <Button
              variant="secondary"
              onClick={() => {
                setActiveIngredient(null);
                setModalCocktails([]);
              }}
              className="py-2.5 px-6 text-xs w-full mt-2 font-bold"
            >
              Close
            </Button>
          </div>
        </div>
      )}

    </div>
  );
}

export default Ingredients;
