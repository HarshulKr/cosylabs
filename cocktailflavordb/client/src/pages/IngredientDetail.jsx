import React, { useCallback, useState } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Globe, FileText, HelpCircle, Flame, CheckCircle } from 'lucide-react';
import { apiClient, getImageUrl } from '../lib/apiClient';
import { publicAsset } from '../lib/publicAsset';
import { useApi } from '../hooks/useApi';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import ErrorState from '../components/ui/ErrorState';
import { CardSkeleton } from '../components/ui/Skeleton';

const COMING_SOON = 'Coming soon';

const valueOrSoon = (value) => {
  if (value === 0) return '0';
  if (value === null || value === undefined || value === '') return COMING_SOON;
  return String(value).trim();
};

const getWikiUrl = (link) => {
  if (!link) return '';
  if (link.startsWith('http')) return link;
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(link)}`;
};

const getCocktailImage = (cocktail) => {
  if (cocktail.image) return cocktail.image;
  const imageId = cocktail.Image_ID || cocktail.image_id || cocktail.imageId;
  if (imageId) return getImageUrl(imageId);
  
  const id = cocktail.Cocktail_ID || cocktail.id;
  if (id && id >= 100000 && id < 110000) {
    return getImageUrl(`allrecipes_${id - 100000}`);
  }
  return publicAsset('/logo.png');
};

// --- Dynamic SVG Radar Chart Component ---
function FlavorRadarChart({ data }) {
  const cx = 190;
  const cy = 190;
  const radius = 130;
  const axes = ['Floral', 'Citrus', 'Woody', 'Spicy', 'Fresh'];
  
  const values = [
    data.floral || 20,
    data.citrus || 20,
    data.woody || 20,
    data.spicy || 20,
    data.fresh || 20
  ];

  const getCoordinates = (value, index) => {
    const angle = index * (2 * Math.PI / 5) - Math.PI / 2;
    const distance = (value / 100) * radius;
    const x = cx + distance * Math.cos(angle);
    const y = cy + distance * Math.sin(angle);
    return { x, y };
  };

  const gridPentagons = [25, 50, 75, 100].map((percent) => {
    const points = axes.map((_, i) => {
      const { x, y } = getCoordinates(percent, i);
      return `${x},${y}`;
    }).join(' ');
    return points;
  });

  const axisLines = axes.map((_, i) => {
    const outer = getCoordinates(100, i);
    return { x1: cx, y1: cy, x2: outer.x, y2: outer.y };
  });

  const polygonPoints = values.map((val, i) => {
    const { x, y } = getCoordinates(val, i);
    return `${x},${y}`;
  }).join(' ');

  const getLabelPosition = (index) => {
    const angle = index * (2 * Math.PI / 5) - Math.PI / 2;
    const distance = radius + 28;
    const x = cx + distance * Math.cos(angle);
    const y = cy + distance * Math.sin(angle);
    
    let textAnchor = 'middle';
    if (Math.cos(angle) > 0.1) textAnchor = 'start';
    else if (Math.cos(angle) < -0.1) textAnchor = 'end';

    let dy = '0.35em';
    if (index === 0) dy = '-0.3em';
    if (index === 2 || index === 3) dy = '0.9em';

    return { x, y, textAnchor, dy };
  };

  return (
    <div className="w-full flex items-center justify-center p-4">
      <svg width="380" height="380" className="overflow-visible">
        <defs>
          <radialGradient id="radarGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0.32" />
          </radialGradient>
        </defs>

        {/* Concentric Pentagons */}
        {gridPentagons.map((points, idx) => (
          <polygon
            key={idx}
            points={points}
            fill="none"
            stroke="currentColor"
            className="text-zinc-300 dark:text-zinc-800"
            strokeWidth="0.8"
            strokeDasharray={idx < 3 ? '2 2' : 'none'}
          />
        ))}

        {/* Axis Lines */}
        {axisLines.map((line, idx) => (
          <line
            key={idx}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke="currentColor"
            className="text-zinc-300 dark:text-zinc-850"
            strokeWidth="0.8"
          />
        ))}

        {/* Filled Data Area */}
        <polygon
          points={polygonPoints}
          fill="url(#radarGrad)"
          stroke="#ef4444"
          strokeWidth="2.2"
          className="transition-all duration-500 ease-out"
        />

        {/* Data Vertices Dots */}
        {values.map((val, idx) => {
          const { x, y } = getCoordinates(val, idx);
          return (
            <circle
              key={idx}
              cx={x}
              cy={y}
              r="4"
              fill="#ef4444"
              className="transition-all duration-500 ease-out shadow-sm"
            />
          );
        })}

        {/* Axis Labels */}
        {axes.map((label, idx) => {
          const pos = getLabelPosition(idx);
          return (
            <text
              key={idx}
              x={pos.x}
              y={pos.y}
              textAnchor={pos.textAnchor}
              dy={pos.dy}
              className="text-[11px] font-extrabold uppercase tracking-wider fill-ink dark:fill-zinc-400 select-none"
            >
              {label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

export function IngredientDetail({ ingredientId, onBack, onViewCocktail, onViewFlavor, onViewIngredient }) {
  const [compoundsPage, setCompoundsPage] = useState(1);
  const [cocktailsPage, setCocktailsPage] = useState(1);

  const fetchDetail = useCallback(() => {
    if (ingredientId === null || ingredientId === undefined || ingredientId === '') {
      return Promise.reject(new Error('No ingredient selected.'));
    }
    return apiClient.get(`/ingredients/${ingredientId}`);
  }, [ingredientId]);

  const { data, loading, error, execute } = useApi(fetchDetail);

  if (loading) {
    return (
      <div className="w-full pt-24 pb-16 max-w-6xl mx-auto px-6 animate-fade-in">
        <CardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full pt-24 pb-16 max-w-4xl mx-auto px-6 animate-fade-in">
        <ErrorState message={error} onRetry={execute} />
        <div className="mt-6 flex justify-center">
          <Button variant="secondary" onClick={onBack}>
            <ArrowLeft size={16} />
            Back to Ingredients
          </Button>
        </div>
      </div>
    );
  }

  const ingredient = data?.ingredient || {};
  const cocktails = data?.cocktails || [];
  const flavorCompounds = data?.flavorCompounds || [];
  const pairings = data?.pairings || [];
  const flavorWheel = data?.flavorWheel || { floral: 20, citrus: 20, woody: 20, spicy: 20, fresh: 20 };

  const name = ingredient.Ingredient || ingredient.Ingredient_Name || 'Unknown Ingredient';
  const nameCapitalized = name.charAt(0).toUpperCase() + name.slice(1);
  const wikiUrl = getWikiUrl(ingredient.Wikipedia_Link);
  const imgUrl = ingredient.Wikipedia_Img_Link || publicAsset('/ingredient_placeholder.jpg');
  const description = ingredient.Description || `A versatile ingredient widely used in mixology. Its unique chemical properties contribute depth, aroma, and complexity to a variety of beverage profiles.`;

  // Compounds pagination settings
  const COMPOUNDS_PER_PAGE = 8;
  const totalCompoundsPages = Math.max(1, Math.ceil(flavorCompounds.length / COMPOUNDS_PER_PAGE));
  const startCompoundsIndex = (compoundsPage - 1) * COMPOUNDS_PER_PAGE;
  const paginatedCompounds = flavorCompounds.slice(startCompoundsIndex, startCompoundsIndex + COMPOUNDS_PER_PAGE);

  // Cocktails pagination settings
  const COCKTAILS_PER_PAGE = 4;
  const totalCocktailsPages = Math.max(1, Math.ceil(cocktails.length / COCKTAILS_PER_PAGE));
  const startCocktailsIndex = (cocktailsPage - 1) * COCKTAILS_PER_PAGE;
  const paginatedCocktails = cocktails.slice(startCocktailsIndex, startCocktailsIndex + COCKTAILS_PER_PAGE);

  return (
    <div className="w-full pt-20 pb-16 animate-fade-in flex flex-col min-h-screen">
      
      {/* HEADER navigation */}
      <section className="max-w-6xl w-full mx-auto px-6 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft size={15} />
          Back to Ingredients
        </button>
      </section>

      {/* VERTICAL PAGE LAYOUT */}
      <div className="max-w-6xl w-full mx-auto px-6 flex flex-col gap-8">
        
        {/* 1. Ingredient Details Section */}
        <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 flex flex-col md:flex-row gap-6 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-left">
          <div className="w-full md:w-72 h-64 rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-950 relative shadow-inner shrink-0 border border-zinc-200/20 dark:border-zinc-800/40 select-none">
            <img
              src={imgUrl}
              alt={nameCapitalized}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.src = publicAsset('/ingredient_placeholder.jpg');
              }}
            />
          </div>
          <div className="flex flex-col justify-between py-1 flex-grow gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-ink dark:text-zinc-100 capitalize">
                  {nameCapitalized}
                </h1>
                <span className="text-[9px] font-bold px-3 py-1.5 rounded-full bg-accent-coral/10 text-accent-coral border border-accent-coral/20 uppercase tracking-widest shrink-0">
                  {ingredient.Generic_Name || 'Generic Name'}
                </span>
              </div>
              <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                Used in {valueOrSoon(ingredient.Frequency)} cocktails
              </p>
              <p className="text-sm leading-relaxed text-ink-muted dark:text-zinc-400">
                {description}
              </p>
            </div>
            {wikiUrl && (
              <a
                href={wikiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-500 hover:text-accent-coral dark:text-cyan-400 dark:hover:text-white transition-all select-none self-start"
              >
                <span>Read Wikipedia Entry</span>
                <Globe size={13} />
              </a>
            )}
          </div>
        </GlassCard>

        {/* 2. Flavor Wheel (Only displayed if mapping exists) */}
        {flavorCompounds.length > 0 && (
          <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl flex flex-col items-center gap-4 text-center">
            <h3 className="text-sm uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500 border-b border-zinc-250/20 dark:border-zinc-800/40 pb-2 w-full">
              Flavor Wheel Profile
            </h3>
            <div className="w-full flex justify-center py-4">
              <FlavorRadarChart data={flavorWheel} />
            </div>
          </GlassCard>
        )}

        {/* 3. Pairs Well With Section (Positioned prominently right after Flavor Wheel) */}
        <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-left space-y-6">
          <div className="border-b border-zinc-250/20 dark:border-zinc-800/40 pb-3 flex justify-between items-center">
            <h3 className="text-sm uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500">
              Pairs Well With
            </h3>
            <span className="text-[10px] text-zinc-450 dark:text-zinc-400 font-medium">Computed based on shared flavor compounds</span>
          </div>

          {pairings.length === 0 ? (
            <p className="text-xs text-zinc-400 italic">
              No flavor pairings found. Pairings are computed based on shared flavor compounds, and this ingredient does not have any mapped compounds in our profile database.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
              {pairings.map((pair, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-white/45 dark:bg-zinc-900/60 border border-white/50 dark:border-zinc-800/75 flex flex-col justify-between gap-4 transition-all duration-300 hover:border-accent-coral/30"
                >
                  <div className="space-y-1">
                    <span className="text-[9px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-extrabold block">
                      {pair.category || 'Ingredient'}
                    </span>
                    <h4 className="text-xs font-bold text-ink dark:text-zinc-200 capitalize truncate">
                      {pair.name}
                    </h4>
                  </div>
                  
                  <div className="space-y-1.5 mt-2">
                    <div className="flex justify-between items-center text-[9px] font-extrabold text-accent-coral">
                      <span>Match</span>
                      <span>{pair.match}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent-coral rounded-full"
                        style={{ width: `${pair.match}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        {/* 4. Flavor Compounds Section (Only displayed if mapping exists) */}
        {flavorCompounds.length > 0 && (
          <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-left space-y-6">
            <h3 className="text-sm uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500 border-b border-zinc-250/20 dark:border-zinc-800/40 pb-2">
              Flavor Compounds ({flavorCompounds.length})
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {paginatedCompounds.map((comp) => {
                const pubchemId = comp.pubchem_id;
                const name = comp.common_name || comp.name || 'Unknown Compound';
                const weight = comp.molecular_weight || 'N/A';
                
                return (
                  <div
                    key={pubchemId}
                    onClick={() => onViewFlavor && onViewFlavor(pubchemId)}
                    className="bg-white dark:bg-zinc-900 border border-zinc-150 dark:border-zinc-800/80 rounded-2xl shadow-sm hover:shadow-md hover:scale-[1.015] transition-all duration-300 flex flex-col justify-between p-4 text-center cursor-pointer min-h-[160px]"
                  >
                    <div>
                      <span className="text-[8px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-extrabold block">
                        Compound
                      </span>
                      <h4 className="text-sm font-extrabold text-ink dark:text-zinc-200 mt-1.5 line-clamp-2">
                        {name}
                      </h4>
                    </div>
                    
                    <div className="flex gap-2 justify-center mt-4">
                      <span className="text-[9px] font-bold px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                        Wt: {weight}
                      </span>
                      <span className="text-[9px] font-bold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-500 dark:text-cyan-400 uppercase tracking-wider">
                        ID: {pubchemId}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination Controls for Compounds */}
            {totalCompoundsPages > 1 && (
              <div className="flex items-center justify-center gap-4 pt-4 border-t border-zinc-200/10 dark:border-zinc-800/20 select-none">
                <Button
                  variant="glass"
                  disabled={compoundsPage === 1}
                  onClick={() => setCompoundsPage(compoundsPage - 1)}
                  className="py-1 px-3 text-xs font-semibold uppercase tracking-wider"
                >
                  Previous
                </Button>
                <span className="text-xs font-bold text-ink dark:text-zinc-300">
                  Page {compoundsPage} / {totalCompoundsPages}
                </span>
                <Button
                  variant="glass"
                  disabled={compoundsPage >= totalCompoundsPages}
                  onClick={() => setCompoundsPage(compoundsPage + 1)}
                  className="py-1 px-3 text-xs font-semibold uppercase tracking-wider"
                >
                  Next
                </Button>
              </div>
            )}
          </GlassCard>
        )}

        {/* 5. Cocktails Using This Ingredient Section (Horizontal paginated gallery) */}
        <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-left space-y-6">
          <div className="border-b border-zinc-250/20 dark:border-zinc-800/40 pb-3 flex justify-between items-center">
            <h3 className="text-sm uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500">
              Cocktails Using This Ingredient ({cocktails.length})
            </h3>
            <span className="text-xs font-semibold text-ink-muted dark:text-zinc-400">
              Total Recipes: {cocktails.length}
            </span>
          </div>

          {cocktails.length === 0 ? (
            <div className="rounded-2xl p-6 border border-zinc-200/50 dark:border-zinc-800/40 bg-white/20 dark:bg-zinc-900/20 text-center text-xs text-zinc-400 italic">
              No matching cocktails found
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {paginatedCocktails.map((cocktail, idx) => {
                  const id = cocktail.Cocktail_ID || cocktail.id;
                  const title = cocktail.Cocktail_Title || cocktail.name;
                  const category = cocktail.Categories || cocktail.category || 'Cocktail';
                  const img = getCocktailImage(cocktail);

                  return (
                    <div
                      key={id || idx}
                      onClick={() => onViewCocktail && onViewCocktail(cocktail)}
                      className="flex flex-col p-3 rounded-[1.5rem] bg-white dark:bg-zinc-900 border border-zinc-150 dark:border-zinc-800/80 hover:border-accent-coral/30 hover:scale-[1.015] transition-all duration-300 min-h-[240px] justify-between cursor-pointer group"
                    >
                      <div className="space-y-3">
                        <div className="w-full h-28 rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-950 select-none shadow-inner border border-zinc-100 dark:border-zinc-800/40 shrink-0">
                          <img
                            src={img}
                            alt={title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-all duration-500"
                            onError={(e) => {
                              e.target.src = publicAsset('/logo.png');
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-ink dark:text-zinc-200 line-clamp-2 leading-tight capitalize">
                            {title}
                          </h4>
                          <p className="text-[8px] uppercase tracking-wider font-extrabold text-ink-muted dark:text-zinc-500 mt-1 truncate">
                            {category}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[9px] font-extrabold text-accent-coral mt-3">
                        <span>View Recipe</span>
                        <ArrowRight size={10} className="group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination Controls for Cocktails */}
              {totalCocktailsPages > 1 && (
                <div className="flex items-center justify-center gap-4 pt-4 border-t border-zinc-200/10 dark:border-zinc-800/20 select-none">
                  <Button
                    variant="glass"
                    disabled={cocktailsPage === 1}
                    onClick={() => setCocktailsPage(cocktailsPage - 1)}
                    className="py-1 px-3 text-xs font-semibold uppercase tracking-wider"
                  >
                    Previous
                  </Button>
                  <span className="text-xs font-bold text-ink dark:text-zinc-300">
                    Page {cocktailsPage} / {totalCocktailsPages}
                  </span>
                  <Button
                    variant="glass"
                    disabled={cocktailsPage >= totalCocktailsPages}
                    onClick={() => setCocktailsPage(cocktailsPage + 1)}
                    className="py-1 px-3 text-xs font-semibold uppercase tracking-wider"
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </GlassCard>

      </div>

    </div>
  );
}

export default IngredientDetail;
