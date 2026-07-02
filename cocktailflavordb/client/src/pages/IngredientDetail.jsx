import React, { useCallback } from 'react';
import { ArrowLeft, ArrowRight, ExternalLink, Globe, FileText, HelpCircle, Flame } from 'lucide-react';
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
  const cx = 120;
  const cy = 120;
  const radius = 80;
  const axes = ['Floral', 'Citrus', 'Woody', 'Spicy', 'Fresh'];
  
  // Map labels to values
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

  // Generate web grid concentric pentagons
  const gridPentagons = [25, 50, 75, 100].map((percent) => {
    const points = axes.map((_, i) => {
      const { x, y } = getCoordinates(percent, i);
      return `${x},${y}`;
    }).join(' ');
    return points;
  });

  // Generate axes lines
  const axisLines = axes.map((_, i) => {
    const outer = getCoordinates(100, i);
    return { x1: cx, y1: cy, x2: outer.x, y2: outer.y };
  });

  // Generate data polygon points
  const polygonPoints = values.map((val, i) => {
    const { x, y } = getCoordinates(val, i);
    return `${x},${y}`;
  }).join(' ');

  // Labels positioning
  const getLabelPosition = (index) => {
    const angle = index * (2 * Math.PI / 5) - Math.PI / 2;
    // Push labels slightly further out than the outer radius
    const distance = radius + 22;
    const x = cx + distance * Math.cos(angle);
    const y = cy + distance * Math.sin(angle);
    
    // Fine-tune alignments
    let textAnchor = 'middle';
    if (Math.cos(angle) > 0.1) textAnchor = 'start';
    else if (Math.cos(angle) < -0.1) textAnchor = 'end';

    let dy = '0.35em';
    if (index === 0) dy = '-0.2em';
    if (index === 2 || index === 3) dy = '0.85em';

    return { x, y, textAnchor, dy };
  };

  return (
    <div className="w-full flex items-center justify-center p-3">
      <svg width="260" height="260" className="overflow-visible">
        <defs>
          <radialGradient id="radarGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0.32" />
          </radialGradient>
        </defs>

        {/* Concentric Pentagons (Web Grid) */}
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
              r="3.5"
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
              className="text-[10px] font-extrabold uppercase tracking-wider fill-ink dark:fill-zinc-400 select-none"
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

  // Simple descriptions since Wikipedia details might be short
  const description = ingredient.Description || `A versatile ingredient widely used in mixology. Its unique chemical properties contribute depth, aroma, and complexity to a variety of beverage profiles.`;

  return (
    <div className="w-full pt-20 pb-16 animate-fade-in flex flex-col min-h-screen">
      
      {/* 1. HEADER */}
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

      {/* 2. GRID LAYOUT */}
      <div className="max-w-6xl w-full mx-auto px-6 grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-8">
        
        {/* LEFT COLUMN: MEDIA & DESCRIPTION */}
        <div className="space-y-6">
          
          {/* IMAGE CARD */}
          <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 flex flex-col gap-5 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-left">
            <div className="w-full h-64 rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-950 relative shadow-inner select-none border border-zinc-200/20 dark:border-zinc-800/40">
              <img
                src={imgUrl}
                alt={nameCapitalized}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = publicAsset('/ingredient_placeholder.jpg');
                }}
              />
            </div>

            {/* Category tags */}
            <div className="flex flex-wrap gap-2">
              <span className="text-[9px] font-bold px-3 py-1.5 rounded-full bg-accent-coral/10 text-accent-coral border border-accent-coral/20 uppercase tracking-widest">
                {ingredient.Generic_Name || 'Generic Name'}
              </span>
              <span className="text-[9px] font-bold px-3 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200/10 dark:border-zinc-700/30 uppercase tracking-widest">
                {ingredient.Generic_Name === 'Juice' || name.toLowerCase().includes('juice') ? 'Non-Alcoholic' : 'Base Ingredient'}
              </span>
            </div>

            {/* Description Text */}
            <p className="text-xs leading-relaxed text-ink-muted dark:text-zinc-400">
              {description}
            </p>

            {/* Wiki Link */}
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
          </GlassCard>

          {/* DYNAMIC PAIRINGS */}
          <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-left space-y-4">
            <h3 className="text-xs uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500 border-b border-zinc-250/20 dark:border-zinc-800/40 pb-2">
              Pairs Well With
            </h3>

            <div className="space-y-3.5">
              {pairings.length === 0 ? (
                <p className="text-xs text-zinc-400 italic">
                  No flavor pairings found. Pairings are computed based on shared flavor compounds, and this ingredient does not have any mapped compounds in our profile database.
                </p>
              ) : (
                pairings.map((pair, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-ink dark:text-zinc-300 capitalize">{pair.name}</span>
                      <span className="font-extrabold text-accent-coral text-[10px]">{pair.match}%</span>
                    </div>
                    {/* Progress bar */}
                    <div className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-accent-coral rounded-full transition-all duration-700"
                        style={{ width: `${pair.match}%` }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassCard>

        </div>

        {/* RIGHT COLUMN: COMPOUNDS & COCKTAILS */}
        <div className="space-y-6">
          
          {/* PROFILE SUMMARY */}
          <div className="text-left space-y-3">
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-ink dark:text-zinc-100 capitalize">
              {nameCapitalized}
            </h1>
            <p className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
              Used in {valueOrSoon(ingredient.Frequency)} cocktails
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            
            {/* COLUMN 1: FLAVOR COMPOUNDS & COCKTAILS */}
            <div className="space-y-6">
              
              {/* FLAVOR COMPOUNDS SECTION */}
              <div className="space-y-3 text-left">
                <h3 className="text-xs uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500">
                  Flavor Compounds ({flavorCompounds.length})
                </h3>

                <div className="flex flex-wrap gap-2">
                  {flavorCompounds.length === 0 ? (
                    <div className="w-full rounded-2xl p-4 border border-zinc-200/50 dark:border-zinc-800/40 bg-white/20 dark:bg-zinc-900/20 text-center text-xs text-zinc-400 italic">
                      Profile under computation
                    </div>
                  ) : (
                    flavorCompounds.map((comp) => (
                      <button
                        key={comp.pubchem_id}
                        onClick={() => onViewFlavor(comp.pubchem_id)}
                        className="text-[10px] font-extrabold px-3.5 py-2 rounded-full bg-blue-500/10 hover:bg-blue-500 text-blue-500 hover:text-white dark:text-cyan-400 dark:hover:text-black border border-blue-500/20 hover:border-blue-500 transition-all select-none flex items-center gap-1 leading-none uppercase tracking-wider"
                      >
                        {comp.common_name}
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* USED IN COCKTAILS SECTION */}
              <div className="space-y-4 text-left">
                <h3 className="text-xs uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500">
                  Used in Cocktails ({cocktails.length})
                </h3>

                <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                  {cocktails.length === 0 ? (
                    <div className="rounded-2xl p-6 border border-zinc-200/50 dark:border-zinc-800/40 bg-white/20 dark:bg-zinc-900/20 text-center text-xs text-zinc-400 italic">
                      No matching cocktails found
                    </div>
                  ) : (
                    cocktails.map((cocktail, idx) => {
                      const id = cocktail.Cocktail_ID || cocktail.id;
                      const title = cocktail.Cocktail_Title || cocktail.name;
                      const category = cocktail.Categories || cocktail.category || 'Cocktail';
                      const img = getCocktailImage(cocktail);

                      return (
                        <div
                          key={id || idx}
                          onClick={() => onViewCocktail(cocktail)}
                          className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/55 dark:bg-zinc-900/60 border border-white/60 dark:border-zinc-800/80 hover:border-accent-coral/30 hover:scale-[1.01] cursor-pointer transition-all duration-300"
                        >
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-950 select-none shadow-inner border border-zinc-100 dark:border-zinc-800/40 shrink-0">
                            <img
                              src={img}
                              alt={title}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.target.src = publicAsset('/logo.png');
                              }}
                            />
                          </div>
                          <div className="min-w-0 flex-grow">
                            <h4 className="text-[11px] font-bold text-ink dark:text-zinc-200 truncate capitalize leading-tight">
                              {title}
                            </h4>
                            <p className="text-[8px] uppercase tracking-wider font-extrabold text-ink-muted dark:text-zinc-500 mt-0.5 truncate">
                              {category}
                            </p>
                          </div>
                          <ArrowRight size={12} className="text-accent-coral mr-1 shrink-0" />
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

            </div>

            {/* COLUMN 2: RADAR CHART FLAVOR WHEEL */}
            <div className="space-y-4">
              <h3 className="text-xs uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500 text-left">
                Flavor Wheel
              </h3>
              
              <GlassCard className="p-4 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl flex items-center justify-center min-h-[300px]">
                <FlavorRadarChart data={flavorWheel} />
              </GlassCard>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

export default IngredientDetail;
