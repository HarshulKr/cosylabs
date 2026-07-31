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
const getImage = (cocktail) => {
  const image = cocktail?.Image_URL || cocktail?.image_url || cocktail?.image;
  if (image) return image;
  const imageId = cocktail?.Image_ID || cocktail?.imageId;
  return getImageUrl(imageId);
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

  // Prepare ingredients to match
  const ingredientTerms = ingredients
    .map(item => {
      const name = getIngredientName(item);
      return name && name !== COMING_SOON ? name.trim() : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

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
        const ingredientObj = ingredients.find(item => {
          const name = getIngredientName(item) || '';
          return name.toLowerCase().trim() === matchText.toLowerCase().trim();
        });
        const id = ingredientObj?.Ingredient_ID || ingredientObj?.id || getIngredientName(ingredientObj);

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
  const nutrition = firstRecord(data?.nutrition) || {};
  const title = getTitle(cocktail);
  const image = getImage(cocktail);
  const instructions = cocktail.Instructions || cocktail.instructions;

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

              {/* Ratings and Votes with dark theme contrast compatibility */}
              {isAvailable(cocktail.Ratings || cocktail.rating) && (
                <div className="flex items-center gap-2 text-ink/80 dark:text-zinc-150 text-base md:text-lg font-extrabold mt-2 select-none">
                  <Star className="text-amber-550 fill-amber-500" size={20} />
                  <span>{parseFloat(cocktail.Ratings || cocktail.rating).toFixed(1)}</span>
                  {isAvailable(cocktail.Votes || cocktail.votes) && (
                    <span className="text-ink-muted dark:text-zinc-450 font-medium">({cocktail.Votes || cocktail.votes} votes)</span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Clean Rounded Card Image container - matches screenshot 2 */}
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

        {/* Ingredients Used Section - stacked vertically */}
        <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80">
          <h2 className="text-xl font-extrabold text-ink dark:text-zinc-100 mb-5">
            Ingredients Used
          </h2>

          {ingredients.length > 0 ? (
            <div className="space-y-2">
              {ingredients.map((item, index) => {
                const ingredientName = getIngredientName(item);
                const id = item?.Ingredient_ID || item?.id;
                const targetId = id || ingredientName;
                const hasFlavorMapping = item?.hasFlavorMapping;

                return (
                  <div
                    key={`${ingredientName || 'ingredient'}-${index}`}
                    className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-white/45 dark:bg-zinc-900/60 border border-white/50 dark:border-zinc-800/70 transition-all duration-300"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {targetId ? (
                        <button
                          type="button"
                          onClick={() => onViewIngredient && onViewIngredient(targetId)}
                          className="text-sm font-bold text-accent-coral hover:underline cursor-pointer text-left truncate"
                        >
                          {valueOrSoon(ingredientName)}
                        </button>
                      ) : (
                        <span className="text-sm font-bold text-ink dark:text-zinc-200 truncate">
                          {valueOrSoon(ingredientName)}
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
                    <span className="text-xs font-semibold text-ink-muted dark:text-zinc-500 text-right shrink-0">
                      {getIngredientAmount(item)}
                    </span>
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
