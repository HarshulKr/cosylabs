import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, Sliders } from 'lucide-react';
import { apiClient } from '../../lib/apiClient';
import GlassCard from '../ui/GlassCard';
import Tabs from '../ui/Tabs';
import Button from '../ui/Button';
import Pill from '../ui/Pill';

const TOP_COCKTAILS = ['Old Fashioned', 'Mojito', 'Margarita', 'Martini', 'Whiskey Sour'];
const TOP_INGREDIENTS = ['lime juice', 'vodka', 'lemon juice', 'orange juice', 'gin'];
const TOP_COMPOUNDS = ['Limonene', 'Citral', 'Linalool', 'Eugenol', 'Alpha-Pinene'];

export function SearchCuration({ onShowPlaceholder, onViewFlavor }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('title');
  const [featureFlags, setFeatureFlags] = useState({ flavorCompoundSearch: false });

  // Tab 1: Title Search States
  const [titleQuery, setTitleQuery] = useState('');
  const [suggestions, setSuggestions] = useState(TOP_COCKTAILS);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suggestTimeoutRef = useRef(null);

  // Tab 2: Ingredients States
  const [usedInput, setUsedInput] = useState('');
  const [usedIngredients, setUsedIngredients] = useState([]);
  const [usedSuggestions, setUsedSuggestions] = useState(TOP_INGREDIENTS);
  const [showUsedSuggestions, setShowUsedSuggestions] = useState(false);
  const usedSuggestTimeoutRef = useRef(null);

  const [notUsedInput, setNotUsedInput] = useState('');
  const [notUsedIngredients, setNotUsedIngredients] = useState([]);
  const [notUsedSuggestions, setNotUsedSuggestions] = useState(TOP_INGREDIENTS);
  const [showNotUsedSuggestions, setShowNotUsedSuggestions] = useState(false);
  const notUsedSuggestTimeoutRef = useRef(null);

  // Tab 3: Flavor States
  const [flavorQuery, setFlavorQuery] = useState('');
  const [flavorSuggestions, setFlavorSuggestions] = useState(TOP_COMPOUNDS);
  const [showFlavorSuggestions, setShowFlavorSuggestions] = useState(false);
  const flavorSuggestTimeoutRef = useRef(null);

  // Tab 4: Nutrition States
  const [nutritionBounds, setNutritionBounds] = useState({
    Calories: { min: 0, max: 1000 },
    Carbohydrates: { min: 0, max: 200 },
    Protein: { min: 0, max: 50 },
    Fat: { min: 0, max: 50 }
  });

  const [nutritionRanges, setNutritionRanges] = useState({
    calories: { min: 0, max: 1000 },
    carbohydrates: { min: 0, max: 200 },
    protein: { min: 0, max: 50 },
    fat: { min: 0, max: 50 }
  });

  // 1. Fetch feature flags and nutrition limits on mount
  useEffect(() => {
    apiClient.get('/features')
      .then(data => setFeatureFlags(data))
      .catch(err => console.warn('Could not load feature flags:', err.message));

    apiClient.get('/meta/nutrition-ranges')
      .then(bounds => {
        if (bounds) {
          setNutritionBounds(bounds);
          setNutritionRanges({
            calories: { min: bounds.Calories?.min ?? 0, max: bounds.Calories?.max ?? 1000 },
            carbohydrates: { min: bounds.Carbohydrates?.min ?? 0, max: bounds.Carbohydrates?.max ?? 200 },
            protein: { min: bounds.Protein?.min ?? 0, max: bounds.Protein?.max ?? 50 },
            fat: { min: bounds.Fat?.min ?? 0, max: bounds.Fat?.max ?? 50 }
          });
        }
      })
      .catch(err => console.warn('Could not load nutrition metadata bounds:', err.message));
  }, []);

  // 2. Autocomplete Suggestions Debounce - Title Search
  useEffect(() => {
    if (activeTab !== 'title') return;
    const trimmed = titleQuery.trim();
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
  }, [titleQuery, activeTab]);

  // Autocomplete Suggestions Debounce - Used Ingredients
  useEffect(() => {
    if (activeTab !== 'ingredient') return;
    const trimmed = usedInput.trim();
    if (!trimmed) {
      setUsedSuggestions(TOP_INGREDIENTS);
      return;
    }

    if (usedSuggestTimeoutRef.current) clearTimeout(usedSuggestTimeoutRef.current);

    usedSuggestTimeoutRef.current = setTimeout(() => {
      apiClient.get(`/ingredients/search?q=${encodeURIComponent(trimmed)}&pageSize=5`)
        .then(data => {
          const list = data.list || data.results || data.payload || [];
          const names = list.map(item => item.Ingredient || item.name);
          setUsedSuggestions(names.slice(0, 5));
        })
        .catch(() => setUsedSuggestions([]));
    }, 250);

    return () => {
      if (usedSuggestTimeoutRef.current) clearTimeout(usedSuggestTimeoutRef.current);
    };
  }, [usedInput, activeTab]);

  // Autocomplete Suggestions Debounce - Not Used Ingredients
  useEffect(() => {
    if (activeTab !== 'ingredient') return;
    const trimmed = notUsedInput.trim();
    if (!trimmed) {
      setNotUsedSuggestions(TOP_INGREDIENTS);
      return;
    }

    if (notUsedSuggestTimeoutRef.current) clearTimeout(notUsedSuggestTimeoutRef.current);

    notUsedSuggestTimeoutRef.current = setTimeout(() => {
      apiClient.get(`/ingredients/search?q=${encodeURIComponent(trimmed)}&pageSize=5`)
        .then(data => {
          const list = data.list || data.results || data.payload || [];
          const names = list.map(item => item.Ingredient || item.name);
          setNotUsedSuggestions(names.slice(0, 5));
        })
        .catch(() => setNotUsedSuggestions([]));
    }, 250);

    return () => {
      if (notUsedSuggestTimeoutRef.current) clearTimeout(notUsedSuggestTimeoutRef.current);
    };
  }, [notUsedInput, activeTab]);

  // Autocomplete Suggestions Debounce - Compound Search
  useEffect(() => {
    if (activeTab !== 'flavor') return;
    const trimmed = flavorQuery.trim();
    if (!trimmed) {
      setFlavorSuggestions(TOP_COMPOUNDS);
      return;
    }

    if (flavorSuggestTimeoutRef.current) clearTimeout(flavorSuggestTimeoutRef.current);

    flavorSuggestTimeoutRef.current = setTimeout(() => {
      apiClient.get(`/flavors/search?q=${encodeURIComponent(trimmed)}`)
        .then(data => {
          const list = Array.isArray(data) ? data : (data.payload || data.results || data.data || []);
          const names = list.map(item => item.common_name);
          setFlavorSuggestions(names.slice(0, 5));
        })
        .catch(() => setFlavorSuggestions([]));
    }, 250);

    return () => {
      if (flavorSuggestTimeoutRef.current) clearTimeout(flavorSuggestTimeoutRef.current);
    };
  }, [flavorQuery, activeTab]);

  const tabs = [
    { id: 'title', label: 'Title Search' },
    { id: 'ingredient', label: 'By Ingredient' },
    { id: 'flavor', label: 'Flavor Compound', disabled: !featureFlags.flavorCompoundSearch },
    { id: 'nutrition', label: 'Nutritional Value' }
  ];

  // Searches run on their own /search page so results keep a shareable URL and
  // survive back-navigation from a cocktail's detail page.
  const goToResults = (params) => {
    navigate(`/search?${new URLSearchParams(params).toString()}`);
  };

  const executeSearch = (queryOverride = null) => {
    if (activeTab === 'title') {
      const q = (queryOverride !== null ? queryOverride : titleQuery).trim();
      if (!q) return;
      goToResults({ type: 'title', q });
    } else if (activeTab === 'ingredient') {
      if (usedIngredients.length === 0 && notUsedIngredients.length === 0) return;
      goToResults({
        type: 'ingredient',
        used: usedIngredients.join(','),
        notUsed: notUsedIngredients.join(',')
      });
    } else if (activeTab === 'flavor') {
      const q = (queryOverride !== null ? queryOverride : flavorQuery).trim();
      if (!q) return;
      goToResults({ type: 'flavor', q });
    } else if (activeTab === 'nutrition') {
      goToResults({
        type: 'nutrition',
        calories: `${nutritionRanges.calories.min}-${nutritionRanges.calories.max}`,
        carbohydrates: `${nutritionRanges.carbohydrates.min}-${nutritionRanges.carbohydrates.max}`,
        protein: `${nutritionRanges.protein.min}-${nutritionRanges.protein.max}`,
        fat: `${nutritionRanges.fat.min}-${nutritionRanges.fat.max}`
      });
    }
  };

  const handleSingleNutritionSearch = (field, rangeKey) => {
    const range = nutritionRanges[rangeKey];
    goToResults({
      type: 'nutrition-field',
      field,
      min: range.min,
      max: range.max
    });
  };

  const addUsedIngredient = (nameToUse = null) => {
    const val = (nameToUse || usedInput).trim();
    if (val && !usedIngredients.includes(val)) {
      setUsedIngredients([...usedIngredients, val]);
      setUsedInput('');
      setShowUsedSuggestions(false);
    }
  };

  const addNotUsedIngredient = (nameToUse = null) => {
    const val = (nameToUse || notUsedInput).trim();
    if (val && !notUsedIngredients.includes(val)) {
      setNotUsedIngredients([...notUsedIngredients, val]);
      setNotUsedInput('');
      setShowNotUsedSuggestions(false);
    }
  };

  return (
    <section className="py-12 w-full max-w-6xl mx-auto px-6" id="search-curation">
      <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-ink dark:text-zinc-100 mb-2 text-center select-none">
        Search Through Our Curation
      </h2>
      <p className="text-sm text-ink-muted dark:text-zinc-400 mb-8 leading-relaxed max-w-lg mx-auto text-center select-none">
        Filter cocktails by ingredients, nutritional profiles, and chemical flavor matches.
      </p>

      <GlassCard className="p-5 md:p-7 border border-white/50 dark:border-zinc-800/80 mb-10">
        <Tabs
          tabs={tabs}
          activeTab={activeTab}
          onChange={(tab) => setActiveTab(tab)}
          className="mb-6 md:justify-center"
        />

        <div className="md:min-h-[200px]">
          {/* Tab Panel 1: Title Search */}
          {activeTab === 'title' && (
            <div className="space-y-4 animate-fade-in relative">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="flex-grow relative">
                  <input
                    type="text"
                    placeholder="e.g. Blueberry Tea"
                    value={titleQuery}
                    onChange={(e) => {
                      setTitleQuery(e.target.value);
                      setShowSuggestions(true);
                      setSearched(false);
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    onBlur={() => setShowSuggestions(false)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        executeSearch();
                        setShowSuggestions(false);
                      }
                    }}
                    className="w-full px-5 py-3 rounded-2xl bg-white/50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700/60 focus:outline-none focus:ring-2 focus:ring-accent-coral/30 text-sm font-medium text-ink dark:text-zinc-200"
                  />

                  {showSuggestions && suggestions.length > 0 && (
                    <div className="absolute top-[52px] left-0 right-0 z-30 bg-white/95 dark:bg-zinc-900/95 border border-zinc-100 dark:border-zinc-800 rounded-2xl shadow-xl backdrop-blur-md overflow-hidden animate-fade-in">
                      {suggestions.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setTitleQuery(item);
                            setShowSuggestions(false);
                            executeSearch(item);
                          }}
                          className="w-full text-left px-5 py-3 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-ink-muted hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200 transition-all select-none"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <Button variant="primary" onClick={() => executeSearch()} className="px-8 py-3 shrink-0">
                  <Search size={16} />
                  Search Title
                </Button>
              </div>
            </div>
          )}

          {/* Tab Panel 2: Ingredient Tag Search */}
          {activeTab === 'ingredient' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Ingredient Used input */}
                <div className="space-y-2 relative">
                  <label className="text-[10px] uppercase tracking-widest font-extrabold text-ink-muted dark:text-zinc-500 block">
                    Ingredients Used
                  </label>
                  <div className="flex gap-2">
                    <div className="flex-grow relative">
                      <input
                        type="text"
                        placeholder="e.g. Vodka (press Enter)"
                        value={usedInput}
                        onChange={(e) => {
                          setUsedInput(e.target.value);
                          setShowUsedSuggestions(true);
                        }}
                        onFocus={() => setShowUsedSuggestions(true)}
                        onBlur={() => setShowUsedSuggestions(false)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            addUsedIngredient();
                          }
                        }}
                        className="w-full px-4 py-2 text-xs rounded-xl bg-white/50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700/60 focus:outline-none focus:ring-2 focus:ring-accent-coral/30 font-medium text-ink dark:text-zinc-200"
                      />

                      {showUsedSuggestions && usedSuggestions.length > 0 && (
                        <div className="absolute top-[38px] left-0 right-0 z-35 bg-white/95 dark:bg-zinc-900/95 border border-zinc-150 dark:border-zinc-800 rounded-xl shadow-lg backdrop-blur-md overflow-hidden animate-fade-in">
                          {usedSuggestions.map((item, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                addUsedIngredient(item);
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-zinc-150 dark:hover:bg-zinc-800 text-[11px] font-semibold text-ink-muted hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200 transition-all select-none"
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <Button variant="secondary" onClick={() => addUsedIngredient()} className="py-2 px-4 text-xs shrink-0">
                      Add
                    </Button>
                  </div>
                  <div className="flex gap-1.5 flex-wrap pt-2">
                    {usedIngredients.map((ing) => (
                      <Pill key={ing} active className="flex items-center gap-1">
                        <span>{ing}</span>
                        <X
                          size={12}
                          className="cursor-pointer hover:scale-110"
                          onClick={() => setUsedIngredients(usedIngredients.filter((i) => i !== ing))}
                        />
                      </Pill>
                    ))}
                    {usedIngredients.length === 0 && (
                      <span className="text-[10px] text-zinc-400 italic">No inclusions specified.</span>
                    )}
                  </div>
                </div>

                {/* Ingredient Not Used input */}
                <div className="space-y-2 relative">
                  <label className="text-[10px] uppercase tracking-widest font-extrabold text-ink-muted dark:text-zinc-500 block">
                    Ingredients Not Used
                  </label>
                  <div className="flex gap-2">
                    <div className="flex-grow relative">
                      <input
                        type="text"
                        placeholder="e.g. Gin (press Enter)"
                        value={notUsedInput}
                        onChange={(e) => {
                          setNotUsedInput(e.target.value);
                          setShowNotUsedSuggestions(true);
                        }}
                        onFocus={() => setShowNotUsedSuggestions(true)}
                        onBlur={() => setShowNotUsedSuggestions(false)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            addNotUsedIngredient();
                          }
                        }}
                        className="w-full px-4 py-2 text-xs rounded-xl bg-white/50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700/60 focus:outline-none focus:ring-2 focus:ring-accent-coral/30 font-medium text-ink dark:text-zinc-200"
                      />

                      {showNotUsedSuggestions && notUsedSuggestions.length > 0 && (
                        <div className="absolute top-[38px] left-0 right-0 z-35 bg-white/95 dark:bg-zinc-900/95 border border-zinc-150 dark:border-zinc-800 rounded-xl shadow-lg backdrop-blur-md overflow-hidden animate-fade-in">
                          {notUsedSuggestions.map((item, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                addNotUsedIngredient(item);
                              }}
                              className="w-full text-left px-4 py-2 hover:bg-zinc-150 dark:hover:bg-zinc-800 text-[11px] font-semibold text-ink-muted hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200 transition-all select-none"
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <Button variant="secondary" onClick={() => addNotUsedIngredient()} className="py-2 px-4 text-xs shrink-0">
                      Add
                    </Button>
                  </div>
                  <div className="flex gap-1.5 flex-wrap pt-2">
                    {notUsedIngredients.map((ing) => (
                      <Pill key={ing} className="bg-zinc-200 dark:bg-zinc-800 flex items-center gap-1">
                        <span>{ing}</span>
                        <X
                          size={12}
                          className="cursor-pointer hover:scale-110"
                          onClick={() => setNotUsedIngredients(notUsedIngredients.filter((i) => i !== ing))}
                        />
                      </Pill>
                    ))}
                    {notUsedIngredients.length === 0 && (
                      <span className="text-[10px] text-zinc-400 italic">No exclusions specified.</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-zinc-200/25">
                <Button variant="primary" onClick={() => executeSearch()} className="px-8 py-3">
                  <Search size={16} />
                  Search Ingredients
                </Button>
              </div>
            </div>
          )}

          {/* Tab Panel 3: Flavor Compound Search */}
          {activeTab === 'flavor' && (
            <div className="space-y-4 animate-fade-in relative">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="flex-grow relative">
                  <input
                    type="text"
                    placeholder="e.g. Limonene"
                    value={flavorQuery}
                    onChange={(e) => {
                      setFlavorQuery(e.target.value);
                      setShowFlavorSuggestions(true);
                    }}
                    onFocus={() => setShowFlavorSuggestions(true)}
                    onBlur={() => setShowFlavorSuggestions(false)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        executeSearch();
                        setShowFlavorSuggestions(false);
                      }
                    }}
                    className="w-full px-5 py-3 rounded-2xl bg-white/50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700/60 focus:outline-none focus:ring-2 focus:ring-accent-coral/30 text-sm font-medium text-ink dark:text-zinc-200"
                  />

                  {showFlavorSuggestions && flavorSuggestions.length > 0 && (
                    <div className="absolute top-[52px] left-0 right-0 z-30 bg-white/95 dark:bg-zinc-900/95 border border-zinc-100 dark:border-zinc-800 rounded-2xl shadow-xl backdrop-blur-md overflow-hidden animate-fade-in">
                      {flavorSuggestions.map((item, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setFlavorQuery(item);
                            setShowFlavorSuggestions(false);
                            executeSearch(item);
                          }}
                          className="w-full text-left px-5 py-3 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-ink-muted hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200 transition-all select-none"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <Button variant="primary" onClick={() => executeSearch()} className="px-8 py-3 shrink-0">
                  <Search size={16} />
                  Search Compounds
                </Button>
              </div>
            </div>
          )}

          {/* Tab Panel 4: Nutritional Values */}
          {activeTab === 'nutrition' && (
            <div className="space-y-8 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
                {[
                  { label: 'Energy (kcal)', key: 'calories', field: 'Calories' },
                  { label: 'Carbohydrates (g)', key: 'carbohydrates', field: 'Carbohydrates' },
                  { label: 'Protein (g)', key: 'protein', field: 'Protein' },
                  { label: 'Fat (g)', key: 'fat', field: 'Fat' }
                ].map((item) => {
                  const bounds = nutritionBounds[item.field] || { min: 0, max: 200 };
                  const range = nutritionRanges[item.key];
                  return (
                    <div key={item.key} className="space-y-2 p-4 rounded-2xl bg-white/30 dark:bg-zinc-800/20 border border-white/40 dark:border-zinc-800/40">
                      <div className="flex justify-between items-center select-none">
                        <span className="text-xs font-bold text-ink dark:text-zinc-200">{item.label}</span>
                        <button
                          type="button"
                          onClick={() => handleSingleNutritionSearch(item.field, item.key)}
                          className="text-[10px] font-bold text-accent-coral hover:underline focus:outline-none uppercase tracking-wider"
                        >
                          Search {item.field}
                        </button>
                      </div>

                      <div className="flex items-center gap-4 pt-1">
                        {/* Min Slider */}
                        <div className="flex-1 flex flex-col gap-0.5">
                          <span className="text-[9px] text-ink-muted dark:text-zinc-500 font-bold">Min: {range.min}</span>
                          <input
                            type="range"
                            min={bounds.min}
                            max={bounds.max}
                            value={range.min}
                            onChange={(e) => {
                              const val = Math.min(Number(e.target.value), range.max);
                              setNutritionRanges({
                                ...nutritionRanges,
                                [item.key]: { ...range, min: val }
                              });
                            }}
                            className="w-full accent-accent-coral h-1 rounded-lg bg-zinc-200 dark:bg-zinc-800"
                          />
                        </div>

                        {/* Max Slider */}
                        <div className="flex-1 flex flex-col gap-0.5">
                          <span className="text-[9px] text-ink-muted dark:text-zinc-500 font-bold">Max: {range.max}</span>
                          <input
                            type="range"
                            min={bounds.min}
                            max={bounds.max}
                            value={range.max}
                            onChange={(e) => {
                              const val = Math.max(Number(e.target.value), range.min);
                              setNutritionRanges({
                                ...nutritionRanges,
                                [item.key]: { ...range, max: val }
                              });
                            }}
                            className="w-full accent-accent-coral h-1 rounded-lg bg-zinc-200 dark:bg-zinc-800"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end pt-2 border-t border-zinc-200/25">
                <Button variant="primary" onClick={() => executeSearch()} className="px-8 py-3">
                  <Sliders size={16} />
                  Search All Fields
                </Button>
              </div>
            </div>
          )}
        </div>
      </GlassCard>

    </section>
  );
}

export default SearchCuration;
