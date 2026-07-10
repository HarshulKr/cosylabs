import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Globe, ChevronLeft, ChevronRight, RefreshCw, FileText, ArrowRight, X } from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import { publicAsset } from '../lib/publicAsset';
import { useSessionState } from '../hooks/useSessionState';
import { useApi } from '../hooks/useApi';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import PagedCarousel from '../components/ui/PagedCarousel';
import Skeleton, { CardSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';

export function Ingredients({ onViewIngredient, onShowPlaceholder }) {
  // 1. Curated Carousel States
  const [carouselPage, setCarouselPage] = useState(1);
  const [carouselIngredients, setCarouselIngredients] = useState([]);
  const [carouselLoading, setCarouselLoading] = useState(false);
  const [carouselError, setCarouselError] = useState(null);
  const [carouselHasMore, setCarouselHasMore] = useState(true);

  // 2. Search States
  const [searchQuery, setSearchQuery] = useSessionState('ingredients_searchQuery', '');
  const [selectedCategory, setSelectedCategory] = useSessionState('ingredients_selectedCategory', 'All');
  const [searchResults, setSearchResults] = useSessionState('ingredients_searchResults', []);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [searchPage, setSearchPage] = useSessionState('ingredients_searchPage', 1);
  const [searchTotalResults, setSearchTotalResults] = useSessionState('ingredients_searchTotalResults', 0);
  const [searchTotalPages, setSearchTotalPages] = useSessionState('ingredients_searchTotalPages', 1);
  const [hasSearched, setHasSearched] = useSessionState('ingredients_hasSearched', false);

  // Scroll preservation
  useEffect(() => {
    const handleScroll = () => {
      sessionStorage.setItem('ingredients_scroll', window.scrollY.toString());
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const savedScroll = sessionStorage.getItem('ingredients_scroll');
    if (savedScroll && !searchLoading && !carouselLoading) {
      const y = parseInt(savedScroll, 10);
      const timer = setTimeout(() => {
        window.scrollTo(0, y);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [searchLoading, carouselLoading]);

  // 3. Modal for ingredient cocktails
  const [activeIngredient, setActiveIngredient] = useState(null);
  const [modalCocktails, setModalCocktails] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);

  const categories = ['All', 'Alcohol', 'Juice', 'Sweetener', 'Mixer'];
  const searchAbortRef = useRef(null);
  const modalAbortRef = useRef(null);

  // Fetch frequency ingredients for Carousel
  const fetchCarouselData = useCallback(async (pageToLoad) => {
    setCarouselLoading(true);
    setCarouselError(null);
    try {
      const data = await apiClient.get(`/ingredients/frequency?page=${pageToLoad}&page_size=40&has_image=true`);
      let list = [];
      if (data && typeof data === 'object') {
        list = data.results || data.payload || [];
        setCarouselHasMore((data.page || pageToLoad) < (data.total_pages || 1));
      } else if (Array.isArray(data)) {
        list = data;
        setCarouselHasMore(list.length >= 40);
      }
      
      if (pageToLoad === 1) {
        setCarouselIngredients(list);
      } else {
        setCarouselIngredients(prev => {
          // Filter duplicates
          const existingIds = new Set(prev.map(i => i.Ingredient_ID));
          const newItems = list.filter(i => !existingIds.has(i.Ingredient_ID));
          return [...prev, ...newItems];
        });
      }
    } catch (err) {
      setCarouselError(err.message || 'Failed to load most used ingredients.');
    } finally {
      setCarouselLoading(false);
    }
  }, []);

  // Load carousel on mount
  useEffect(() => {
    fetchCarouselData(1);
  }, [fetchCarouselData]);

  // Handle Carousel Load More
  const handleLoadMoreCarousel = () => {
    const next = carouselPage + 1;
    setCarouselPage(next);
    fetchCarouselData(next);
  };

  // Ingredient search executor
  const executeSearch = async (targetPage = 1, categoryOverride = selectedCategory) => {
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
          q: searchQuery,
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
      // Find cocktails containing this ingredient
      const data = await apiClient.post('/cocktails/search/ingredients', {
        used: [ingredient.Ingredient],
        notUsed: [],
        page: 1
      }, {
        signal: controller.signal
      });

      if (controller.signal.aborted) return;

      let list = [];
      if (Array.isArray(data)) {
        list = data;
      } else if (data && typeof data === 'object') {
        list = data.payload || data.results || data.data || [];
      }

      if (!Array.isArray(list)) {
        list = [];
      }

      setModalCocktails(list.slice(0, 10)); // Top 10 matches
    } catch (err) {
      if (err.name === 'AbortError') return;
      console.error('Failed to load cocktails for ingredient:', err.message);
    } finally {
      if (!controller.signal.aborted) {
        setModalLoading(false);
      }
    }
  };

  const getWikiUrl = (link) => {
    if (!link) return null;
    return link.startsWith('http') ? link : `https://${link}`;
  };

  return (
    <div className="w-full pt-16 animate-fade-in flex flex-col min-h-screen">
      
      {/* 1. Header with background image */}
      <section className="relative w-full h-[50vh] min-h-[360px] flex items-center justify-center select-none overflow-hidden border-b border-zinc-200/20 dark:border-zinc-800/35">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105"
          style={{ backgroundImage: `url('${publicAsset('/ingredients_background.webp')}'), url('${publicAsset('/ingredients_background.png')}')` }}
        />
        {/* Dark overlay for readability */}
        <div className="absolute inset-0 bg-black/65 backdrop-blur-xs" />

        <div className="relative max-w-4xl w-full mx-auto px-6 text-center text-white flex flex-col items-center gap-6 mt-6">
          <div className="space-y-2">
            <span className="text-[10px] md:text-xs font-bold tracking-widest text-accent-coral uppercase select-none">
              Explore the database
            </span>
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight drop-shadow-md">
              Discover Ingredients
            </h1>
            <p className="text-xs md:text-sm text-zinc-300 font-medium max-w-md mx-auto leading-relaxed">
              Explore flavor compounds, Wikipedia details, and cocktails that use your favorite ingredients.
            </p>
          </div>

          {/* Inline search bar form */}
          <form onSubmit={handleSearchSubmit} className="w-full max-w-2xl flex flex-col sm:flex-row gap-3 mt-2">
            <div className="flex-grow relative">
              <input
                type="text"
                placeholder="Search ingredient by name (e.g. Vodka, Mint, Lemon Juice)..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setHasSearched(false);
                }}
                className="w-full pl-12 pr-5 py-3.5 rounded-2xl bg-white/10 dark:bg-black/40 border border-white/20 dark:border-zinc-700/50 backdrop-blur-md focus:outline-none focus:ring-2 focus:ring-accent-coral/40 text-sm font-semibold text-white placeholder-zinc-400"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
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
                {[...Array(5)].map((_, i) => (
                  <CardSkeleton key={i} />
                ))}
              </div>
            ) : searchError ? (
              <ErrorState message={searchError} onRetry={() => executeSearch(searchPage)} />
            ) : searchResults.length === 0 ? (
              <EmptyState message="No matching ingredients found" subMessage="Try checking your spelling or selecting another category filter." />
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
                              className="w-full py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/50 dark:hover:bg-zinc-800 text-[9px] font-bold uppercase tracking-wider text-ink dark:text-zinc-300 transition-all duration-200 flex items-center justify-center gap-1 border border-zinc-200/10"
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

                {/* Pagination */}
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

        {/* 3. Most Used Ingredients Carousel */}
        <section className="space-y-6 select-none animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-zinc-200/50 dark:border-zinc-800/80 pb-3 gap-2">
            <div className="text-left space-y-0.5">
              <h2 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-100">
                Try the most used ingredients
              </h2>
              <p className="text-[11px] text-ink-muted dark:text-zinc-400 font-medium">
                The core building blocks of popular mixology, sorted by recipe count.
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

          {carouselLoading && carouselIngredients.length === 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => (
                <CardSkeleton key={i} />
              ))}
            </div>
          ) : carouselError ? (
            <ErrorState message={carouselError} onRetry={() => fetchCarouselData(1)} />
          ) : (
            <PagedCarousel>
              {carouselIngredients.map((ing) => {
                const wikiUrl = getWikiUrl(ing.Wikipedia_Link);
                const ingredientName = ing.Ingredient || 'Ingredient';
                const nameCapitalized = ingredientName.charAt(0).toUpperCase() + ingredientName.slice(1);
                const image = ing.Wikipedia_Img_Link || publicAsset('/ingredient_placeholder.jpg');

                return (
                  <GlassCard
                    key={ing.Ingredient_ID}
                    role="button"
                    tabIndex={0}
                    aria-label={`View ${nameCapitalized} details`}
                    onClick={() => onViewIngredient && onViewIngredient(ing.Ingredient_ID)}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && onViewIngredient) {
                        e.preventDefault();
                        onViewIngredient(ing.Ingredient_ID);
                      }
                    }}
                    className="flex flex-col justify-between p-3.5 border border-white/50 dark:border-zinc-800/80 cursor-pointer group/card hover:border-accent-coral/40 hover:shadow-xl hover:scale-[1.015] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-accent-coral/40"
                  >
                    <div className="space-y-3">
                      {/* Image */}
                      <div className="w-full h-40 sm:h-44 rounded-xl overflow-hidden relative shadow-inner">
                        <img
                          src={image}
                          alt={ingredientName}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover/card:scale-105 transition-all duration-500"
                          onError={(e) => {
                            e.target.src = publicAsset('/ingredient_placeholder.jpg');
                          }}
                        />
                      </div>

                      <div className="flex flex-col text-center gap-0.5">
                        <h4 className="text-sm font-bold text-ink dark:text-zinc-200 truncate">
                          {nameCapitalized}
                        </h4>
                        <span className="text-[8px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-extrabold truncate">
                          {ing.Generic_Name || 'Generic Ingredient'}
                        </span>
                        <span className="text-[9px] text-accent-coral font-bold mt-1">
                          Used in {ing.Frequency || 0} cocktails
                        </span>
                      </div>
                    </div>

                  </GlassCard>
                );
              })}
            </PagedCarousel>
          )}
        </section>

      </div>

      {/* 4. Modal: Cocktails using selected ingredient */}
      {activeIngredient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-xs animate-fade-in">
          <div className="glass-card max-w-md w-full p-6 relative border border-white/50 dark:border-zinc-800/80 shadow-2xl flex flex-col gap-4 max-h-[85vh] overflow-y-auto">
            
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setActiveIngredient(null)}
              className="absolute top-4 right-4 text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-all focus:outline-none"
              aria-label="Close modal"
            >
              <X size={20} />
            </button>

            <div className="text-left space-y-1">
              <span className="text-[9px] uppercase font-bold tracking-widest text-accent-coral">Cocktail Recipes</span>
              <h3 className="text-lg font-extrabold text-ink dark:text-zinc-200 capitalize">
                {activeIngredient.Ingredient}
              </h3>
              <p className="text-xs text-ink-muted dark:text-zinc-400 leading-relaxed">
                Here are some cocktails that use this ingredient.
              </p>
            </div>

            <div className="space-y-2 mt-2">
              {modalLoading ? (
                <div className="space-y-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-12 w-full bg-zinc-200 dark:bg-zinc-800 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : modalCocktails.length === 0 ? (
                <div className="text-center py-6 text-xs text-zinc-400 italic select-none">
                  No cocktail recipes found containing this ingredient in our database.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {modalCocktails.map((cocktail) => {
                    const id = cocktail.Cocktail_ID || cocktail.id;
                    const title = cocktail.Cocktail_Title || cocktail.name;
                    return (
                      <div
                        key={id}
                        onClick={() => {
                          setActiveIngredient(null);
                          onShowPlaceholder(title);
                        }}
                        className="flex justify-between items-center px-4 py-3 rounded-xl bg-white/40 dark:bg-zinc-850/40 border border-white/40 dark:border-zinc-800/50 hover:border-accent-coral/30 hover:bg-accent-coral/10 dark:hover:bg-accent-coral/10 cursor-pointer transition-all duration-300"
                      >
                        <span className="text-xs font-bold text-ink dark:text-zinc-300">{title}</span>
                        <ArrowRight size={12} className="text-accent-coral" />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <Button
              variant="secondary"
              onClick={() => setActiveIngredient(null)}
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
