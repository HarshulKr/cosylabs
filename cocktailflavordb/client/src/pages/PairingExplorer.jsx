import React, { useCallback, useState, useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Search, Sparkles, HelpCircle, X, Check, FileText } from 'lucide-react';
import { apiClient, getImageUrl } from '../lib/apiClient';
import { publicAsset } from '../lib/publicAsset';
import { useSessionState } from '../hooks/useSessionState';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';

// Default entities
const DEFAULT_COCKTAIL = { Cocktail_ID: 100045, title: 'Old Fashioned', name: 'Old Fashioned', Cocktail_Title: 'Old Fashioned', Categories: 'Classic', Ratings: 4.6, Votes: 1200 };
const DEFAULT_INGREDIENT = { Ingredient_ID: 53, Ingredient: 'mint leaves', Generic_Name: 'Herb', Wikipedia_Img_Link: '' };

const TOP_COCKTAILS = [
  { Cocktail_ID: 100045, title: 'Old Fashioned', name: 'Old Fashioned', Cocktail_Title: 'Old Fashioned', Categories: 'Classic', Ratings: 4.6, Votes: 1200 },
  { Cocktail_ID: 100003, title: 'Mojito', name: 'Mojito', Cocktail_Title: 'Mojito', Categories: 'Classic', Ratings: 4.7, Votes: 850 },
  { Cocktail_ID: 100010, title: 'Margarita', name: 'Margarita', Cocktail_Title: 'Margarita', Categories: 'Classic', Ratings: 4.5, Votes: 900 },
  { Cocktail_ID: 100021, title: 'Martini', name: 'Martini', Cocktail_Title: 'Martini', Categories: 'Classic', Ratings: 4.4, Votes: 700 },
  { Cocktail_ID: 100035, title: 'Whiskey Sour', name: 'Whiskey Sour', Cocktail_Title: 'Whiskey Sour', Categories: 'Classic', Ratings: 4.6, Votes: 650 }
];

const TOP_INGREDIENTS = [
  { Ingredient_ID: 0, Ingredient: 'lime juice', Generic_Name: 'Lime', Wikipedia_Img_Link: '' },
  { Ingredient_ID: 1, Ingredient: 'vodka', Generic_Name: 'Vodka', Wikipedia_Img_Link: '' },
  { Ingredient_ID: 2, Ingredient: 'lemon juice', Generic_Name: 'Lemon', Wikipedia_Img_Link: '' },
  { Ingredient_ID: 3, Ingredient: 'orange juice', Generic_Name: 'Orange Juice', Wikipedia_Img_Link: '' },
  { Ingredient_ID: 4, Ingredient: 'gin', Generic_Name: 'Gin', Wikipedia_Img_Link: '' }
];

const getWikiUrl = (link) => {
  if (!link) return '';
  if (link.startsWith('http')) return link;
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(link)}`;
};

const isBadCocktailImage = (url) => {
  if (!url || typeof url !== 'string') return true;
  const lower = url.toLowerCase();
  return lower.includes('socialandcocktail') || lower.includes('social_and_cocktail') || lower.includes('social-and-cocktail') || lower.includes('placeholder');
};

const getCocktailImage = (cocktail) => {
  if (!cocktail) return publicAsset('/cocktails_background.webp');
  const image = cocktail.image || cocktail.Image_URL || cocktail.image_url;
  if (image && !isBadCocktailImage(image)) return image;
  const imageId = cocktail.Image_ID || cocktail.image_id || cocktail.imageId;
  if (imageId && !isBadCocktailImage(imageId)) {
    const url = getImageUrl(imageId);
    if (!isBadCocktailImage(url)) return url;
  }
  const id = cocktail.Cocktail_ID || cocktail.id;
  if (id && id >= 100000 && id < 110000) {
    const url = getImageUrl(`allrecipes_${id - 100000}`);
    if (!isBadCocktailImage(url)) return url;
  }
  return publicAsset('/cocktails_background.webp');
};

const getIngredientImage = (ing) => {
  if (!ing) return publicAsset('/inplace.png');
  if (ing.image) return ing.image;
  const wikiImg = ing.Wikipedia_Img_Link || ing.wikipedia_img_link;
  if (wikiImg) return wikiImg;
  
  const id = Number(ing.Ingredient_ID || ing.id);
  if (id === 0) return 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8b/Lime_Blossom.jpg/220px-Lime_Blossom.jpg';
  if (id === 2) return 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/P1030323.JPG/250px-P1030323.JPG';
  if (id === 3) return 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/Orange_juice_1_edit1.jpg/220px-Orange_juice_1_edit1.jpg';
  if (id === 4) return 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/DecaturGins.jpg/250px-DecaturGins.jpg';
  if (id === 12) return 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/Mentha_arvensis_2017-09-04_1226.jpg/250px-Mentha_arvensis_2017-09-04_1226.jpg';
  if (id === 53) return 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Mentha_spicata-IMG_6186.jpg/500px-Mentha_spicata-IMG_6186.jpg';
  
  return publicAsset('/inplace.png');
};

const parseMatchScore = (cocktail) => {
  if (!cocktail) return 65;
  if (cocktail.match) return cocktail.match;
  const reason = (cocktail.reason || '').toLowerCase();
  if (reason.includes('5 shared')) return 96;
  if (reason.includes('4 shared')) return 92;
  if (reason.includes('3 shared')) return 88;
  if (reason.includes('2 shared')) return 82;
  if (reason.includes('1 shared')) return 72;
  if (reason.includes('same category')) return 78;
  if (reason.includes('similar calorie')) return 70;
  return 65;
};

// A raw shared-ingredient count isn't a percentage — 1 shared ingredient out
// of a 2-ingredient cocktail is a much stronger match than 1 shared out of
// 12, but a flat count treats them the same (and can't distinguish "0
// shared" from "some shared" without an arbitrary floor). Use the same Dice
// coefficient the rest of the app already uses for ingredient/flavor
// similarity (see ingredients.js pairings, network.js similar-ingredients):
// 2 * shared / (totalA + totalB), which is proportional and naturally 0 when
// there's no real overlap.
const diceMatchScore = (sharedCount, totalA, totalB) => {
  if (!totalA || !totalB) return 0;
  return Math.min(100, Math.round(((2 * sharedCount) / (totalA + totalB)) * 100));
};

// Transitional fallback for the moment right after this scoring change ships:
// a browser session that already has a cached shared-ingredient list (from
// before ingredient totals were tracked) can compute this before totals are
// available. It's a coarser, non-proportional estimate — used only until the
// next fetchRelatedCocktails run fills in real totals.
const scoreForSharedCount = (count) => {
  if (count >= 5) return 96;
  if (count === 4) return 92;
  if (count === 3) return 88;
  if (count === 2) return 82;
  if (count === 1) return 72;
  return 0;
};

// Circular Match score gauge component
function MatchGauge({ score }) {
  const radius = 22;
  const strokeWidth = 4.5;
  const circ = 2 * Math.PI * radius;
  const strokeDashoffset = circ - (score / 100) * circ;
  
  return (
    <div className="relative w-16 h-16 flex items-center justify-center shrink-0 select-none">
      <svg className="w-full h-full -rotate-90">
        <circle
          cx="32"
          cy="32"
          r={radius}
          stroke="currentColor"
          className="text-zinc-200 dark:text-zinc-800"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          stroke="#ef4444"
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circ}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-xs font-black text-ink dark:text-zinc-100 leading-none">{score}%</p>
        <p className="text-[6px] font-black uppercase tracking-wider text-ink-muted dark:text-zinc-500 leading-none mt-0.5">Match</p>
      </div>
    </div>
  );
}

export function PairingExplorer({ initialTab = 'cocktail', onBack, onViewCocktail, onViewFlavor, onViewIngredient }) {
  const [activeTab, setActiveTab] = useSessionState('pairing_activeTab', initialTab);
  const [showHelp, setShowHelp] = useState(false);

  // The URL (?tab=) wins over the remembered tab when arriving on the page
  useEffect(() => {
    setActiveTab(initialTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // COCKTAIL EXPLORER STATES
  const [cocktailQuery, setCocktailQuery] = useState('');
  const [cocktailSuggestions, setCocktailSuggestions] = useState(TOP_COCKTAILS);
  const [showCocktailSuggestions, setShowCocktailSuggestions] = useState(false);
  const [selectedCocktail, setSelectedCocktail] = useSessionState('pairing_selectedCocktail', DEFAULT_COCKTAIL);
  const [relatedCocktails, setRelatedCocktails] = useSessionState('pairing_relatedCocktails', []);
  const [cocktailLoading, setCocktailLoading] = useState(false);
  const [sharedIngredientsList, setSharedIngredientsList] = useSessionState('pairing_sharedIngredientsList', {});
  const [ingredientCounts, setIngredientCounts] = useSessionState('pairing_ingredientCounts', {});

  // INGREDIENT EXPLORER STATES
  const [ingredientQuery, setIngredientQuery] = useState('');
  const [ingredientSuggestions, setIngredientSuggestions] = useState(TOP_INGREDIENTS);
  const [showIngredientSuggestions, setShowIngredientSuggestions] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useSessionState('pairing_selectedIngredient', DEFAULT_INGREDIENT);
  const [relatedIngredients, setRelatedIngredients] = useSessionState('pairing_relatedIngredients', []);
  const [ingredientLoading, setIngredientLoading] = useState(false);

  // Scroll preservation
  useEffect(() => {
    const handleScroll = () => {
      sessionStorage.setItem('pairing_scroll', window.scrollY.toString());
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const savedScroll = sessionStorage.getItem('pairing_scroll');
    if (savedScroll && !cocktailLoading && !ingredientLoading) {
      const y = parseInt(savedScroll, 10);
      const timer = setTimeout(() => {
        window.scrollTo(0, y);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [cocktailLoading, ingredientLoading]);

  // --- 1. FETCH RELATED COCKTAILS ---
  const fetchRelatedCocktails = async (cocktail) => {
    const id = cocktail.Cocktail_ID || cocktail.id;
    if (!id) return;
    
    setCocktailLoading(true);
    try {
      const res = await apiClient.get(`/cocktails/${id}/related?limit=6`);
      const list = res || [];
      setRelatedCocktails(list);

      const title = cocktail.Cocktail_Title || cocktail.title || cocktail.name;
      const baseDetails = await apiClient.get('/cocktails/detail', { params: { id, title } });
      const baseIngs = baseDetails?.ingredients || [];
      const baseNames = Array.from(new Set(baseIngs.map(ing => (ing.Ingredient || ing.name || '').toLowerCase().trim())));

      const sharedMapping = {};
      const countMapping = { [id]: baseNames.length };
      for (const item of list) {
        const itemTitle = item.Cocktail_Title || item.title || item.name;
        try {
          const details = await apiClient.get('/cocktails/detail', { params: { id: item.Cocktail_ID, title: itemTitle } });
          const itemIngs = details?.ingredients || [];
          const itemNames = new Set(itemIngs.map(ing => (ing.Ingredient || ing.name || '').toLowerCase().trim()));
          const matched = Array.from(new Set(
            itemIngs.filter(ing => baseNames.includes((ing.Ingredient || ing.name || '').toLowerCase().trim()))
              .map(ing => ing.Ingredient || ing.name)
          ));
          sharedMapping[item.Cocktail_ID] = matched;
          countMapping[item.Cocktail_ID] = itemNames.size;
        } catch (e) {
          sharedMapping[item.Cocktail_ID] = [];
        }
      }
      setSharedIngredientsList(sharedMapping);
      setIngredientCounts(countMapping);
    } catch (err) {
      console.error('Failed to fetch related cocktails:', err);
    } finally {
      setCocktailLoading(false);
    }
  };

  // --- 2. FETCH INGREDIENT PAIRINGS ---
  const fetchIngredientPairings = async (ingredient) => {
    const id = ingredient.Ingredient_ID || ingredient.id;
    if (id === undefined) return;
    
    setIngredientLoading(true);
    try {
      const res = await apiClient.get(`/ingredients/${id}`);
      const info = res || {};
      setSelectedIngredient(info.ingredient || ingredient);
      setRelatedIngredients(info.pairings || []);
    } catch (err) {
      console.error('Failed to fetch ingredient pairings:', err);
    } finally {
      setIngredientLoading(false);
    }
  };

  // Initial loads
  useEffect(() => {
    if (selectedCocktail && (!relatedCocktails || relatedCocktails.length === 0)) {
      fetchRelatedCocktails(selectedCocktail);
    }
  }, []);

  useEffect(() => {
    if (selectedIngredient && (!relatedIngredients || relatedIngredients.length === 0)) {
      fetchIngredientPairings(selectedIngredient);
    }
  }, []);

  // --- AUTOCOMPLETE COCKTAIL ---
  useEffect(() => {
    const trimmed = cocktailQuery.trim();
    if (!trimmed) {
      setCocktailSuggestions(TOP_COCKTAILS);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      try {
        const res = await apiClient.get(`/cocktails/catalog?q=${encodeURIComponent(trimmed)}&pageSize=5`);
        const list = res.list || res.results || res.payload || res.data || [];
        setCocktailSuggestions(list);
      } catch (e) {
        console.error(e);
      }
    }, 250);
    return () => clearTimeout(delayDebounce);
  }, [cocktailQuery]);

  // --- AUTOCOMPLETE INGREDIENT ---
  useEffect(() => {
    const trimmed = ingredientQuery.trim();
    if (!trimmed) {
      setIngredientSuggestions(TOP_INGREDIENTS);
      return;
    }
    const delayDebounce = setTimeout(async () => {
      try {
        const res = await apiClient.get(`/ingredients/search?q=${encodeURIComponent(trimmed)}&pageSize=5`);
        const list = res.list || res.results || res.payload || res.data || [];
        setIngredientSuggestions(list);
      } catch (e) {
        console.error(e);
      }
    }, 250);
    return () => clearTimeout(delayDebounce);
  }, [ingredientQuery]);

  // Score off the actual deduped shared-ingredient set whenever we have one:
  // a proportional Dice score once we know both cocktails' ingredient totals,
  // the coarser count-based tiers if only the shared set is known (a session
  // cached before totals were tracked), and the upstream reason text only
  // when we have no locally-computed data at all yet.
  const matchScoreFor = (item) => {
    const shared = sharedIngredientsList[item.Cocktail_ID];
    if (shared === undefined) return parseMatchScore(item);

    const baseId = selectedCocktail?.Cocktail_ID ?? selectedCocktail?.id;
    const totalA = ingredientCounts[baseId];
    const totalB = ingredientCounts[item.Cocktail_ID];
    if (totalA && totalB) return diceMatchScore(shared.length, totalA, totalB);

    return scoreForSharedCount(shared.length);
  };

  // Best matches calculation helper
  const bestCocktailMatch = relatedCocktails.length > 0 ? matchScoreFor(relatedCocktails[0]) : 100;
  const bestIngredientMatch = relatedIngredients.length > 0 ? relatedIngredients[0].match : 100;

  return (
    <div className="w-full pt-20 pb-16 animate-fade-in flex flex-col min-h-screen text-left">
      
      {/* HEADER SECTION */}
      <section className="max-w-6xl w-full mx-auto px-6 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 select-none">
        <div className="space-y-1">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-colors mb-2"
          >
            <ArrowLeft size={12} />
            Back
          </button>
          <h1 className="text-3xl md:text-4xl font-extrabold text-ink dark:text-zinc-100 flex items-center gap-2">
            <Sparkles className="text-accent-coral" size={26} />
            Pairing Explorer
          </h1>
          <p className="text-xs text-ink-muted dark:text-zinc-400 font-medium">
            Discover meaningful connections through shared ingredients and flavor compounds.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Switch between the cocktail and ingredient pairing views */}
          <div className="flex bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800 p-1 rounded-xl select-none">
            <button
              type="button"
              aria-pressed={activeTab === 'cocktail'}
              onClick={() => switchTab('cocktail')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'cocktail'
                  ? 'bg-white dark:bg-zinc-800 shadow text-accent-coral'
                  : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
              }`}
            >
              Cocktails
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'ingredient'}
              onClick={() => switchTab('ingredient')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'ingredient'
                  ? 'bg-white dark:bg-zinc-800 shadow text-accent-coral'
                  : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'
              }`}
            >
              Ingredients
            </button>
          </div>

          <Button
            variant="glass"
            onClick={() => setShowHelp(true)}
            className="py-1.5 px-4 text-xs font-extrabold uppercase tracking-widest border border-white/60 dark:border-zinc-800/80 bg-white/50 dark:bg-zinc-900/60"
          >
            <HelpCircle size={14} />
            How it works
          </Button>
        </div>
      </section>

      {/* MAIN LAYOUT: one pairing view at a time, chosen by the switcher above */}
      <section className="max-w-6xl w-full mx-auto px-6">

        {/* ======================================================== */}
        {/* COCKTAIL PAIRINGS VIEW */}
        {/* ======================================================== */}
        <div className={`space-y-6 animate-fade-in ${activeTab === 'cocktail' ? 'block' : 'hidden'}`}>
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-ink dark:text-zinc-100 flex items-center gap-1.5 select-none">
              Cocktail Pairings
            </h2>
            <p className="text-[11px] text-ink-muted dark:text-zinc-400 select-none">
              Find cocktails with similar ingredients
            </p>
          </div>

          {/* Autocomplete Search input */}
          <div className="relative">
            <div className="relative w-full">
              <Search className="absolute left-4 top-3 text-ink-muted dark:text-zinc-500" size={16} />
              <input
                type="text"
                placeholder="Search for a cocktail..."
                value={cocktailQuery}
                onChange={(e) => {
                  setCocktailQuery(e.target.value);
                  setShowCocktailSuggestions(true);
                }}
                onFocus={() => setShowCocktailSuggestions(true)}
                onBlur={() => setShowCocktailSuggestions(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (cocktailSuggestions.length > 0) {
                      const first = cocktailSuggestions[0];
                      setSelectedCocktail(first);
                      setCocktailQuery('');
                      setShowCocktailSuggestions(false);
                      fetchRelatedCocktails(first);
                    }
                  }
                }}
                className="w-full pl-11 pr-10 py-3 rounded-2xl bg-white/55 dark:bg-zinc-900/60 border border-white/60 dark:border-zinc-800/80 text-xs font-bold text-ink dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:border-accent-coral/50 transition-all shadow-inner"
              />
              {cocktailQuery && (
                <button
                  type="button"
                  onClick={() => setCocktailQuery('')}
                  className="absolute right-4 top-3.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Autocomplete Suggestions list */}
            {showCocktailSuggestions && cocktailSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 z-30 max-h-56 overflow-y-auto rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800 shadow-2xl p-1.5 flex flex-col gap-0.5">
                {cocktailSuggestions.map((item) => {
                  const id = item.Cocktail_ID || item.id;
                  const title = item.Cocktail_Title || item.name || item.title;
                  return (
                    <button
                      key={id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSelectedCocktail(item);
                        setCocktailQuery('');
                        setShowCocktailSuggestions(false);
                        fetchRelatedCocktails(item);
                      }}
                      className="w-full text-left px-4 py-2.5 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-850 text-xs font-bold text-ink dark:text-zinc-300 transition-colors flex justify-between items-center select-none"
                    >
                      <span>{title}</span>
                      <ArrowRight size={11} className="text-zinc-400" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Cocktail Card */}
          <GlassCard className="p-5 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] flex flex-col sm:flex-row items-center gap-5 shadow-xl relative overflow-hidden">
            <div className="w-full sm:w-28 h-28 rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-950 relative shadow-inner select-none border border-zinc-200/20 dark:border-zinc-800/40 shrink-0">
              <img
                src={getCocktailImage(selectedCocktail)}
                alt={selectedCocktail?.Cocktail_Title || selectedCocktail?.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = publicAsset('/cocktails_background.webp');
                }}
              />
            </div>

            <div className="flex-grow space-y-2 text-center sm:text-left">
              <span className="text-[8px] uppercase tracking-widest font-extrabold text-accent-coral">Selected Cocktail</span>
              <h3 className="text-xl font-extrabold text-ink dark:text-zinc-100 leading-tight truncate">
                {selectedCocktail?.Cocktail_Title || selectedCocktail?.title || selectedCocktail?.name}
              </h3>
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap text-[10px] font-bold text-zinc-400">
                <span>{selectedCocktail?.Categories || selectedCocktail?.category || 'Cocktail'}</span>
                <span>•</span>
                <span>⭐ {parseFloat(selectedCocktail?.Ratings || selectedCocktail?.rating || 4.5).toFixed(1)} ({selectedCocktail?.Votes || '120'} votes)</span>
              </div>
            </div>

            <MatchGauge score={bestCocktailMatch} />
          </GlassCard>

          {/* Related Cocktails loop */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500">
              Very Similar Cocktails
            </h3>

            {cocktailLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-44 bg-zinc-200/50 dark:bg-zinc-900/40 border border-zinc-350/10 rounded-[2rem] animate-pulse" />
                ))}
              </div>
            ) : relatedCocktails.length === 0 ? (
              <div className="rounded-[2rem] p-12 border border-zinc-200/50 dark:border-zinc-800/40 bg-white/20 dark:bg-zinc-900/20 text-center text-xs text-zinc-400 italic">
                No similar cocktails found. Try selecting another cocktail!
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {relatedCocktails.map((item) => {
                  const score = matchScoreFor(item);
                  const title = item.Cocktail_Title || item.name || item.title;
                  const sharedList = sharedIngredientsList[item.Cocktail_ID] || [];

                  return (
                    <GlassCard
                      key={item.Cocktail_ID}
                      className="p-4 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] flex flex-col justify-between hover:border-accent-coral/30 hover:scale-[1.01] transition-all duration-300 min-h-[220px]"
                    >
                      <div className="space-y-3.5">
                        <div className="flex gap-3">
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-950 select-none shadow-inner border border-zinc-100 dark:border-zinc-800/40 shrink-0">
                            <img
                              src={getCocktailImage(item)}
                              alt={title}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = publicAsset('/cocktails_background.webp');
                              }}
                            />
                          </div>

                          <div className="min-w-0 flex-grow text-left space-y-0.5">
                            <h4 className="text-xs font-black text-ink dark:text-zinc-200 truncate capitalize leading-tight">
                              {title}
                            </h4>
                            <p className="text-[8px] uppercase tracking-wider font-extrabold text-ink-muted dark:text-zinc-500 truncate">
                              {item.Categories || 'Cocktail'}
                            </p>
                            <div className="flex items-center gap-1.5 text-[9px] font-bold text-zinc-500 mt-1">
                              <span>⭐ {parseFloat(item.Ratings || 4.5).toFixed(1)}</span>
                              <span>•</span>
                              <span className="text-accent-coral font-black">{score}% Match</span>
                            </div>
                          </div>
                        </div>

                        {/* Shared Ingredients list */}
                        {sharedList.length > 0 && (
                          <div className="space-y-1.5 text-left border-t border-zinc-250/20 dark:border-zinc-800/50 pt-2 pb-1">
                            <p className="text-[9px] uppercase tracking-widest font-extrabold text-ink-muted dark:text-zinc-500">
                              Shared Ingredients ({sharedList.length})
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {sharedList.map((ing, idx) => (
                                <span
                                  key={idx}
                                  className="text-[7.5px] font-black px-1.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800/60 text-zinc-500 dark:text-zinc-400 capitalize border border-zinc-200/50 dark:border-zinc-700/10 truncate max-w-[120px]"
                                >
                                  {ing}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => onViewCocktail(item)}
                        className="w-full py-2 mt-2 rounded-xl bg-white/50 hover:bg-accent-coral hover:text-white dark:bg-zinc-800/50 dark:hover:bg-accent-coral text-[9px] font-bold uppercase tracking-wider text-ink dark:text-zinc-300 transition-all duration-300 flex items-center justify-center gap-1 border border-zinc-200/10"
                      >
                        <span>View Recipe</span>
                        <ArrowRight size={10} />
                      </button>
                    </GlassCard>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ======================================================== */}
        {/* INGREDIENT PAIRINGS VIEW */}
        {/* ======================================================== */}
        <div className={`space-y-6 animate-fade-in ${activeTab === 'ingredient' ? 'block' : 'hidden'}`}>
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-ink dark:text-zinc-100 flex items-center gap-1.5 select-none">
              Ingredient Pairings
            </h2>
            <p className="text-[11px] text-ink-muted dark:text-zinc-400 select-none">
              Find ingredients with similar flavor compounds
            </p>
          </div>

          {/* Autocomplete Search input */}
          <div className="relative">
            <div className="relative w-full">
              <Search className="absolute left-4 top-3 text-ink-muted dark:text-zinc-500" size={16} />
              <input
                type="text"
                placeholder="Search for an ingredient..."
                value={ingredientQuery}
                onChange={(e) => {
                  setIngredientQuery(e.target.value);
                  setShowIngredientSuggestions(true);
                }}
                onFocus={() => setShowIngredientSuggestions(true)}
                onBlur={() => setShowIngredientSuggestions(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (ingredientSuggestions.length > 0) {
                      const first = ingredientSuggestions[0];
                      setSelectedIngredient(first);
                      setIngredientQuery('');
                      setShowIngredientSuggestions(false);
                      fetchIngredientPairings(first);
                    }
                  }
                }}
                className="w-full pl-11 pr-10 py-3 rounded-2xl bg-white/55 dark:bg-zinc-900/60 border border-white/60 dark:border-zinc-800/80 text-xs font-bold text-ink dark:text-zinc-200 placeholder-zinc-400 focus:outline-none focus:border-accent-coral/50 transition-all shadow-inner"
              />
              {ingredientQuery && (
                <button
                  type="button"
                  onClick={() => setIngredientQuery('')}
                  className="absolute right-4 top-3.5 text-zinc-400 hover:text-zinc-650 dark:hover:text-zinc-200"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Autocomplete Suggestions list */}
            {showIngredientSuggestions && ingredientSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 z-30 max-h-56 overflow-y-auto rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800 shadow-2xl p-1.5 flex flex-col gap-0.5">
                {ingredientSuggestions.map((item) => {
                  const id = item.Ingredient_ID || item.id;
                  const title = item.Ingredient || item.Generic_Name;
                  return (
                    <button
                      key={id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSelectedIngredient(item);
                        setIngredientQuery('');
                        setShowIngredientSuggestions(false);
                        fetchIngredientPairings(item);
                      }}
                      className="w-full text-left px-4 py-2.5 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-850 text-xs font-bold text-ink dark:text-zinc-300 transition-colors flex justify-between items-center select-none"
                    >
                      <span className="capitalize">{title}</span>
                      <ArrowRight size={11} className="text-zinc-400" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Ingredient Card */}
          <GlassCard className="p-5 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] flex flex-col sm:flex-row items-center gap-5 shadow-xl relative overflow-hidden">
            <div className="w-full sm:w-28 h-28 rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-950 relative shadow-inner select-none border border-zinc-200/20 dark:border-zinc-800/40 shrink-0">
              <img
                src={getIngredientImage(selectedIngredient)}
                alt={selectedIngredient?.Ingredient || selectedIngredient?.Generic_Name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = publicAsset('/inplace.png');
                }}
              />
            </div>

            <div className="flex-grow space-y-2 text-center sm:text-left">
              <span className="text-[8px] uppercase tracking-widest font-extrabold text-accent-coral">Selected Ingredient</span>
              <h3 className="text-xl font-extrabold text-ink dark:text-zinc-100 leading-tight truncate capitalize">
                {selectedIngredient?.Ingredient || selectedIngredient?.Generic_Name}
              </h3>
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap text-[10px] font-bold text-zinc-400">
                <span className="bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md uppercase tracking-wider text-[8px] border border-zinc-250/20 dark:border-zinc-700/10">
                  {selectedIngredient?.Generic_Name || 'Ingredient'}
                </span>
                <span>•</span>
                <span>Used in {selectedIngredient?.Frequency || '10'} cocktails</span>
              </div>
            </div>

            <MatchGauge score={bestIngredientMatch} />
          </GlassCard>

          {/* Related Ingredients loop */}
          <div className="space-y-4">
            <h3 className="text-xs uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500">
              Very Similar Ingredients
            </h3>

            {ingredientLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-44 bg-zinc-200/50 dark:bg-zinc-900/40 border border-zinc-350/10 rounded-[2rem] animate-pulse" />
                ))}
              </div>
            ) : relatedIngredients.length === 0 ? (
              <div className="rounded-[2rem] p-12 border border-zinc-200/50 dark:border-zinc-800/40 bg-white/20 dark:bg-zinc-900/20 text-center text-xs text-zinc-400 italic">
                No flavor pairings found. Pairings are computed based on shared flavor compounds, and this ingredient does not have any mapped compounds in our profile database.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {relatedIngredients.map((item, idx) => {
                  const title = item.name;
                  return (
                    <GlassCard
                      key={idx}
                      className="p-4 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] flex flex-col justify-between hover:border-accent-coral/30 hover:scale-[1.01] transition-all duration-300 min-h-[220px]"
                    >
                      <div className="space-y-3.5">
                        <div className="flex gap-3">
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-950 select-none shadow-inner border border-zinc-100 dark:border-zinc-800/40 shrink-0">
                            <img
                              src={getIngredientImage(item)}
                              alt={title}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = publicAsset('/inplace.png');
                              }}
                            />
                          </div>

                          <div className="min-w-0 flex-grow text-left space-y-0.5">
                            <h4 className="text-xs font-black text-ink dark:text-zinc-200 truncate capitalize leading-tight">
                              {title}
                            </h4>
                            <p className="text-[8px] uppercase tracking-wider font-extrabold text-ink-muted dark:text-zinc-500 truncate">
                              {item.category || 'Ingredient'}
                            </p>
                            <div className="flex items-center gap-1.5 text-[9px] font-bold text-zinc-500 mt-1">
                              <span className="text-accent-coral font-black">{item.match}% Match</span>
                            </div>
                          </div>
                        </div>

                        {/* Helper note since we list categories */}
                        <div className="space-y-1.5 text-left border-t border-zinc-250/20 dark:border-zinc-800/50 pt-2 pb-1 text-[9px] text-zinc-400 dark:text-zinc-500">
                          Shared compound profile matches. Click below to view details and cocktails.
                        </div>
                      </div>

                      <button
                        onClick={async () => {
                          try {
                            const res = await apiClient.get(`/ingredients/search?q=${encodeURIComponent(title)}&pageSize=1`);
                            const list = res.results || res.payload || res.data || [];
                            if (list.length > 0) {
                              onViewIngredient(list[0].Ingredient_ID || list[0].id);
                            }
                          } catch (e) {
                            console.error(e);
                          }
                        }}
                        className="w-full py-2 mt-2 rounded-xl bg-white/55 hover:bg-accent-coral hover:text-white dark:bg-zinc-800/50 dark:hover:bg-accent-coral text-[9px] font-bold uppercase tracking-wider text-ink dark:text-zinc-300 transition-all duration-300 flex items-center justify-center gap-1 border border-zinc-200/10"
                      >
                        <span>View Profile</span>
                        <ArrowRight size={10} />
                      </button>
                    </GlassCard>
                  );
                })}
              </div>
            )}
          </div>
        </div>

      </section>

      {/* BANNER HOW PAIRING WORKS */}
      <section className="max-w-6xl w-full mx-auto px-6 mt-12 select-none">
        <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] flex flex-col md:flex-row justify-between items-center gap-6 shadow-xl">
          <div className="flex gap-4 items-start text-left">
            <div className="w-10 h-10 rounded-xl bg-accent-coral/10 text-accent-coral flex items-center justify-center shrink-0">
              <Sparkles size={20} />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-extrabold text-ink dark:text-zinc-100">How Pairing Works</h4>
              <p className="text-xs text-ink-muted dark:text-zinc-400 leading-relaxed max-w-2xl">
                We analyze shared ingredients between cocktails and shared flavor compounds between ingredients to calculate similarity scores and find the best matches for you.
              </p>
            </div>
          </div>
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={() => {
                switchTab('cocktail');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900/60 dark:hover:bg-zinc-800/80 border border-zinc-200/15 dark:border-zinc-800/60 text-xs font-bold text-ink dark:text-zinc-300 flex items-center gap-1 transition-all"
            >
              Cocktail Pairings
            </button>
            <button
              onClick={() => {
                switchTab('ingredient');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900/60 dark:hover:bg-zinc-800/80 border border-zinc-200/15 dark:border-zinc-800/60 text-xs font-bold text-ink dark:text-zinc-300 flex items-center gap-1 transition-all"
            >
              Ingredient Pairings
            </button>
          </div>
        </GlassCard>
      </section>

      {/* 3. HELP MODAL */}
      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-xs animate-fade-in">
          <div className="glass-card max-w-md w-full p-6 relative border border-white/50 dark:border-zinc-800/80 shadow-2xl flex flex-col gap-4">
            
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              className="absolute top-4 right-4 text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-all focus:outline-none"
              aria-label="Close modal"
            >
              <X size={20} />
            </button>
 
            <div className="text-left space-y-1">
              <span className="text-[9px] uppercase font-bold tracking-widest text-accent-coral">Explanation</span>
              <h3 className="text-lg font-extrabold text-ink dark:text-zinc-200">
                Harmonious Pairing Science
              </h3>
            </div>

            <div className="space-y-4 text-xs text-ink-muted dark:text-zinc-400 leading-relaxed text-left pt-2">
              <div className="space-y-1">
                <h5 className="font-extrabold text-ink dark:text-zinc-300">🍹 Cocktail Similarity</h5>
                <p>Calculated based on overlapping ingredient structures. Cocktails that share base spirits, acid/sweetener agents, or bitter components receive elevated match rankings.</p>
              </div>
              <div className="space-y-1">
                <h5 className="font-extrabold text-ink dark:text-zinc-300">🌿 Ingredient Similarity</h5>
                <p>Calculated symmetrically using the **Dice Coefficient** of shared flavor compounds (like Limonene, Citral, Linalool). Two ingredients sharing multiple primary compounds (e.g. Lime and Lemon) yield maximum compatibility scores.</p>
              </div>
            </div>

            <Button
              variant="secondary"
              onClick={() => setShowHelp(false)}
              className="py-2.5 px-6 text-xs w-full mt-2 font-bold"
            >
              Understand
            </Button>

          </div>
        </div>
      )}

    </div>
  );
}

export default PairingExplorer;
