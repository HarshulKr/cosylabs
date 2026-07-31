import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { Search, SlidersHorizontal, ChevronRight, ChevronLeft, Star } from 'lucide-react';
import { apiClient, getImageUrl } from '../lib/apiClient';
import { publicAsset } from '../lib/publicAsset';
import { useSessionState } from '../hooks/useSessionState';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import { CardSkeleton } from '../components/ui/Skeleton';

const CATEGORIES = [
  'All Category',
  'Classic',
  'Modern',
  'Tropical',
  'Sour',
  'Creamy',
  'Strong',
  'Fruity',
  'Non-Alcoholic'
];

const TOP_COCKTAILS = ['Old Fashioned', 'Mojito', 'Margarita', 'Martini', 'Whiskey Sour'];

const getCocktailId = (cocktail) => cocktail?.Cocktail_ID || cocktail?.id;

const getCocktailImage = (cocktail) => {
  if (!cocktail) return publicAsset('/logo.png');
  const image = cocktail.Image_URL || cocktail.image_url || cocktail.image;
  if (image) return image;
  const imageId = cocktail.Image_ID || cocktail.image_id || cocktail.imageId;
  if (imageId) return getImageUrl(imageId);
  const id = getCocktailId(cocktail);
  if (id && id >= 100000 && id < 110000) {
    return getImageUrl(`allrecipes_${id - 100000}`);
  }
  return publicAsset('/logo.png');
};

function CocktailCard({ cocktail, onView }) {
  const title = cocktail?.Cocktail_Title || cocktail?.title || cocktail?.name || 'Unknown Cocktail';
  const rating = parseFloat(cocktail?.Ratings || cocktail?.rating || 0).toFixed(1);
  const votes = cocktail?.Votes || cocktail?.votes || 0;
  const image = getCocktailImage(cocktail);
  const category = cocktail?.Categories || cocktail?.Category || cocktail?.category || 'Cocktail';

  return (
    <GlassCard
      onClick={onView}
      className="flex flex-col justify-between p-4 border border-white/50 dark:border-zinc-800/80 hover:border-accent-coral/30 hover:scale-[1.01] hover:shadow-lg transition-all duration-300 h-[285px] cursor-pointer text-left group"
    >
      <div className="w-full h-32 rounded-xl overflow-hidden relative shadow-inner select-none">
        <img
          src={image}
          alt={title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
          onError={(e) => {
            e.target.src = publicAsset('/logo.png');
          }}
        />
        <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-yellow-400 text-[10px] font-bold flex items-center gap-0.5">
          <Star size={9} fill="currentColor" />
          <span>{rating}</span>
        </div>
      </div>

      <div className="flex flex-col gap-1 mt-3 flex-grow select-none">
        <span className="text-[8px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-extrabold">
          {category}
        </span>
        <h3 className="text-sm font-black text-ink dark:text-zinc-200 line-clamp-2 leading-tight group-hover:text-accent-coral transition-colors">
          {title}
        </h3>
        <p className="text-[9px] font-semibold text-zinc-450 dark:text-zinc-500 mt-0.5">
          {votes} votes
        </p>
      </div>

      <button
        type="button"
        className="w-full py-2 mt-2 rounded-xl bg-white/50 hover:bg-accent-coral hover:text-white dark:bg-zinc-850/50 dark:hover:bg-accent-coral text-[9px] font-bold uppercase tracking-wider text-ink dark:text-zinc-300 transition-all duration-300 flex items-center justify-center gap-1 border border-zinc-200/10"
      >
        <span>View Recipe</span>
        <ChevronRight size={10} />
      </button>
    </GlassCard>
  );
}

export function Cocktails({ onViewCocktail }) {
  // Carousel states
  const [carouselCocktails, setCarouselCocktails] = useSessionState('cocktails_carouselList', []);
  const [carouselLoading, setCarouselLoading] = useState(false);
  const [carouselError, setCarouselError] = useState(null);
  const [carouselPage, setCarouselPage] = useSessionState('cocktails_carouselPage', 1);
  const [carouselHasMore, setCarouselHasMore] = useSessionState('cocktails_carouselHasMore', false);

  // Search Catalog states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useSessionState('cocktails_selectedCategory', 'All Category');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [searchPage, setSearchPage] = useState(1);
  const [searchTotalPages, setSearchTotalPages] = useState(1);
  const [searchTotalResults, setSearchTotalResults] = useState(0);
  const [hasSearched, setHasSearched] = useState(false);

  // Autocomplete Suggestions states
  const [suggestions, setSuggestions] = useState(TOP_COCKTAILS);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestTimeoutRef = useRef(null);

  const searchContainerRef = useRef(null);

  // Close suggestions on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const featuredCategories = useMemo(() => CATEGORIES.slice(1, 7), []);

  const fetchVoteRankedCocktails = useCallback(async (pageToLoad) => {
    setCarouselLoading(true);
    setCarouselError(null);

    try {
      const data = await apiClient.get('/cocktails/by-votes', {
        params: {
          threshold: 50,
          page: pageToLoad,
          page_size: 40
        }
      });

      const list = Array.isArray(data) ? data : data?.results || [];
      setCarouselHasMore(Array.isArray(data) ? list.length >= 40 : (data?.page || pageToLoad) < (data?.total_pages || 1));

      if (pageToLoad === 1) {
        setCarouselCocktails(list);
      } else {
        setCarouselCocktails((previous) => {
          const existingIds = new Set(previous.map(getCocktailId));
          return [...previous, ...list.filter((cocktail) => !existingIds.has(getCocktailId(cocktail)))];
        });
      }
    } catch (error) {
      setCarouselError(error.message || 'Failed to load highest rated cocktails.');
    } finally {
      setCarouselLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!carouselCocktails || carouselCocktails.length === 0) {
      fetchVoteRankedCocktails(1);
    }
  }, [fetchVoteRankedCocktails]);

  // Autocomplete suggestions debouncer
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSuggestions(TOP_COCKTAILS);
      return;
    }

    if (suggestTimeoutRef.current) clearTimeout(suggestTimeoutRef.current);

    suggestTimeoutRef.current = setTimeout(() => {
      apiClient.get(`/cocktails/suggest?q=${encodeURIComponent(trimmed)}`)
        .then(data => {
          if (data && Array.isArray(data.cocktails)) {
            const titles = data.cocktails.map(c => c.Cocktail_Title || c.title || c.name);
            setSuggestions(titles.slice(0, 5));
          } else if (Array.isArray(data)) {
            setSuggestions(data.slice(0, 5));
          } else {
            setSuggestions([]);
          }
        })
        .catch(() => setSuggestions([]));
    }, 250);

    return () => {
      if (suggestTimeoutRef.current) clearTimeout(suggestTimeoutRef.current);
    };
  }, [searchQuery]);

  const executeSearch = async (targetPage = 1, categoryOverride = selectedCategory, queryOverride = searchQuery) => {
    setSearchLoading(true);
    setSearchError(null);
    setHasSearched(true);
    setSearchPage(targetPage);

    try {
      const data = await apiClient.get('/cocktails/catalog', {
        params: {
          q: queryOverride,
          category: categoryOverride,
          page: targetPage,
          pageSize: 10
        }
      });

      const list = Array.isArray(data) ? data : data?.results || [];
      setSearchResults(list);
      setSearchTotalResults(Array.isArray(data) ? data.length : data?.total_results || list.length);
      setSearchTotalPages(Array.isArray(data) ? 1 : data?.total_pages || Math.max(1, Math.ceil((data?.total_results || list.length) / 10)));
    } catch (error) {
      setSearchError(error.message || 'An error occurred during cocktail search.');
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    executeSearch(1);
    setShowSuggestions(false);
  };

  const handleCategorySelect = (category) => {
    setSelectedCategory(category);
    executeSearch(1, category);
  };

  const handleLoadMoreCarousel = () => {
    const nextPage = carouselPage + 1;
    setCarouselPage(nextPage);
    fetchVoteRankedCocktails(nextPage);
  };

  return (
    <div className="w-full pt-16 animate-fade-in flex flex-col min-h-screen">
      <section className="relative w-full min-h-[440px] h-[58vh] flex items-center overflow-hidden border-b border-zinc-200/20 dark:border-zinc-800/35">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105"
          style={{ backgroundImage: `url('${publicAsset('/cocktails_background.webp')}'), url('${publicAsset('/cocktails_background.png')}')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/20" />

        <div className="relative max-w-6xl w-full mx-auto px-6 md:px-10 text-white flex flex-col gap-6">
          <div className="max-w-2xl space-y-2 select-none">
            <span className="text-[10px] md:text-xs font-bold tracking-widest text-accent-coral uppercase">
              Explore the bar
            </span>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight drop-shadow-md">
              Explore Cocktails
            </h1>
            <p className="text-xs md:text-sm text-zinc-200 font-medium max-w-xl leading-relaxed">
              Search our cocktail collection by name, category, rating, and community favorites.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="w-full max-w-3xl flex flex-col md:flex-row gap-3 relative" ref={searchContainerRef}>
            <div className="flex-grow relative">
              <input
                type="text"
                placeholder="Search cocktail by name (e.g. Blueberry Tea)..."
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setHasSearched(false);
                  setShowSuggestions(true);
                }}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setShowSuggestions(false)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    executeSearch(1);
                    setShowSuggestions(false);
                  }
                }}
                className="w-full pl-12 pr-5 py-3.5 rounded-2xl bg-white/15 dark:bg-black/45 border border-white/25 dark:border-zinc-700/50 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-accent-coral/40 text-sm font-semibold text-white placeholder-zinc-300"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300" size={18} />

              {/* Suggestions list dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-[56px] left-0 right-0 z-30 bg-white/95 dark:bg-zinc-900/95 border border-zinc-150 dark:border-zinc-800 rounded-2xl shadow-xl backdrop-blur-md overflow-hidden animate-fade-in text-left">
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

            <div className="relative md:w-[245px]">
              <select
                value={selectedCategory}
                onChange={(event) => handleCategorySelect(event.target.value)}
                className="w-full appearance-none pl-11 pr-10 py-3.5 rounded-2xl bg-white/15 dark:bg-black/45 border border-white/25 dark:border-zinc-700/50 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-accent-coral/40 text-sm font-bold text-white"
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category} className="text-ink">
                    {category}
                  </option>
                ))}
              </select>
              <SlidersHorizontal className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300" size={17} />
              <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-zinc-300 pointer-events-none" size={16} />
            </div>

            <Button variant="primary" type="submit" className="py-3.5 px-8 text-xs sm:text-sm uppercase tracking-widest font-bold shrink-0">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap gap-2 max-w-4xl select-none">
            {featuredCategories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => handleCategorySelect(category)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold border transition-all duration-300 active:scale-95 ${
                  selectedCategory === category
                    ? 'bg-accent-coral border-accent-coral text-white shadow-md'
                    : 'bg-white/10 border-white/20 hover:bg-white/20 text-zinc-200 hover:text-white'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-6xl w-full mx-auto px-6 py-12 flex flex-col gap-16 flex-grow">
        {hasSearched && (
          <section className="space-y-6 animate-fade-in select-none">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-zinc-200/50 dark:border-zinc-800/80 pb-3 gap-2">
              <div className="text-left space-y-0.5">
                <h2 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-100">
                  Search Results
                </h2>
                <p className="text-[11px] text-ink-muted dark:text-zinc-400 font-medium">
                  Found {searchTotalResults} matching cocktails
                </p>
              </div>
            </div>

            {searchLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
                {[...Array(5)].map((_, index) => (
                  <CardSkeleton key={index} />
                ))}
              </div>
            ) : searchError ? (
              <ErrorState message={searchError} onRetry={() => executeSearch(searchPage)} />
            ) : searchResults.length === 0 ? (
              <EmptyState message="No matching cocktails found" subMessage="Try another cocktail name or category." />
            ) : (
              <div className="space-y-8">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
                  {searchResults.map((cocktail) => (
                    <CocktailCard
                      key={getCocktailId(cocktail)}
                      cocktail={cocktail}
                      onView={() => onViewCocktail(cocktail)}
                    />
                  ))}
                </div>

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

        {/* Highest Rated Cocktails Carousel */}
        <section className="space-y-6 text-left">
          <div className="flex justify-between items-end border-b border-zinc-250/20 dark:border-zinc-800/40 pb-3 select-none">
            <div className="space-y-0.5">
              <h2 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-100">
                Highest Rated Cocktails
              </h2>
              <p className="text-[11px] text-ink-muted dark:text-zinc-400 font-medium">
                Community favorites and highly rated recipe catalogs
              </p>
            </div>
          </div>

          {carouselLoading && carouselCocktails.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
              {[...Array(5)].map((_, index) => (
                <CardSkeleton key={index} />
              ))}
            </div>
          ) : carouselError && carouselCocktails.length === 0 ? (
            <ErrorState message={carouselError} onRetry={() => fetchVoteRankedCocktails(1)} />
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
                {carouselCocktails.map((cocktail) => (
                  <CocktailCard
                    key={getCocktailId(cocktail)}
                    cocktail={cocktail}
                    onView={() => onViewCocktail(cocktail)}
                  />
                ))}
              </div>

              {carouselHasMore && (
                <div className="flex justify-center select-none pt-4">
                  <Button
                    variant="secondary"
                    onClick={handleLoadMoreCarousel}
                    disabled={carouselLoading}
                    className="py-2.5 px-8 text-xs font-bold uppercase tracking-widest"
                  >
                    {carouselLoading ? 'Loading...' : 'Load More Cocktails'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default Cocktails;
