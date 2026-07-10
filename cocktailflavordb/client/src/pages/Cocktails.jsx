import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, RefreshCw, Search, SlidersHorizontal, Star } from 'lucide-react';
import { apiClient, getImageUrl } from '../lib/apiClient';
import { useSessionState } from '../hooks/useSessionState';
import { publicAsset } from '../lib/publicAsset';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import PagedCarousel from '../components/ui/PagedCarousel';
import { CardSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';

const CATEGORIES = [
  'All',
  'Beer Cocktails',
  'Blended Cocktails',
  'Bloody Marys',
  'Bourbon Drinks',
  'Champagne Drinks',
  'Cosmopolitans',
  'Daiquiris',
  'Drink Flavoring & Simple Syrups',
  'Gin Drinks',
  'Hurricanes',
  'Margaritas',
  'Martinis',
  'Mojitos',
  'Rum Drinks',
  'Tequila Drinks',
  'Vodka Drinks',
  'Whiskey Drinks'
];

const getCocktailId = (cocktail) => cocktail.Cocktail_ID || cocktail.id || cocktail.Cocktail_Title || cocktail.name;
const getCocktailTitle = (cocktail) => cocktail.Cocktail_Title || cocktail.title || cocktail.name || 'Untitled Cocktail';
const getCocktailCategory = (cocktail) => cocktail.Categories || cocktail.Category || cocktail.category || 'Cocktail';
const getCocktailRating = (cocktail) => Number(cocktail.Ratings || cocktail.rating || 0);
const getCocktailVotes = (cocktail) => Number(
  cocktail.Votes ||
  cocktail.votes ||
  cocktail.No_of_Votes ||
  cocktail.Number_of_Votes ||
  cocktail.vote_count ||
  0
);

const getCocktailImage = (cocktail) => {
  if (cocktail.Image_URL || cocktail.image_url || cocktail.image) {
    return cocktail.Image_URL || cocktail.image_url || cocktail.image;
  }

  const imageId = cocktail.Image_ID || cocktail.imageId;
  return getImageUrl(imageId);
};

function CocktailCard({ cocktail, compact = false, onView }) {
  const title = getCocktailTitle(cocktail);
  const category = getCocktailCategory(cocktail);
  const rating = getCocktailRating(cocktail);
  const votes = getCocktailVotes(cocktail);
  const image = getCocktailImage(cocktail);

  return (
    <GlassCard
      role="button"
      tabIndex={0}
      aria-label={`View ${title} recipe`}
      onClick={() => onView(title)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onView(title);
        }
      }}
      className={`flex flex-col border border-white/50 dark:border-zinc-800/80 cursor-pointer group/card hover:border-accent-coral/40 hover:shadow-xl hover:scale-[1.015] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-accent-coral/40 ${
        compact ? 'p-3.5' : 'min-h-[300px] p-4'
      }`}
    >
      <div className="space-y-3">
        <div className={`${compact ? 'h-40 sm:h-44' : 'h-36'} w-full rounded-xl overflow-hidden relative shadow-inner bg-zinc-100 dark:bg-zinc-900`}>
          <img
            src={image}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover group-hover/card:scale-105 transition-all duration-500"
            onError={(event) => {
              event.currentTarget.src = publicAsset('/logo.png');
            }}
          />

          <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-sm text-yellow-300 text-[10px] font-bold flex items-center gap-1">
            <Star size={9} fill="currentColor" />
            <span>{rating ? rating.toFixed(1) : 'New'}</span>
          </div>
        </div>

        <div className="flex flex-col text-center gap-1 select-none">
          <h3 className={`${compact ? 'text-sm' : 'text-sm'} font-extrabold text-ink dark:text-zinc-100 line-clamp-2 leading-tight`}>
            {title}
          </h3>
          <span className="text-[8px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-extrabold line-clamp-1">
            {category}
          </span>
          <span className="text-[9px] text-accent-coral font-bold">
            {votes ? `${votes.toLocaleString()} votes` : 'Community rated'}
          </span>
        </div>
      </div>
    </GlassCard>
  );
}

export function Cocktails({ onViewCocktail }) {
  const [carouselPage, setCarouselPage] = useState(1);
  const [carouselCocktails, setCarouselCocktails] = useState([]);
  const [carouselLoading, setCarouselLoading] = useState(false);
  const [carouselError, setCarouselError] = useState(null);
  const [carouselHasMore, setCarouselHasMore] = useState(true);

  const [searchQuery, setSearchQuery] = useSessionState('cocktails_searchQuery', '');
  const [selectedCategory, setSelectedCategory] = useSessionState('cocktails_selectedCategory', 'All');
  const [searchResults, setSearchResults] = useSessionState('cocktails_searchResults', []);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [searchPage, setSearchPage] = useSessionState('cocktails_searchPage', 1);
  const [searchTotalResults, setSearchTotalResults] = useSessionState('cocktails_searchTotalResults', 0);
  const [searchTotalPages, setSearchTotalPages] = useSessionState('cocktails_searchTotalPages', 1);
  const [hasSearched, setHasSearched] = useSessionState('cocktails_hasSearched', false);

  // Scroll preservation
  useEffect(() => {
    const handleScroll = () => {
      sessionStorage.setItem('cocktails_scroll', window.scrollY.toString());
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const savedScroll = sessionStorage.getItem('cocktails_scroll');
    if (savedScroll && !searchLoading && !carouselLoading) {
      const y = parseInt(savedScroll, 10);
      const timer = setTimeout(() => {
        window.scrollTo(0, y);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [searchLoading, carouselLoading]);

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
    fetchVoteRankedCocktails(1);
  }, [fetchVoteRankedCocktails]);

  const executeSearch = async (targetPage = 1, categoryOverride = selectedCategory) => {
    setSearchLoading(true);
    setSearchError(null);
    setHasSearched(true);
    setSearchPage(targetPage);

    try {
      const data = await apiClient.get('/cocktails/catalog', {
        params: {
          q: searchQuery,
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

          <form onSubmit={handleSearchSubmit} className="w-full max-w-3xl flex flex-col md:flex-row gap-3">
            <div className="flex-grow relative">
              <input
                type="text"
                placeholder="Search cocktail by name (e.g. Blueberry Tea)..."
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setHasSearched(false);
                }}
                className="w-full pl-12 pr-5 py-3.5 rounded-2xl bg-white/15 dark:bg-black/45 border border-white/25 dark:border-zinc-700/50 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-accent-coral/40 text-sm font-semibold text-white placeholder-zinc-300"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-300" size={18} />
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
                    Page {searchPage} / {searchTotalPages}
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

        <section className="space-y-6 select-none animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-zinc-200/50 dark:border-zinc-800/80 pb-3 gap-2">
            <div className="text-left space-y-0.5">
              <h2 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-100">
                Try the highest rated cocktails
              </h2>
              <p className="text-[11px] text-ink-muted dark:text-zinc-400 font-medium">
                Community favorites ranked by user votes.
              </p>
            </div>

            {carouselHasMore && (
              <button
                type="button"
                onClick={handleLoadMoreCarousel}
                disabled={carouselLoading}
                className="text-xs font-bold text-accent-coral hover:underline focus:outline-none flex items-center gap-1 disabled:opacity-50"
              >
                {carouselLoading ? (
                  <RefreshCw className="animate-spin" size={13} />
                ) : (
                  <>
                    <span>Load More</span>
                    <ArrowRight size={13} />
                  </>
                )}
              </button>
            )}
          </div>

          {carouselLoading && carouselCocktails.length === 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(8)].map((_, index) => (
                <CardSkeleton key={index} />
              ))}
            </div>
          ) : carouselError ? (
            <ErrorState message={carouselError} onRetry={() => fetchVoteRankedCocktails(1)} />
          ) : (
            <PagedCarousel>
              {carouselCocktails.map((cocktail) => (
                <CocktailCard
                  key={getCocktailId(cocktail)}
                  cocktail={cocktail}
                  compact
                  onView={() => onViewCocktail(cocktail)}
                />
              ))}
            </PagedCarousel>
          )}
        </section>
      </div>
    </div>
  );
}

export default Cocktails;
