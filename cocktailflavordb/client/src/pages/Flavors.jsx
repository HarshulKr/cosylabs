import React, { useCallback, useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ChevronLeft, ChevronRight, Globe, FileText, ExternalLink, RefreshCw } from 'lucide-react';
import { apiClient } from '../lib/apiClient';
import { publicAsset } from '../lib/publicAsset';
import { useSessionState } from '../hooks/useSessionState';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Skeleton from '../components/ui/Skeleton';

const TOP_COMPOUNDS = ['Limonene', 'Citral', 'Linalool', 'Eugenol', 'Alpha-Pinene'];

const getWikiUrl = (link) => {
  if (!link) return '';
  if (link.startsWith('http')) return link;
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(link)}`;
};

export function Flavors({ onViewFlavor }) {
  const navigate = useNavigate();
  // 1. Search Catalog States
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [searchPage, setSearchPage] = useState(1);
  const [searchTotalPages, setSearchTotalPages] = useState(1);
  const [searchTotalResults, setSearchTotalResults] = useState(0);

  // 2. Unified Modal States
  const [selectedCompound, setSelectedCompound] = useState(null);
  const [activeTab, setActiveTab] = useState('cocktails'); // 'cocktails' or 'ingredients'
  const [modalCocktails, setModalCocktails] = useState([]);
  const [modalIngredients, setModalIngredients] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState(null);

  // Autocomplete suggestions states
  const [suggestions, setSuggestions] = useState(TOP_COMPOUNDS);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestTimeoutRef = useRef(null);

  const searchAbortRef = useRef(null);
  const modalAbortRef = useRef(null);
  const searchContainerRef = useRef(null);

  // Close suggestions click-outside
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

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

  // Autocomplete suggestions debouncer
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSuggestions(TOP_COMPOUNDS);
      return;
    }

    if (suggestTimeoutRef.current) clearTimeout(suggestTimeoutRef.current);

    suggestTimeoutRef.current = setTimeout(() => {
      apiClient.get(`/flavors/search?q=${encodeURIComponent(trimmed)}`)
        .then(data => {
          const list = Array.isArray(data) ? data : (data.payload || data.results || data.data || []);
          const names = list.map(item => item.common_name);
          setSuggestions(names.slice(0, 5));
        })
        .catch(() => setSuggestions([]));
    }, 250);

    return () => {
      if (suggestTimeoutRef.current) clearTimeout(suggestTimeoutRef.current);
    };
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
    if (e) e.preventDefault();
    setShowSuggestions(false);
    if (searchQuery.trim()) {
      const params = new URLSearchParams({ type: 'flavor', q: searchQuery.trim() });
      navigate(`/search?${params.toString()}`);
    } else {
      executeSearch(1);
    }
  };

  // Instant search while typing
  const handleInputChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    executeSearch(1, val);
    setShowSuggestions(true);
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
          <form onSubmit={handleSearchSubmit} className="w-full max-w-xl mt-2 relative" ref={searchContainerRef}>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={handleInputChange}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setShowSuggestions(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearchSubmit(e);
                  }
                }}
                placeholder="Search flavor compound (e.g. Limonene)..."
                className="w-full pl-12 pr-6 py-4 bg-white/95 dark:bg-zinc-900/90 backdrop-blur-md border border-white/20 dark:border-zinc-800/80 rounded-full text-base font-medium text-ink dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-accent-coral/40 transition-all shadow-xl"
              />
              <Search size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />

              {/* Suggestions list dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute top-[62px] left-0 right-0 z-30 bg-white/95 dark:bg-zinc-900/95 border border-zinc-150 dark:border-zinc-800 rounded-2xl shadow-xl backdrop-blur-md overflow-hidden animate-fade-in text-left">
                  {suggestions.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchQuery(item);
                        setShowSuggestions(false);
                        const params = new URLSearchParams({ type: 'flavor', q: item });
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
            <div className="space-y-8 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {searchResults.map((compound) => {
                  const pubchemId = compound.pubchem_id;
                  const name = compound.common_name || compound.name || 'Unknown Compound';
                  const weight = compound.molecular_weight || 'N/A';

                  return (
                    <div
                      key={pubchemId}
                      role="button"
                      tabIndex={0}
                      aria-label={`View ${name} profile`}
                      onClick={() => onViewFlavor && onViewFlavor(pubchemId)}
                      onKeyDown={(e) => {
                        if ((e.key === 'Enter' || e.key === ' ') && onViewFlavor) {
                          e.preventDefault();
                          onViewFlavor(pubchemId);
                        }
                      }}
                      className="bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800/80 rounded-[2rem] shadow-sm cursor-pointer hover:shadow-xl hover:border-accent-coral/40 hover:scale-[1.015] transition-all duration-300 flex flex-col justify-between p-5 text-center min-h-[320px] focus:outline-none focus:ring-2 focus:ring-accent-coral/40"
                    >
                      {/* Molecule Image - Change 11 Actual chemical structure */}
                      <div className="w-full h-36 rounded-2xl overflow-hidden bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-3 select-none">
                        <img
                          src={`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${pubchemId}/PNG`}
                          alt={name}
                          className="max-h-full max-w-full object-contain dark:invert"
                          onError={(e) => {
                            e.target.src = publicAsset('/flavor_placeholder.jpg');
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
                          onClick={(e) => e.stopPropagation()}
                          className="text-[10px] font-bold px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-500 dark:text-zinc-400 hover:text-accent-coral dark:hover:text-white transition-all uppercase tracking-wider inline-flex items-center gap-1"
                        >
                          PubChem
                          <ExternalLink size={10} />
                        </a>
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
                  <span className="text-xs font-bold text-ink dark:text-zinc-350 select-none">
                    Page {searchPage}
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

      {/* 3. DETAILS EXPAND MODAL */}
      {selectedCompound && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/55 backdrop-blur-xs animate-fade-in select-none">
          <div className="glass-card max-w-xl w-full p-6 relative border border-white/50 dark:border-zinc-800/80 shadow-2xl flex flex-col gap-5 text-left">
            <button
              type="button"
              onClick={handleCloseModal}
              className="absolute top-4 right-4 text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-all"
              aria-label="Close details"
            >
              <ChevronLeft size={22} className="rotate-180" />
            </button>

            <div className="flex gap-4">
              <div className="w-20 h-20 bg-zinc-55 dark:bg-zinc-950 rounded-xl overflow-hidden p-1 flex items-center justify-center shrink-0 border border-zinc-200/20 shadow-inner">
                <img
                  src={`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${selectedCompound.pubchem_id}/PNG`}
                  alt=""
                  className="max-h-full max-w-full object-contain dark:invert"
                  onError={(e) => {
                    e.target.src = publicAsset('/flavor_placeholder.jpg');
                  }}
                />
              </div>

              <div className="min-w-0 flex-grow pt-1 space-y-0.5">
                <span className="text-[8px] uppercase tracking-widest font-black text-accent-coral">Flavor Profile</span>
                <h3 className="text-xl font-extrabold text-ink dark:text-zinc-200 truncate capitalize leading-tight">
                  {selectedCompound.common_name || selectedCompound.name}
                </h3>
                <div className="flex gap-2 text-[9px] font-bold text-zinc-400">
                  <span>Weight: {selectedCompound.molecular_weight || 'N/A'}</span>
                  <span>•</span>
                  <a
                    href={`https://pubchem.ncbi.nlm.nih.gov/compound/${selectedCompound.pubchem_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent-coral hover:underline inline-flex items-center gap-0.5"
                  >
                    CID: {selectedCompound.pubchem_id}
                    <ExternalLink size={8} />
                  </a>
                </div>
              </div>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-zinc-200/20 dark:border-zinc-800/40 gap-2">
              {[
                { id: 'cocktails', label: `Cocktails (${modalCocktails.length})` },
                { id: 'ingredients', label: `Ingredients (${modalIngredients.length})` }
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`pb-2 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
                    activeTab === t.id
                      ? 'border-accent-coral text-accent-coral'
                      : 'border-transparent text-zinc-400 hover:text-zinc-350'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Modal List Content */}
            <div className="max-h-60 overflow-y-auto pr-1 flex flex-col gap-2">
              {modalLoading ? (
                <div className="py-8 flex justify-center items-center gap-2 select-none">
                  <RefreshCw className="animate-spin text-accent-coral" size={16} />
                  <span className="text-xs font-bold text-zinc-550 uppercase tracking-widest">Loading pairings...</span>
                </div>
              ) : modalError ? (
                <div className="py-6 text-center text-xs font-semibold text-red-400 leading-relaxed">
                  {modalError}
                </div>
              ) : activeTab === 'cocktails' ? (
                modalCocktails.length === 0 ? (
                  <p className="py-8 text-center text-xs text-zinc-450 italic">No matching cocktail recipes contain this molecule.</p>
                ) : (
                  modalCocktails.map((c) => (
                    <div
                      key={c.Cocktail_ID}
                      className="flex justify-between items-center px-4 py-2.5 rounded-xl bg-zinc-50/50 hover:bg-zinc-100 dark:bg-zinc-900/40 dark:hover:bg-zinc-900/85 border border-zinc-250/20 dark:border-zinc-800/60 transition-all text-xs font-bold text-ink dark:text-zinc-200"
                    >
                      <span className="capitalize">{c.Cocktail_Title || c.name}</span>
                      <span className="text-[10px] text-zinc-405 dark:text-zinc-500">
                        ⭐ {parseFloat(c.Ratings || 4.5).toFixed(1)}
                      </span>
                    </div>
                  ))
                )
              ) : (
                modalIngredients.length === 0 ? (
                  <p className="py-8 text-center text-xs text-zinc-450 italic">No base ingredients contain this compound profile.</p>
                ) : (
                  modalIngredients.map((ing) => (
                    <div
                      key={ing.Ingredient_ID}
                      className="flex justify-between items-center px-4 py-2.5 rounded-xl bg-zinc-50/50 hover:bg-zinc-100 dark:bg-zinc-900/40 dark:hover:bg-zinc-900/85 border border-zinc-250/20 dark:border-zinc-800/60 transition-all text-xs font-bold text-ink dark:text-zinc-200 capitalize"
                    >
                      <span>{ing.Ingredient || ing.name}</span>
                      <span className="text-[10px] text-zinc-405 dark:text-zinc-500">
                        {ing.Generic_Name || 'Ingredient'}
                      </span>
                    </div>
                  ))
                )
              )}
            </div>

            <Button
              variant="secondary"
              onClick={handleCloseModal}
              className="py-2.5 px-6 text-xs w-full mt-2 font-bold"
            >
              Close Profile
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Flavors;
