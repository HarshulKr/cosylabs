import React, { useCallback } from 'react';
import { ArrowLeft, Clock, Flame, ListChecks, Martini, Star, Users, CheckCircle } from 'lucide-react';
import { apiClient, getImageUrl } from '../lib/apiClient';
import { publicAsset } from '../lib/publicAsset';
import { useApi } from '../hooks/useApi';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';
import ErrorState from '../components/ui/ErrorState';
import { CardSkeleton } from '../components/ui/Skeleton';

const COMING_SOON = 'Coming soon';

const isAvailable = (value) => {
  if (value === 0) return true;
  if (value === false) return true;
  if (value === true) return true;
  if (value === null || value === undefined) return false;
  const text = String(value).trim();
  return text !== '' && text.toLowerCase() !== 'coming soon';
};

const valueOrSoon = (value) => {
  if (value === 0) return '0';
  if (value === false) return 'No';
  if (value === true) return 'Yes';
  if (value === null || value === undefined) return COMING_SOON;
  const text = String(value).trim();
  return text ? text : COMING_SOON;
};

const firstRecord = (value) => {
  if (Array.isArray(value)) return value[0] || null;
  if (value?.results && Array.isArray(value.results)) return value.results[0] || null;
  if (value?.payload && Array.isArray(value.payload)) return value.payload[0] || null;
  if (value?.payload && typeof value.payload === 'object') return value.payload;
  if (value?.data && Array.isArray(value.data)) return value.data[0] || null;
  if (value?.data && typeof value.data === 'object') return firstRecord(value.data);
  return value && typeof value === 'object' ? value : null;
};

const listFrom = (value) => {
  if (Array.isArray(value)) return value;
  if (value?.results && Array.isArray(value.results)) return value.results;
  if (value?.payload && Array.isArray(value.payload)) return value.payload;
  if (value?.data && Array.isArray(value.data)) return value.data;
  return [];
};

const getTitle = (cocktail) => valueOrSoon(cocktail?.Cocktail_Title || cocktail?.title || cocktail?.name);
const isBadCocktailImage = (url) => {
  if (!url || typeof url !== 'string') return true;
  const lower = url.toLowerCase();
  return lower.includes('socialandcocktail') || lower.includes('social_and_cocktail') || lower.includes('social-and-cocktail') || lower.includes('placeholder');
};

const getImage = (cocktail) => {
  const image = cocktail?.Image_URL || cocktail?.image_url || cocktail?.image;
  if (image && !isBadCocktailImage(image)) return image;
  const imageId = cocktail?.Image_ID || cocktail?.imageId;
  if (imageId && !isBadCocktailImage(imageId)) {
    const url = getImageUrl(imageId);
    if (!isBadCocktailImage(url)) return url;
  }
  const id = cocktail?.Cocktail_ID || cocktail?.id;
  if (id && id >= 100000 && id < 110000) {
    const url = getImageUrl(`allrecipes_${id - 100000}`);
    if (!isBadCocktailImage(url)) return url;
  }
  return publicAsset('/cocktails_background.webp');
};

const getIngredientName = (item) => (
  item?.Ingredient ||
  item?.ingredient ||
  item?.Ingredient_Name ||
  item?.name ||
  item?.Generic_Name
);

const getIngredientAmount = (item) => {
  const quantity = item?.Quantity || item?.quantity || item?.Amount || item?.amount || '';
  const unit = item?.Unit || item?.unit || item?.Units || '';
  return valueOrSoon(`${quantity} ${unit}`.trim());
};

const nutritionFields = [
  'Calories',
  'Carbohydrates',
  'Protein',
  'Fat',
  'Sugar',
  'Sodium',
  'Cholesterol',
  'Potassium',
  'Calcium',
  'Iron',
  'Vitamin A',
  'Vitamin C'
];

const ACTIONS = [
  'mix', 'shake', 'stir', 'pour', 'garnish', 'muddle', 'blend', 'strain',
  'combine', 'whisk', 'add', 'serve', 'chill', 'fill', 'top', 'squeeze',
  'crush', 'float', 'layer', 'rim', 'shake well', 'stir well'
];

const UTENSILS = [
  'shaker', 'strainer', 'muddler', 'jigger', 'spoon', 'glass', 'glasses',
  'blender', 'pitcher', 'knife', 'peeler', 'grater', 'toothpick', 'tumbler',
  'highball', 'martini glass', 'rocks glass', 'copper mug'
];

const escapeRegex = (str) => str.replace(/[/\-\\^$*+?.()|[\]{}]/g, '\\$&');

function InteractiveInstructions({ text, ingredients, onViewIngredient }) {
  if (!text) return null;

  // Split text by full stop followed by space (or end of text)
  const sentences = text
    .split(/\.(?:\s+|$)/)
    .map(s => s.trim())
    .filter(Boolean)
    .map(s => s.endsWith('.') ? s : s + '.');

  // Prepare ingredients to match (extending single-word base terms to multi-word phrases if present in instructions)
  const rawTerms = ingredients
    .map(item => {
      const name = getIngredientName(item);
      return name && name !== COMING_SOON ? name.trim() : null;
    })
    .filter(Boolean);

  const extendedSet = new Set(rawTerms);
  rawTerms.forEach(term => {
    const lower = term.toLowerCase();
    if (lower === 'lime') {
      extendedSet.add('lime juice');
      extendedSet.add('lime wedge');
      extendedSet.add('lime peel');
      extendedSet.add('lime slice');
    } else if (lower === 'lemon') {
      extendedSet.add('lemon juice');
      extendedSet.add('lemon wedge');
      extendedSet.add('lemon peel');
      extendedSet.add('lemon slice');
    } else if (lower === 'mint') {
      extendedSet.add('mint leaves');
      extendedSet.add('mint leaf');
    } else if (lower === 'orange') {
      extendedSet.add('orange juice');
      extendedSet.add('orange peel');
      extendedSet.add('orange slice');
    } else if (lower === 'pineapple') {
      extendedSet.add('pineapple juice');
    } else if (lower === 'cranberry') {
      extendedSet.add('cranberry juice');
    }
  });

  const ingredientTerms = Array.from(extendedSet).sort((a, b) => b.length - a.length);

  const escapedIngredients = ingredientTerms.map(escapeRegex);
  const escapedActions = ACTIONS.sort((a, b) => b.length - a.length).map(escapeRegex);
  const escapedUtensils = UTENSILS.sort((a, b) => b.length - a.length).map(escapeRegex);

  const patterns = [];
  if (escapedIngredients.length > 0) {
    patterns.push(`(?<ingredient>\\b(${escapedIngredients.join('|')})\\b)`);
  }
  if (escapedActions.length > 0) {
    patterns.push(`(?<action>\\b(${escapedActions.join('|')})\\b)`);
  }
  if (escapedUtensils.length > 0) {
    patterns.push(`(?<utensil>\\b(${escapedUtensils.join('|')})\\b)`);
  }

  const regex = patterns.length > 0 ? new RegExp(patterns.join('|'), 'gi') : null;

  const parseSentence = (sentenceText) => {
    if (!regex) return sentenceText;
    const parts = [];
    let lastIndex = 0;
    const matches = [...sentenceText.matchAll(regex)];

    for (const match of matches) {
      const matchText = match[0];
      const matchIndex = match.index;

      if (matchIndex > lastIndex) {
        parts.push(sentenceText.substring(lastIndex, matchIndex));
      }

      const groups = match.groups || {};
      if (groups.ingredient) {
        let ingredientObj = ingredients.find(item => {
          const name = getIngredientName(item) || '';
          return name.toLowerCase().trim() === matchText.toLowerCase().trim();
        });
        if (!ingredientObj) {
          const baseName = matchText.toLowerCase().split(' ')[0];
          ingredientObj = ingredients.find(item => {
            const name = (getIngredientName(item) || '').toLowerCase().trim();
            return name === baseName || matchText.toLowerCase().includes(name);
          });
        }
        const id = ingredientObj?.Ingredient_ID || ingredientObj?.id || matchText;

        if (id) {
          parts.push(
            <button
              key={matchIndex}
              type="button"
              onClick={() => onViewIngredient && onViewIngredient(id)}
              className="text-accent-coral font-bold hover:underline cursor-pointer transition-all inline-block align-baseline"
            >
              {matchText}
            </button>
          );
        } else {
          parts.push(
            <span key={matchIndex} className="text-accent-coral font-semibold">
              {matchText}
            </span>
          );
        }
      } else if (groups.action) {
        parts.push(
          <span key={matchIndex} className="text-blue-600 dark:text-blue-400 font-semibold px-0.5">
            {matchText}
          </span>
        );
      } else if (groups.utensil) {
        parts.push(
          <span key={matchIndex} className="text-emerald-600 dark:text-emerald-450 font-semibold px-0.5">
            {matchText}
          </span>
        );
      } else {
        parts.push(matchText);
      }

      lastIndex = matchIndex + matchText.length;
    }

    if (lastIndex < sentenceText.length) {
      parts.push(sentenceText.substring(lastIndex));
    }

    return parts;
  };

  return (
    <div className="space-y-3.5 text-left">
      {sentences.map((sentence, idx) => (
        <div key={idx} className="flex items-start gap-3.5 px-4.5 py-4 rounded-2xl bg-white/45 dark:bg-zinc-900/40 border border-white/50 dark:border-zinc-800/70 shadow-sm transition-all duration-300 hover:bg-white/55 dark:hover:bg-zinc-900/60">
          <span className="flex-shrink-0 w-6 h-6 rounded-full bg-accent-coral/10 text-accent-coral flex items-center justify-center text-xs font-black select-none border border-accent-coral/20">
            {idx + 1}
          </span>
          <p className="text-sm leading-6 text-ink-muted dark:text-zinc-350 font-semibold pt-0.5 flex-grow">
            {parseSentence(sentence)}
          </p>
        </div>
      ))}
    </div>
  );
}

const processIngredientsList = (rawList) => {
  if (!Array.isArray(rawList) || rawList.length === 0) return [];

  const map = new Map();

  for (const item of rawList) {
    const name = getIngredientName(item);
    if (!name || name === COMING_SOON) continue;

    const key = name.toLowerCase().trim();
    const qtyRaw = (item?.Quantity || item?.quantity || item?.Amount || item?.amount || '').toString().trim();
    const unitRaw = (item?.Unit || item?.unit || item?.Units || '').toString().trim();

    let numVal = parseFloat(qtyRaw);
    if (isNaN(numVal)) {
      const fracMatch = qtyRaw.match(/(\d+)?\s*(\d+)\/(\d+)/);
      if (fracMatch) {
        const whole = parseFloat(fracMatch[1] || 0);
        const num = parseFloat(fracMatch[2]);
        const den = parseFloat(fracMatch[3]);
        if (den !== 0) numVal = whole + (num / den);
      }
    }

    if (map.has(key)) {
      const existing = map.get(key);
      existing.count += 1;
      if (!isNaN(numVal) && numVal > 0) {
        existing.totalQuantity = (existing.totalQuantity || 0) + numVal;
      }
    } else {
      map.set(key, {
        ...item,
        originalName: name,
        unit: unitRaw,
        quantityStr: qtyRaw,
        totalQuantity: !isNaN(numVal) && numVal > 0 ? numVal : null,
        count: 1
      });
    }
  }

  return Array.from(map.values()).map((item) => {
    const name = item.originalName;
    const nameLower = name.toLowerCase();
    const nameFormatted = name.charAt(0).toUpperCase() + name.slice(1);
    const hasUnit = Boolean(item.unit && item.unit.trim());

    let qtyText = '';
    if (item.totalQuantity !== null && item.totalQuantity > 0) {
      if (item.totalQuantity === 0.5) {
        qtyText = 'half';
      } else {
        qtyText = Number.isInteger(item.totalQuantity)
          ? String(item.totalQuantity)
          : item.totalQuantity.toFixed(1).replace(/\.0$/, '');
      }
    } else if (item.quantityStr) {
      const q = item.quantityStr.trim();
      if (q === '0.5' || q === '1/2') {
        qtyText = 'half';
      } else {
        qtyText = q;
      }
    }

    let formattedText = '';
    if (qtyText) {
      if (hasUnit) {
        formattedText = `${qtyText} ${item.unit.trim()} of ${nameLower}`;
      } else {
        formattedText = `${qtyText} ${nameLower}`;
      }
    } else if (item.count > 1) {
      formattedText = `${item.count} ${nameLower}`;
    } else {
      formattedText = nameFormatted;
    }

    return {
      ...item,
      formattedText,
      displayName: nameFormatted
    };
  });
};

function InfoTile({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl bg-white/55 dark:bg-zinc-900/60 border border-white/60 dark:border-zinc-800/80 p-4 flex items-start gap-3">
      <div className="w-9 h-9 rounded-xl bg-accent-coral/10 text-accent-coral flex items-center justify-center shrink-0">
        <Icon size={17} />
      </div>
      <div className="min-w-0">
        <p className="text-[9px] uppercase tracking-widest font-extrabold text-ink-muted dark:text-zinc-500">
          {label}
        </p>
        <p className="text-sm font-extrabold text-ink dark:text-zinc-100 leading-snug break-words">
          {valueOrSoon(value)}
        </p>
      </div>
    </div>
  );
}

const COCKTAIL_DESCRIPTIONS = {
  'the real mojito': 'A quintessential Cuban classic featuring crisp rum, freshly muddled mint leaves, vibrant lime juice, and sugar topped with chilled sparkling soda.',
  'mojito': 'A quintessential Cuban classic featuring crisp rum, freshly muddled mint leaves, vibrant lime juice, and sugar topped with chilled sparkling soda.',
  'margarita': 'An iconic cocktail blending premium tequila, fresh lime juice, and orange liqueur served with a salted rim for a balanced sweet-and-sour profile.',
  'old fashioned': 'A timeless spirit-forward cocktail combining rich whiskey, dashes of aromatic bitters, and a touch of sugar garnished with an orange peel.',
  'whiskey sour': 'A harmonious balance of smooth whiskey, fresh lemon juice, and simple syrup shaken until silky and cold.',
  'martini': 'A sophisticated, crystal-clear cocktail crafted with fine gin or vodka and dry vermouth, served chilled with an olive or lemon twist.',
  'espresso martini': 'A decadent coffee cocktail combining rich espresso, smooth vodka, and coffee liqueur topped with a velvety crema layer.',
  'dirty martini': 'A savory twist on the classic martini featuring gin or vodka, dry vermouth, and a splash of olive brine garnished with green olives.',
  'daiquiri': 'A crisp tropical classic combining light rum, fresh lime juice, and simple syrup shaken over ice.',
  'paloma': 'A refreshing Mexican highball made with tequila, fresh lime juice, and sparkling grapefruit soda.',
  'penicillin': 'A modern classic scotch cocktail featuring blended scotch, lemon juice, honey-ginger syrup, and a smoky Islay scotch float.',
  'aperix spritz': 'A light, sparkling Italian aperitif blending bittersweet liqueur, prosecco, and a splash of soda served over ice.'
};

const getCocktailDescription = (cocktail, ingredientsList = []) => {
  const explicitDesc = cocktail?.Description || cocktail?.description || cocktail?.Summary || cocktail?.summary || cocktail?.Overview || cocktail?.overview || cocktail?.notes || cocktail?.Notes;
  if (explicitDesc && String(explicitDesc).trim().length > 10 && !explicitDesc.includes('No description')) {
    return String(explicitDesc).trim();
  }

  const titleLower = (cocktail?.Cocktail_Title || cocktail?.title || cocktail?.name || '').toLowerCase().trim();
  if (COCKTAIL_DESCRIPTIONS[titleLower]) {
    return COCKTAIL_DESCRIPTIONS[titleLower];
  }

  const category = cocktail?.Categories || cocktail?.Category || cocktail?.category || 'Cocktail';
  const topIngs = ingredientsList
    .map(i => getIngredientName(i))
    .filter(name => name && name !== COMING_SOON)
    .slice(0, 3)
    .join(', ');

  const titleStr = cocktail?.Cocktail_Title || cocktail?.title || cocktail?.name || 'This cocktail';
  if (topIngs) {
    return `${titleStr} is a signature ${category.toLowerCase()} cocktail prepared with ${topIngs}. Crafted to deliver a harmonious balance of distinct flavors and aromas.`;
  }
  return `${titleStr} is a featured ${category.toLowerCase()} cocktail in our collection, renowned for its rich flavor profile and balanced mixology craftsmanship.`;
};

export function CocktailDetail({ cocktailRef, onBack, onViewIngredient }) {
  const fetchDetail = useCallback(() => {
    const id = cocktailRef?.Cocktail_ID || cocktailRef?.id;
    const title = cocktailRef?.Cocktail_Title || cocktailRef?.title || cocktailRef?.name || cocktailRef;

    if (!id && !title) {
      return Promise.reject(new Error('No cocktail selected.'));
    }

    return apiClient.get('/cocktails/detail', {
      params: {
        id,
        title
      }
    });
  }, [cocktailRef]);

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
            Back to Cocktails
          </Button>
        </div>
      </div>
    );
  }

  const cocktail = data?.cocktail || firstRecord(data) || {};
  const ingredients = listFrom(data?.ingredients);
  const processedIngredients = processIngredientsList(ingredients);
  const nutrition = firstRecord(data?.nutrition) || {};
  const title = getTitle(cocktail);
  const image = getImage(cocktail);
  const instructions = cocktail.Instructions || cocktail.instructions;
  const description = getCocktailDescription(cocktail, ingredients);

  const availableNutritionFields = nutritionFields.filter((field) => {
    const val = nutrition[field] || nutrition[field.replaceAll(' ', '_')] || nutrition[field.toLowerCase()];
    return isAvailable(val);
  });

  return (
    <div className="w-full pt-16 animate-fade-in flex flex-col min-h-screen">
      
      {/* Redesigned Blurry Split Header */}
      <section className="relative min-h-[440px] flex items-center overflow-hidden py-12">
        {/* Blurry background image backdrop */}
        <div className="absolute inset-0 pointer-events-none select-none overflow-hidden">
          <img
            src={image}
            alt=""
            className="w-full h-full object-cover opacity-60 dark:opacity-40 blur-[60px] scale-110"
            onError={(e) => {
              e.currentTarget.src = publicAsset('/cocktails_background.webp');
            }}
          />
          <div className="absolute inset-0 bg-cream/10 dark:bg-zinc-950/60" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-cream dark:from-zinc-950 to-transparent" />
        </div>

        <div className="relative max-w-6xl w-full mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-8 z-10">
          <div className="flex-grow text-left space-y-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-ink/75 hover:text-ink dark:text-zinc-300 dark:hover:text-white transition-colors"
            >
              <ArrowLeft size={15} />
              Back to Cocktails
            </button>

            <div className="space-y-3">
              {isAvailable(cocktail.Categories || cocktail.Category || cocktail.category) && (
                <span className="inline-block px-3 py-1 rounded-full bg-white/30 dark:bg-white/10 text-xs font-bold uppercase tracking-wider text-ink/80 dark:text-zinc-200 border border-ink/10 dark:border-white/15">
                  {cocktail.Categories || cocktail.Category || cocktail.category}
                </span>
              )}
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-ink dark:text-white">
                {title}
              </h1>

              {/* Ratings and Votes */}
              {isAvailable(cocktail.Ratings || cocktail.rating) && parseFloat(cocktail.Ratings || cocktail.rating) > 0 && (
                <div className="flex items-center gap-2 text-base md:text-lg font-extrabold mt-2 select-none">
                  <Star className="text-amber-400 fill-amber-400 shrink-0" size={20} />
                  <span className="text-amber-600 dark:text-amber-400 font-extrabold">
                    {parseFloat(cocktail.Ratings || cocktail.rating).toFixed(1)}
                  </span>
                  {isAvailable(cocktail.Votes || cocktail.votes) && (
                    <span className="text-ink-muted dark:text-zinc-300 font-medium">({cocktail.Votes || cocktail.votes} votes)</span>
                  )}
                </div>
              )}

              {/* Cocktail Description under name and rating */}
              <p className="text-sm md:text-base text-ink/80 dark:text-zinc-300 max-w-2xl leading-relaxed mt-2 font-medium">
                {description}
              </p>
            </div>
          </div>

          {/* Clean Rounded Card Image container */}
          <div className="w-full max-w-[400px] h-60 sm:h-64 rounded-[2.5rem] overflow-hidden shadow-2xl dark:shadow-black/50 border border-white/40 dark:border-zinc-800/40 shrink-0 flex items-center justify-center select-none group bg-white/10 dark:bg-black/20 backdrop-blur-xs">
            <img
              src={image}
              alt={title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-103"
              onError={(event) => {
                event.currentTarget.src = publicAsset('/cocktails_background.webp');
              }}
            />
          </div>
        </div>
      </section>

      <div className="max-w-6xl w-full mx-auto px-6 py-12 flex flex-col gap-10">
        {/* Metadata Tiles - only render available fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {isAvailable(cocktail.Categories || cocktail.Category || cocktail.category) && (
            <InfoTile icon={Martini} label="Category" value={cocktail.Categories || cocktail.Category || cocktail.category} />
          )}
          {isAvailable(cocktail.Servings || cocktail.Yield || cocktail.yield) && (
            <InfoTile icon={Users} label="Servings" value={cocktail.Servings || cocktail.Yield || cocktail.yield} />
          )}
          {isAvailable(cocktail.Prep_Time || cocktail.prepTime) && (
            <InfoTile icon={Clock} label="Prep Time" value={cocktail.Prep_Time || cocktail.prepTime} />
          )}
          {isAvailable(cocktail.Cook_Time || cocktail.cookTime) && (
            <InfoTile icon={Clock} label="Cook Time" value={cocktail.Cook_Time || cocktail.cookTime} />
          )}
          {isAvailable(cocktail.Total_Time || cocktail.totalTime) && (
            <InfoTile icon={Clock} label="Total Time" value={cocktail.Total_Time || cocktail.totalTime} />
          )}
          {isAvailable(nutrition.Calories || nutrition.calories) && (
            <InfoTile icon={Flame} label="Calories" value={nutrition.Calories || nutrition.calories} />
          )}
        </div>

        {/* Instructions Section - stacked vertically */}
        <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80">
          <div className="flex items-center gap-2 mb-5">
            <h2 className="text-xl font-extrabold text-ink dark:text-zinc-100">Instructions</h2>
          </div>
          <InteractiveInstructions
            text={instructions}
            ingredients={ingredients}
            onViewIngredient={onViewIngredient}
          />
        </GlassCard>

        {/* Ingredients Used Section - Task 10 */}
        <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80">
          <h2 className="text-xl font-extrabold text-ink dark:text-zinc-100 mb-5">
            Ingredients Used
          </h2>

          {processedIngredients.length > 0 ? (
            <div className="space-y-2">
              {processedIngredients.map((item, index) => {
                const id = item?.Ingredient_ID || item?.id;
                const targetId = id || item.originalName;
                const hasFlavorMapping = item?.hasFlavorMapping;

                return (
                  <div
                    key={`${item.displayName}-${index}`}
                    className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-white/45 dark:bg-zinc-900/60 border border-white/50 dark:border-zinc-800/70 transition-all duration-300"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {targetId ? (
                        <button
                          type="button"
                          onClick={() => onViewIngredient && onViewIngredient(targetId)}
                          className="text-sm font-bold text-accent-coral hover:underline cursor-pointer text-left truncate"
                        >
                          {item.formattedText}
                        </button>
                      ) : (
                        <span className="text-sm font-bold text-ink dark:text-zinc-200 truncate">
                          {item.formattedText}
                        </span>
                      )}
                      {hasFlavorMapping && (
                        <div className="relative group flex items-center shrink-0">
                          <CheckCircle size={14} className="text-blue-500 fill-blue-500/10 cursor-help" />
                          <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max scale-0 group-hover:scale-100 transition-all duration-150 rounded-lg bg-zinc-900/95 dark:bg-zinc-800 border border-zinc-800 text-[10px] font-bold text-white px-2 py-1 shadow-lg leading-none z-10">
                            Flavor mapping available
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm font-semibold text-ink-muted dark:text-zinc-400">{COMING_SOON}</p>
          )}
        </GlassCard>

        {/* Nutritional Information Section - forced to strictly two columns */}
        {availableNutritionFields.length > 0 && (
          <GlassCard className="p-6 md:p-8 border border-white/50 dark:border-zinc-800/80">
            <h2 className="text-2xl font-extrabold text-ink dark:text-zinc-100 mb-6">
              Nutritional Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {availableNutritionFields.map((field) => (
                <div key={field} className="rounded-2xl bg-white/45 dark:bg-zinc-900/60 border border-white/50 dark:border-zinc-800/70 px-5 py-4">
                  <p className="text-[10px] uppercase tracking-widest font-extrabold text-ink-muted dark:text-zinc-500">
                    {field}
                  </p>
                  <p className="text-lg font-extrabold text-ink dark:text-zinc-100 mt-1.5">
                    {valueOrSoon(nutrition[field] || nutrition[field.replaceAll(' ', '_')] || nutrition[field.toLowerCase()])}
                  </p>
                </div>
              ))}
            </div>
          </GlassCard>
        )}
      </div>
    </div>
  );
}

export default CocktailDetail;
