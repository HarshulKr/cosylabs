import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Search, ChevronLeft, ChevronRight, RefreshCw, FileText, ArrowRight, X, ExternalLink, Atom, GlassWater, HelpCircle } from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import { publicAsset } from '../lib/publicAsset';
import { useSessionState } from '../hooks/useSessionState';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import Skeleton, { CardSkeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';

export function Flavors({ onViewFlavor, onShowPlaceholder }) {
  // 1. Search and Filtering States
  const [searchQuery, setSearchQuery] = useSessionState('flavors_searchQuery', '');
  const [searchResults, setSearchResults] = useSessionState('flavors_searchResults', []);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [searchPage, setSearchPage] = useSessionState('flavors_searchPage', 1);
  const [searchTotalResults, setSearchTotalResults] = useSessionState('flavors_searchTotalResults', 0);
  const [searchTotalPages, setSearchTotalPages] = useSessionState('flavors_searchTotalPages', 1);

  // Scroll preservation
  useEffect(() => {
    const handleScroll = () => {
      sessionStorage.setItem('flavors_scroll', window.scrollY.toString());
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const savedScroll = sessionStorage.getItem('flavors_scroll');
    if (savedScroll && !searchLoading) {
      const y = parseInt(savedScroll, 10);
      const timer = setTimeout(() => {
        window.scrollTo(0, y);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [searchLoading]);

  // 2. Unified Modal States
  const [selectedCompound, setSelectedCompound] = useState(null);
  const [activeTab, setActiveTab] = useState('cocktails'); // 'cocktails' or 'ingredients'
  const [modalCocktails, setModalCocktails] = useState([]);
  const [modalIngredients, setModalIngredients] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState(null);

  const searchAbortRef = useRef(null);
  const modalAbortRef = useRef(null);

  // Flavor Search Executor
  const executeSearch = useCallback(async (targetPage = 1, queryOverride = searchQuery) => {
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setSearchLoading(true);
    setSearchError(null);
    setSearchPage(targetPage);

    try {
      const data = await apiClient.request(`/flavors/search`, {
        params: {
          q: queryOverride,
          page: targetPage,
          page_size: 8 // Show 8 items per page to perfectly fit 4-column layout
        },
        signal: controller.signal
      });

      const responseData = data?.data || data || {};
      const results = responseData.results || [];
      
      setSearchResults(Array.isArray(results) ? results : []);
      setSearchTotalResults(responseData.total_count || 0);
      setSearchTotalPages(responseData.total_pages || 1);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setSearchError(err.message || 'Failed to search flavor compounds.');
        setSearchResults([]);
      }
    } finally {
      if (!controller.signal.aborted) {
        setSearchLoading(false);
      }
    }
  }, [searchQuery]);

  // Load discover list on mount
  useEffect(() => {
    executeSearch(1, '');
    return () => {
      if (searchAbortRef.current) {
        searchAbortRef.current.abort();
      }
    };
  }, []);

  // Fetch both cocktails and ingredients for the details modal
  const fetchCompoundDetails = async (compound) => {
    if (modalAbortRef.current) {
      modalAbortRef.current.abort();
    }
    const controller = new AbortController();
    modalAbortRef.current = controller;

    setModalLoading(true);
    setModalError(null);
    setModalCocktails([]);
    setModalIngredients([]);

    try {
      // Fetch associated cocktails
      const cocktailsPromise = apiClient.request(`/flavors/${compound.pubchem_id}/cocktails`, {
        params: { page: 1, page_size: 50 },
        signal: controller.signal
      });

      // Fetch associated ingredients
      const ingredientsPromise = apiClient.request(`/flavors/${compound.pubchem_id}/ingredients`, {
        params: { page: 1, page_size: 50 },
        signal: controller.signal
      });

      const [cocktailsData, ingredientsData] = await Promise.all([cocktailsPromise, ingredientsPromise]);

      const cData = cocktailsData?.data || cocktailsData || {};
      const iData = ingredientsData?.data || ingredientsData || {};

      setModalCocktails(Array.isArray(cData.results) ? cData.results : []);
      setModalIngredients(Array.isArray(iData.results) ? iData.results : []);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setModalError(err.message || 'Failed to load compound profile details.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setModalLoading(false);
      }
    }
  };

  const handleOpenModal = (compound) => {
    setSelectedCompound(compound);
    setActiveTab('cocktails');
    fetchCompoundDetails(compound);
  };

  const handleCloseModal = () => {
    if (modalAbortRef.current) {
      modalAbortRef.current.abort();
    }
    setSelectedCompound(null);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    executeSearch(1);
  };

  // Instant search while typing
  const handleInputChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    executeSearch(1, val);
  };

  return (
    <div className="w-full flex flex-col items-center">
      {/* 1. HERO HEADER WITH INTEGRATED SEARCH */}
      <section className="relative w-full h-[60vh] min-h-[460px] flex items-center justify-center select-none overflow-hidden border-b border-zinc-200/20 dark:border-zinc-800/35">
        <div
          className="absolute inset-0 bg-cover bg-center scale-105"
          style={{ backgroundImage: `url('${publicAsset('/flavor_background.webp')}'), url('${publicAsset('/flavor_background.png')}')` }}
        />
        {/* Dark overlay for readability */}
        <div className="absolute inset-0 bg-black/60 backdrop-blur-xs" />

        <div className="relative max-w-3xl w-full mx-auto px-6 text-center text-white flex flex-col items-center gap-6 animate-fade-in mt-12">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight drop-shadow-md">
            Explore Flavors
          </h1>
          <p className="text-sm sm:text-base font-medium text-zinc-300 max-w-xl leading-relaxed drop-shadow-xs -mt-2">
            Discover the organic compounds that give cocktails their unique taste profiles. Explore flavor categories, chemical metrics, and matching recipes.
          </p>

          {/* Clean Rounded Search Bar inside Hero */}
          <form onSubmit={handleSearchSubmit} className="w-full max-w-xl mt-2">
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={handleInputChange}
                placeholder="Search flavor compound (e.g. Limonene)..."
                className="w-full pl-12 pr-6 py-4 bg-white/95 dark:bg-zinc-900/90 backdrop-blur-md border border-white/20 dark:border-zinc-800/80 rounded-full text-base font-medium text-ink dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-accent-coral/40 transition-all shadow-xl"
              />
              <Search size={20} className="absolute left-4.5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
            </div>
          </form>
        </div>
      </section>

      {/* 2. RESULTS AND DISCOVER LIST */}
      <section className="max-w-6xl w-full px-6 py-12">
        <div className="flex flex-col gap-8 w-full">
          {/* Section Heading */}
          <div className="flex items-center justify-between">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-ink dark:text-zinc-100">
              Discover Flavor compounds
            </h2>
          </div>

          {/* Results Display */}
          {searchLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="glass-card p-5 flex flex-col gap-4 h-[340px] w-full rounded-[2rem]">
                  <Skeleton className="h-[140px] w-full rounded-2xl" />
                  <Skeleton className="h-6 w-3/4 mx-auto" />
                  <div className="flex gap-2 justify-center">
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>
                  <Skeleton className="h-10 w-full rounded-xl mt-auto" />
                </div>
              ))}
            </div>
          ) : searchError ? (
            <div className="py-8">
              <ErrorState message={searchError} onRetry={() => executeSearch(searchPage)} />
            </div>
          ) : searchResults.length === 0 ? (
            <div className="py-8">
              <EmptyState
                message="No compounds found"
                subMessage="Try adjusting your query in the search bar above."
              />
            </div>
          ) : (
            <div className="space-y-10">
              {/* Compounds Grid matching the mock */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {searchResults.map((compound) => {
                  const pubchemId = compound.pubchem_id;
                  const name = compound.common_name || 'Unknown Compound';
                  const weight = compound.molecular_weight || 'N/A';

                  return (
                    <div
                      key={pubchemId}
                      className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800/80 rounded-[2rem] shadow-sm hover:shadow-md hover:scale-[1.01] transition-all duration-300 flex flex-col justify-between p-5 text-center min-h-[350px]"
                    >
                      {/* Molecule Image Placeholder */}
                      <div className="w-full h-36 rounded-2xl overflow-hidden bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-3 select-none">
                        <img
                          src={publicAsset('/flavor_placeholder.jpg')}
                          alt="Molecule structure placeholder"
                          className="max-h-full max-w-full object-contain dark:invert"
                          onError={(e) => {
                            e.target.src = publicAsset('/logo.png');
                          }}
                        />
                      </div>

                      {/* Compound Name */}
                      <div className="mt-4">
                        <h3 className="text-base sm:text-lg font-bold text-ink dark:text-zinc-100 truncate px-2">
                          {name}
                        </h3>
                      </div>

                      {/* Two inline pills for Weight and PubChem ID link */}
                      <div className="flex gap-2 justify-center mt-3">
                        <span className="text-[10px] font-bold px-3 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 uppercase tracking-wider select-none">
                          Wt: {weight}
                        </span>
                        <a
                          href={`https://pubchem.ncbi.nlm.nih.gov/compound/${pubchemId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] font-bold px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-accent-coral dark:hover:text-white transition-all uppercase tracking-wider inline-flex items-center gap-1"
                        >
                          PubChem
                          <ExternalLink size={10} />
                        </a>
                      </div>

                      {/* View More Trigger Button */}
                      <div className="mt-5 w-full">
                        <button
                          type="button"
                          onClick={() => onViewFlavor && onViewFlavor(pubchemId)}
                          className="w-full py-2.5 rounded-xl bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/40 dark:hover:bg-zinc-800 border border-zinc-200/40 dark:border-zinc-700/40 text-xs font-bold text-zinc-500 dark:text-zinc-400 hover:text-accent-coral dark:hover:text-white transition-all tracking-wider"
                        >
                          View more
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* PAGINATION CONTROLS */}
              {searchTotalPages > 1 && (
                <div className="flex items-center justify-center gap-4 pt-6 border-t border-zinc-200/10 dark:border-zinc-800/20">
                  <Button
                    variant="glass"
                    disabled={searchPage === 1}
                    onClick={() => executeSearch(searchPage - 1)}
                    className="p-2 border-zinc-300/40 text-ink dark:text-zinc-300 disabled:opacity-40"
                  >
                    <ChevronLeft size={16} />
                  </Button>
                  <span className="text-xs font-bold text-ink dark:text-zinc-300 select-none">
                    Page {searchPage} of {searchTotalPages}
                  </span>
                  <Button
                    variant="glass"
                    disabled={searchPage === searchTotalPages}
                    onClick={() => executeSearch(searchPage + 1)}
                    className="p-2 border-zinc-300/40 text-ink dark:text-zinc-300 disabled:opacity-40"
                  >
                    <ChevronRight size={16} />
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 3. UNIFIED DETAILS MODAL */}
      {selectedCompound && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/50 backdrop-blur-xs animate-fade-in">
          <div className="glass-card max-w-lg w-full p-6 relative border border-white/50 dark:border-zinc-800/80 shadow-2xl flex flex-col gap-4">
            {/* Close Button */}
            <button
              type="button"
              onClick={handleCloseModal}
              className="absolute top-4 right-4 text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-all focus:outline-none"
              aria-label="Close details"
            >
              <X size={18} />
            </button>

            {/* Modal Heading */}
            <div className="space-y-1 text-left select-none">
              <span className="text-[10px] uppercase font-bold tracking-widest text-accent-coral">
                Compound Profile
              </span>
              <h3 className="text-lg font-extrabold text-ink dark:text-zinc-200">
                {selectedCompound.common_name}
              </h3>
              {/* Profile Details Tag list */}
              {selectedCompound.flavor_profile && selectedCompound.flavor_profile.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {selectedCompound.flavor_profile.map((p, idx) => (
                    <span
                      key={idx}
                      className="text-[9px] font-bold px-2 py-0.5 rounded bg-zinc-150 dark:bg-zinc-850/50 text-zinc-500 dark:text-zinc-400 uppercase tracking-wide border border-zinc-200/10 dark:border-zinc-850/50"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Navigation Tabs */}
            <div className="flex border-b border-zinc-200/10 dark:border-zinc-800/35">
              <button
                type="button"
                onClick={() => setActiveTab('cocktails')}
                className={`py-2 px-4 text-xs font-bold transition-all border-b-2 outline-none -mb-[2px] ${
                  activeTab === 'cocktails'
                    ? 'border-accent-coral text-accent-coral'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Associated Cocktails ({modalCocktails.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ingredients')}
                className={`py-2 px-4 text-xs font-bold transition-all border-b-2 outline-none -mb-[2px] ${
                  activeTab === 'ingredients'
                    ? 'border-accent-coral text-accent-coral'
                    : 'border-transparent text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Associated Ingredients ({modalIngredients.length})
              </button>
            </div>

            {/* Modal List Viewport */}
            <div className="min-h-[220px] max-h-[300px] overflow-y-auto pr-1 border border-zinc-200/10 dark:border-zinc-800/20 rounded-xl bg-zinc-100/30 dark:bg-zinc-950/20">
              {modalLoading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <RefreshCw size={24} className="text-accent-coral animate-spin" />
                  <span className="text-xs text-zinc-400">Loading details...</span>
                </div>
              ) : modalError ? (
                <div className="py-8">
                  <ErrorState message={modalError} onRetry={() => fetchCompoundDetails(selectedCompound)} />
                </div>
              ) : (activeTab === 'cocktails' ? modalCocktails : modalIngredients).length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <HelpCircle size={28} className="text-zinc-400 mb-2 animate-pulse" />
                  <span className="text-xs font-bold text-zinc-400">No associated data found</span>
                </div>
              ) : (
                <div className="divide-y divide-zinc-200/10 dark:divide-zinc-800/20">
                  {(activeTab === 'cocktails' ? modalCocktails : modalIngredients).map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="p-3 flex items-center justify-between hover:bg-zinc-100/50 dark:hover:bg-zinc-900/30 transition-all group"
                    >
                      <span className="text-xs font-bold text-ink dark:text-zinc-300 capitalize">
                        {item.name || 'Unnamed item'}
                      </span>
                      {activeTab === 'cocktails' && onShowPlaceholder && (
                        <button
                          type="button"
                          onClick={() => {
                            handleCloseModal();
                            onShowPlaceholder({
                              Cocktail_ID: item.id,
                              Cocktail_Name: item.name
                            });
                          }}
                          className="p-1 px-2.5 rounded-md hover:bg-accent-coral/10 hover:text-accent-coral text-[10px] font-bold border border-transparent hover:border-accent-coral/20 transition-all text-zinc-400 flex items-center gap-1"
                        >
                          View Recipe
                          <ArrowRight size={10} className="group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Flavors;
