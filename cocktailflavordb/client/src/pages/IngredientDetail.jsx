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

const INGREDIENT_DESCRIPTIONS = {
  'lime juice': 'Lime juice is a fresh, tart citrus juice widely used in mixology to provide essential acidity, bright citrus aromas, and balance against sweet and alcoholic components in classic and modern cocktails.',
  'vodka': 'Vodka is a distilled spirit composed primarily of water and ethanol. Known for its neutral flavor profile and clean finish, it serves as a versatile base spirit across a wide range of cocktail recipes.',
  'lemon juice': 'Lemon juice is a staple citrus ingredient providing crisp tartness, vibrant acidity, and refreshing botanical notes that balance cocktails such as Sours, Fizzes, and Collinses.',
  'orange juice': 'Orange juice brings natural sweetness, citrus aroma, and smooth fruity body to cocktails, commonly featured in Highballs, Screwdrivers, and brunch recipes.',
  'gin': 'Gin is a distilled alcoholic spirit that derives its predominant flavor from juniper berries. It brings complex botanical, piney, and herbal notes to classic cocktails like Martinis and Gin & Tonics.',
  'triple sec': 'Triple sec is a sweet, clear orange-flavored liqueur made from dried orange peels. It provides bright citrus aroma and fruit sweetness to cocktails like Margaritas and Cosmopolitans.',
  'tequila': 'Tequila is a distilled beverage made from the blue agave plant in Mexico. It features earthy, agave-forward, and peppery flavor notes essential for Margaritas and Palomas.',
  'sugar': 'Sugar is a primary sweetening agent used in cocktails to balance citrus acidity and soften spirit strength in classic recipes like the Old Fashioned and Daiquiri.',
  'grenadine syrup': 'Grenadine syrup is a sweet, ruby-red pomegranate syrup that adds rich berry sweetness, vibrant color, and depth to tropical and non-alcoholic drinks.',
  'sweet vermouth': 'Sweet vermouth is a fortified, aromatized wine infused with herbs and spices. It contributes rich herbal complexity, subtle bitterness, and dark fruit notes to drinks like the Manhattan and Negroni.',
  'mint': 'Mint is an aromatic herb providing cooling menthol, herbaceous fragrance, and vibrant fresh notes to muddles, Mojitos, and Juleps.',
  'mint leaves': 'Mint leaves provide aromatic herbal oils and cooling freshness essential for muddling into cocktails like Mojitos, Mint Juleps, and Smash recipes.',
  'club soda': 'Club soda is carbonated water infused with minerals, adding effervescence, lightness, and clean dilution to tall highball cocktails.',
  'bourbon whiskey': 'Bourbon is an American whiskey aged in charred oak barrels. It delivers rich vanilla, caramel, oak, and warm spice flavors to drinks like the Old Fashioned and Manhattan.',
  'scotch whisky': 'Scotch whisky is a malt or grain whisky made in Scotland, known for complex smoky, peaty, malted grain, and woody flavor characteristics.',
  'brandy': 'Brandy is a spirit produced by distilling wine, offering warm fruit, oak, and subtle caramel sweetness popular in classic crustas, nogs, and sidecars.',
  'champagne': 'Champagne is a sparkling wine produced in the Champagne region of France, bringing dry effervescence, delicate bubbles, and festive crispness to Fizzes and Spritzes.',
  'dry vermouth': 'Dry vermouth is an aromatized, fortified white wine infused with botanicals, providing crisp herbaceousness and subtle acidity essential to the Classic Dry Martini.',
  'aperol': 'Aperol is an Italian bittersweet aperitif liqueur infused with gentian, rhubarb, and cinchona. It features vibrant orange hue and herbal bitterness key to the Aperol Spritz.',
  'angostura bitters': 'Angostura bitters is a concentrated aromatic bitter made from gentian, herbs, and spices. Just a few dashes add profound depth, complexity, and aroma to cocktails.',
  'ginger beer': 'Ginger beer is a spicy, carbonated non-alcoholic beverage brewed with ginger root, delivering fiery warmth and effervescence to Mules and Dark & Stormies.'
};

const getIngredientDescription = (ingredient) => {
  if (ingredient?.Description && String(ingredient.Description).trim() !== '' && !ingredient.Description.includes('No description profile available')) {
    return String(ingredient.Description).trim();
  }
  const name = (ingredient?.Ingredient || ingredient?.name || '').toLowerCase().trim();
  if (INGREDIENT_DESCRIPTIONS[name]) {
    return INGREDIENT_DESCRIPTIONS[name];
  }
  const generic = ingredient?.Generic_Name || ingredient?.category || 'beverage';
  const nameCap = name ? name.charAt(0).toUpperCase() + name.slice(1) : 'This ingredient';
  return `${nameCap} is a key ${generic.toLowerCase()} ingredient featured across cocktail recipes in our database. It provides distinct aroma profiles and character that contribute to balanced cocktail craftsmanship.`;
};

const getWikiUrl = (link, name) => {
  if (link && link.startsWith('http')) return link;
  if (link) return `https://en.wikipedia.org/wiki/${encodeURIComponent(link)}`;
  const searchName = name || 'Ingredient';
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(searchName)}`;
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

  const getCoordinates = (index, value) => {
    const angle = (Math.PI * 2 / 5) * index - Math.PI / 2;
    const valPercent = Math.min(100, Math.max(15, value)) / 100;
    const x = cx + radius * valPercent * Math.cos(angle);
    const y = cy + radius * valPercent * Math.sin(angle);
    return { x, y };
  };

  const getLabelCoordinates = (index) => {
    const angle = (Math.PI * 2 / 5) * index - Math.PI / 2;
    const labelRadius = radius + 24;
    const x = cx + labelRadius * Math.cos(angle);
    const y = cy + labelRadius * Math.sin(angle);
    return { x, y };
  };

  // Build grid concentric shapes
  const concentricLevels = [25, 50, 75, 100];
  const gridShapes = concentricLevels.map(level => {
    const points = axes.map((_, i) => {
      const coord = getCoordinates(i, level);
      return `${coord.x},${coord.y}`;
    }).join(' ');
    return points;
  });

  // Build data points string
  const dataPoints = values.map((val, i) => {
    const coord = getCoordinates(i, val);
    return `${coord.x},${coord.y}`;
  }).join(' ');

  return (
    <svg className="w-full max-w-[380px] h-auto aspect-square filter drop-shadow-md select-none" viewBox="0 0 380 380">
      <defs>
        <radialGradient id="radarGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ef4444" stopOpacity="0.3" />
          <stop offset="85%" stopColor="#ef4444" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#ef4444" stopOpacity="0.0" />
        </radialGradient>
      </defs>

      {/* Grid Levels */}
      {gridShapes.map((points, idx) => (
        <polygon
          key={idx}
          points={points}
          className="fill-none stroke-zinc-250/20 dark:stroke-zinc-800/40"
          strokeWidth="1"
        />
      ))}

      {/* Grid Axes Lines */}
      {axes.map((_, i) => {
        const target = getCoordinates(i, 100);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={target.x}
            y2={target.y}
            className="stroke-zinc-250/20 dark:stroke-zinc-800/40"
            strokeWidth="1"
          />
        );
      })}

      {/* Data Glow Filled Shape */}
      <polygon
        points={dataPoints}
        fill="url(#radarGlow)"
        className="stroke-accent-coral/75 dark:stroke-accent-coral/90"
        strokeWidth="2"
      />

      {/* Data Point Dots */}
      {values.map((val, i) => {
        const coord = getCoordinates(i, val);
        return (
          <circle
            key={i}
            cx={coord.x}
            cy={coord.y}
            r="4.5"
            className="fill-accent-coral stroke-white dark:stroke-zinc-950"
            strokeWidth="1.5"
          />
        );
      })}

      {/* Labels */}
      {axes.map((label, i) => {
        const coord = getLabelCoordinates(i);
        const anchor = i === 0 ? 'middle' : i === 1 || i === 4 ? 'start' : 'end';
        const verticalShift = i === 0 ? -2 : i === 2 || i === 3 ? 12 : 5;
        const horizontalShift = i === 1 ? 5 : i === 4 ? 5 : i === 2 ? -5 : i === 3 ? -5 : 0;
        
        return (
          <text
            key={i}
            x={coord.x + horizontalShift}
            y={coord.y + verticalShift}
            textAnchor={anchor}
            className="text-[10px] font-black uppercase tracking-wider fill-ink-muted dark:fill-zinc-400"
          >
            {label}
          </text>
        );
      })}
    </svg>
  );
}

export function IngredientDetail({ ingredientRef, onBack, onViewCocktail, onViewFlavor }) {
  const [compoundsPage, setCompoundsPage] = useState(1);
  const [cocktailsPage, setCocktailsPage] = useState(1);

  const fetchDetail = useCallback(() => {
    // ingredientRef can be numeric ID or string name
    let id = null;
    let name = null;
    if (typeof ingredientRef === 'number' || !isNaN(Number(ingredientRef))) {
      id = Number(ingredientRef);
    } else if (typeof ingredientRef === 'string') {
      name = ingredientRef;
    } else if (ingredientRef) {
      id = ingredientRef.Ingredient_ID || ingredientRef.id;
      name = ingredientRef.Ingredient || ingredientRef.name || ingredientRef.Generic_Name;
    }

    if (id === null && !name) {
      return Promise.reject(new Error('No ingredient selected.'));
    }

    return apiClient.get('/ingredients/detail', {
      params: {
        id,
        name
      }
    });
  }, [ingredientRef]);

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
  const flavorCompounds = data?.flavorCompounds || [];
  const flavorProfile = data?.flavorProfile || {};
  const pairings = data?.pairings || [];
  const cocktails = data?.cocktails || [];

  const ingredientName = ingredient.Ingredient || 'Ingredient Profile';
  const nameCapitalized = ingredientName.charAt(0).toUpperCase() + ingredientName.slice(1);
  const imgUrl = ingredient.Wikipedia_Img_Link || publicAsset('/inplace.png');
  const wikiUrl = getWikiUrl(ingredient.Wikipedia_Link, nameCapitalized);
  const description = getIngredientDescription(ingredient);

  // Pagination bounds
  const ITEMS_PER_PAGE = 4;
  
  const totalCompoundsPages = Math.ceil(flavorCompounds.length / ITEMS_PER_PAGE);
  const paginatedCompounds = flavorCompounds.slice(
    (compoundsPage - 1) * ITEMS_PER_PAGE,
    (compoundsPage - 1) * ITEMS_PER_PAGE + ITEMS_PER_PAGE
  );

  const totalCocktailsPages = Math.ceil(cocktails.length / ITEMS_PER_PAGE);
  const paginatedCocktails = cocktails.slice(
    (cocktailsPage - 1) * ITEMS_PER_PAGE,
    (cocktailsPage - 1) * ITEMS_PER_PAGE + ITEMS_PER_PAGE
  );

  return (
    <div className="w-full pt-20 pb-16 animate-fade-in flex flex-col min-h-screen">
      
      {/* HEADER CONTROLS */}
      <section className="max-w-6xl w-full mx-auto px-6 mb-6 select-none">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft size={12} />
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
                e.target.src = publicAsset('/inplace.png');
              }}
            />
          </div>
          <div className="flex flex-col justify-between py-1 flex-grow gap-4">
            <div className="space-y-3">
              <div className="space-y-1">
                <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-ink dark:text-zinc-100 capitalize">
                  {nameCapitalized}
                </h1>
                {ingredient.Generic_Name && (
                  <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted dark:text-zinc-550">
                    Common Name: {ingredient.Generic_Name}
                  </p>
                )}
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
              Ingredient Flavor Profile Chart
            </h3>
            <div className="flex flex-col md:flex-row items-center justify-center gap-10 w-full pt-4">
              <FlavorRadarChart data={flavorProfile} />
              <div className="text-left space-y-4 max-w-sm flex-grow">
                <span className="text-[9px] font-bold px-3 py-1 rounded-full bg-blue-500/10 text-blue-500 dark:text-cyan-400 uppercase tracking-widest border border-blue-500/20">
                  Molecular profile
                </span>
                <h4 className="text-lg font-black text-ink dark:text-zinc-200 leading-tight">
                  Organoleptic Taste Spectrum
                </h4>
                <p className="text-xs text-ink-muted dark:text-zinc-400 leading-relaxed">
                  We chart five primary taste vectors based on chemical weight frequency. This provides a structural fingerprint of compatible molecules in related ingredients.
                </p>
                <div className="grid grid-cols-2 gap-2 text-[10px] font-bold text-zinc-550 dark:text-zinc-400">
                  <div className="flex justify-between border-b border-zinc-200/10 pb-1">
                    <span>Floral:</span>
                    <span>{flavorProfile.floral || 20}%</span>
                  </div>
                  <div className="flex justify-between border-b border-zinc-200/10 pb-1">
                    <span>Citrus:</span>
                    <span>{flavorProfile.citrus || 20}%</span>
                  </div>
                  <div className="flex justify-between border-b border-zinc-200/10 pb-1">
                    <span>Woody:</span>
                    <span>{flavorProfile.woody || 20}%</span>
                  </div>
                  <div className="flex justify-between border-b border-zinc-200/10 pb-1">
                    <span>Spicy:</span>
                    <span>{flavorProfile.spicy || 20}%</span>
                  </div>
                  <div className="flex justify-between border-b border-zinc-200/10 pb-1 col-span-2">
                    <span>Fresh:</span>
                    <span>{flavorProfile.fresh || 20}%</span>
                  </div>
                </div>
              </div>
            </div>
          </GlassCard>
        )}

        {/* 3. Ingredient Pairings Section (Only displayed if mapping exists) */}
        {pairings.length > 0 && (
          <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-left space-y-6">
            <h3 className="text-sm uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500 border-b border-zinc-250/20 dark:border-zinc-800/40 pb-2">
              Harmonious Ingredient Pairings ({pairings.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              {pairings.slice(0, 4).map((pair, idx) => (
                <div
                  key={idx}
                  onClick={() => onViewIngredient && onViewIngredient(pair.Ingredient_ID || pair.id || pair.name)}
                  className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-150 dark:border-zinc-800/85 hover:border-accent-coral/30 hover:scale-[1.015] transition-all duration-300 flex flex-col justify-between cursor-pointer group min-h-[120px] select-none"
                >
                  <div className="space-y-1">
                    <span className="text-[7.5px] uppercase tracking-wider font-extrabold text-accent-coral bg-accent-coral/10 px-1.5 py-0.5 rounded-md inline-block">
                      {pair.category || 'Ingredient'}
                    </span>
                    <h4 className="text-sm font-extrabold text-ink dark:text-zinc-200 line-clamp-1 leading-tight group-hover:text-accent-coral transition-colors capitalize">
                      {pair.name}
                    </h4>
                  </div>

                  <div className="space-y-1.5 mt-3">
                    <div className="flex justify-between text-[9px] font-bold text-zinc-500 dark:text-zinc-400">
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
          </GlassCard>
        )}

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
                    className="bg-white dark:bg-zinc-900 border border-zinc-150 dark:border-zinc-800/80 rounded-2xl shadow-sm hover:shadow-md hover:scale-[1.015] transition-all duration-300 flex flex-col justify-between p-4 text-center cursor-pointer min-h-[260px]"
                  >
                    <div>
                      <span className="text-[8px] text-zinc-400 dark:text-zinc-500 uppercase tracking-widest font-extrabold block">
                        Compound
                      </span>
                      <h4 className="text-sm font-extrabold text-ink dark:text-zinc-200 mt-1 line-clamp-1 truncate">
                        {name}
                      </h4>
                    </div>

                    {/* Change 11 Actual chemical structure image */}
                    <div className="w-full h-24 my-2.5 rounded-xl overflow-hidden bg-zinc-55 dark:bg-zinc-950 flex items-center justify-center p-2 select-none border border-zinc-200/10 shadow-inner">
                      <img
                        src={`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${pubchemId}/PNG`}
                        alt={name}
                        loading="lazy"
                        className="max-h-full max-w-full object-contain dark:invert"
                        onError={(e) => {
                          e.target.src = publicAsset('/flavor_placeholder.jpg');
                        }}
                      />
                    </div>
                    
                    <div className="flex gap-2 justify-center mt-2">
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

            {/* Pagination Controls for Compounds - updated layout */}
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
                <span className="text-xs font-bold text-ink dark:text-zinc-350">
                  Page {compoundsPage}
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
                      className="flex flex-col p-3 rounded-[1.5rem] bg-white dark:bg-zinc-900 border border-zinc-150 dark:border-zinc-800/80 hover:border-accent-coral/30 hover:scale-[1.015] transition-all duration-300 min-h-[240px] justify-between cursor-pointer group select-none"
                    >
                      <div className="space-y-3">
                        <div className="w-full h-28 rounded-xl overflow-hidden bg-zinc-55 dark:bg-zinc-950 select-none shadow-inner border border-zinc-100 dark:border-zinc-800/40 shrink-0">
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

              {/* Pagination Controls for Cocktails - updated layout */}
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
                  <span className="text-xs font-bold text-ink dark:text-zinc-350">
                    Page {cocktailsPage}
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
