import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, SlidersHorizontal, ChevronRight, ChevronLeft, Star } from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import { publicAsset } from '../lib/publicAsset';
import { useSessionState } from '../hooks/useSessionState';
import CocktailCard, { getCocktailId } from '../components/ui/CocktailCard';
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

const RATINGS = [
  { label: 'All Ratings', value: 0 },
  { label: '⭐ 4.5 & above', value: 4.5 },
  { label: '⭐ 4.0 & above', value: 4.0 },
  { label: '⭐ 3.5 & above', value: 3.5 },
  { label: '⭐ 3.0 & above', value: 3.0 }
];

const TOP_COCKTAILS = ['Old Fashioned', 'Mojito', 'Margarita', 'Martini', 'Whiskey Sour'];

export function Cocktails({ onViewCocktail }) {
  const navigate = useNavigate();

  // Carousel states
  const [carouselCocktails, setCarouselCocktails] = useSessionState('cocktails_carouselList', []);
  const [carouselLoading, setCarouselLoading] = useState(false);
  const [carouselError, setCarouselError] = useState(null);
  const [carouselPage, setCarouselPage] = useSessionState('cocktails_carouselPage', 1);
  const [carouselHasMore, setCarouselHasMore] = useSessionState('cocktails_carouselHasMore', false);

  // Search Catalog states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useSessionState('cocktails_selectedCategory', 'All Category');
  const [selectedRating, setSelectedRating] = useSessionState('cocktails_selectedRating', 0);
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

  const executeSearch = async (
    targetPage = 1,
    categoryOverride = selectedCategory,
    queryOverride = searchQuery,
    ratingOverride = selectedRating
  ) => {
    setSearchLoading(true);
    setSearchError(null);
    setHasSearched(true);
    setSearchPage(targetPage);

    try {
      const minRating = parseFloat(ratingOverride);

      const [catalogRes, topRatedRes] = await Promise.allSettled([
        apiClient.get('/cocktails/catalog', {
          params: {
            q: queryOverride,
            category: categoryOverride,
            page: 1,
            pageSize: 50
          }
        }),
        minRating > 0 ? apiClient.get('/cocktails/top-rated', { params: { limit: 50 } }) : Promise.resolve([])
      ]);

      const catalogList = catalogRes.status === 'fulfilled' ? (Array.isArray(catalogRes.value) ? catalogRes.value : catalogRes.value?.results || []) : [];
      const topRatedList = topRatedRes.status === 'fulfilled' ? (Array.isArray(topRatedRes.value) ? topRatedRes.value : []) : [];

      const matchingTopRated = topRatedList.filter(item => {
        const itemRating = parseFloat(item.Ratings || item.rating || 0);
        if (itemRating < minRating) return false;

        if (queryOverride.trim()) {
          const q = queryOverride.toLowerCase().trim();
          const name = (item.Cocktail_Title || item.title || item.name || '').toLowerCase();
          if (!name.includes(q)) return false;
        }

        if (categoryOverride && !/^all\b/i.test(categoryOverride)) {
          const cat = (item.Categories || item.Category || item.category || '').toLowerCase();
          const catQuery = categoryOverride.toLowerCase().replace('cocktails', '').trim();
          if (!cat.includes(catQuery)) return false;
        }

        return true;
      });

      const existingIds = new Set(matchingTopRated.map(getCocktailId));
      const combined = [...matchingTopRated];

      catalogList.forEach(item => {
        const id = getCocktailId(item);
        if (!existingIds.has(id)) {
          const itemRating = parseFloat(item.Ratings || item.rating);
          if (minRating > 0 && !isNaN(itemRating) && itemRating > 0 && itemRating < minRating) {
            return;
          }
          combined.push(item);
          existingIds.add(id);
        }
      });

      combined.sort((a, b) => {
        const rA = parseFloat(a.Ratings || a.rating || 0);
        const rB = parseFloat(b.Ratings || b.rating || 0);
        return rB - rA;
      });

      setSearchResults(combined);
      setSearchTotalResults(combined.length);
      setSearchTotalPages(Math.max(1, Math.ceil(combined.length / 12)));
    } catch (error) {
      setSearchError(error.message || 'An error occurred during cocktail search.');
      setSearchResults([]);
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSearchSubmit = (event) => {
    if (event) event.preventDefault();
    setShowSuggestions(false);
    if (searchQuery.trim()) {
      const params = new URLSearchParams({ type: 'title', q: searchQuery.trim() });
      navigate(`/search?${params.toString()}`);
    } else {
      executeSearch(1);
    }
  };

  const handleCategorySelect = (category) => {
    setSelectedCategory(category);
    executeSearch(1, category, searchQuery, selectedRating);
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
                    handleSearchSubmit(event);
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
                        const params = new URLSearchParams({ type: 'title', q: item });
                        navigate(`/search?${params.toString()}`);
                      }}
                      className="w-full text-left px-5 py-3 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-ink-muted hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200 transition-all select-none"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="relative md:w-[200px]">
              <select
                value={selectedCategory}
                onChange={(event) => handleCategorySelect(event.target.value)}
                className="w-full appearance-none pl-11 pr-10 py-3.5 rounded-2xl bg-white/15 dark:bg-black/45 border border-white/25 dark:border-zinc-700/50 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-accent-coral/40 text-sm font-bold text-white cursor-pointer"
              >
                {CATEGORIES.map((category) => (
                  <option key={category} value={category} className="text-ink dark:bg-zinc-900 dark:text-zinc-200">
                    {category}
                  </option>
                ))}
              </select>
              <SlidersHorizontal className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300 pointer-events-none" size={17} />
              <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-zinc-300 pointer-events-none" size={16} />
            </div>

            <div className="relative md:w-[170px]">
              <select
                value={selectedRating}
                onChange={(event) => {
                  const val = parseFloat(event.target.value);
                  setSelectedRating(val);
                  executeSearch(1, selectedCategory, searchQuery, val);
                }}
                className="w-full appearance-none pl-10 pr-8 py-3.5 rounded-2xl bg-white/15 dark:bg-black/45 border border-white/25 dark:border-zinc-700/50 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-accent-coral/40 text-sm font-bold text-white cursor-pointer"
              >
                {RATINGS.map((r) => (
                  <option key={r.value} value={r.value} className="text-ink dark:bg-zinc-900 dark:text-zinc-200">
                    {r.label}
                  </option>
                ))}
              </select>
              <Star className="absolute left-3.5 top-1/2 -translate-y-1/2 text-yellow-400 pointer-events-none" size={16} fill="currentColor" />
              <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-zinc-300 pointer-events-none" size={14} />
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
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(8)].map((_, index) => (
                  <CardSkeleton key={index} />
                ))}
              </div>
            ) : searchError ? (
              <ErrorState message={searchError} onRetry={() => executeSearch(searchPage)} />
            ) : searchResults.length === 0 ? (
              <EmptyState message="No matching cocktails found" subMessage="Try another cocktail name or category." />
            ) : (
              <div className="space-y-8">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {searchResults.map((cocktail) => (
                    <CocktailCard
                      key={getCocktailId(cocktail)}
                      cocktail={cocktail}
                      isDullWhenUnrated={selectedRating > 0}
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(8)].map((_, index) => (
                <CardSkeleton key={index} />
              ))}
            </div>
          ) : carouselError && carouselCocktails.length === 0 ? (
            <ErrorState message={carouselError} onRetry={() => fetchVoteRankedCocktails(1)} />
          ) : (
            <div className="space-y-8">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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
