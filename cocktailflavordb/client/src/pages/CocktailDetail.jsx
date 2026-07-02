import React, { useCallback } from 'react';
import { ArrowLeft, Clock, Flame, ListChecks, Martini, Star, Users } from 'lucide-react';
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
  const instructions = valueOrSoon(cocktail.Instructions || cocktail.instructions);

  return (
    <div className="w-full pt-16 animate-fade-in flex flex-col min-h-screen">
      <section className="relative min-h-[420px] flex items-end overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={image}
            alt={title}
            className="w-full h-full object-cover"
            onError={(event) => {
              event.currentTarget.src = publicAsset('/cocktails_background.webp');
            }}
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/15" />

        <div className="relative max-w-6xl w-full mx-auto px-6 py-10 text-white">
          <button
            type="button"
            onClick={onBack}
            className="mb-8 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-zinc-200 hover:text-white transition-colors"
          >
            <ArrowLeft size={15} />
            Back to Cocktails
          </button>

          <div className="max-w-3xl space-y-3">
            <span className="text-[10px] uppercase tracking-widest font-extrabold text-accent-coral">
              Cocktail Details
            </span>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight">
              {title}
            </h1>
            <p className="text-sm text-zinc-200 max-w-2xl leading-relaxed">
              {valueOrSoon(cocktail.Categories || cocktail.Category || cocktail.category)}
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-6xl w-full mx-auto px-6 py-12 flex flex-col gap-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <InfoTile icon={Martini} label="Category" value={cocktail.Categories || cocktail.Category || cocktail.category} />
          <InfoTile icon={Users} label="Yield" value={cocktail.Servings || cocktail.Yield || cocktail.yield} />
          <InfoTile icon={Clock} label="Prep Time" value={cocktail.Prep_Time || cocktail.prepTime} />
          <InfoTile icon={Clock} label="Cook Time" value={cocktail.Cook_Time || cocktail.cookTime} />
          <InfoTile icon={Clock} label="Total Time" value={cocktail.Total_Time || cocktail.totalTime} />
          <InfoTile icon={Star} label="Rating" value={cocktail.Ratings || cocktail.rating} />
          <InfoTile icon={Star} label="Votes" value={cocktail.Votes || cocktail.votes} />
          <InfoTile icon={Flame} label="Calories" value={nutrition.Calories || nutrition.calories} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-6">
          <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80">
            <div className="flex items-center gap-2 mb-5">
              <ListChecks size={18} className="text-accent-coral" />
              <h2 className="text-xl font-extrabold text-ink dark:text-zinc-100">Instructions</h2>
            </div>
            <p className="text-sm leading-7 text-ink-muted dark:text-zinc-400 whitespace-pre-line">
              {instructions}
            </p>
          </GlassCard>

          <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80">
            <h2 className="text-xl font-extrabold text-ink dark:text-zinc-100 mb-5">
              Ingredients Used
            </h2>

            {ingredients.length > 0 ? (
              <div className="space-y-2">
                {ingredients.map((item, index) => {
                  const ingredientName = getIngredientName(item);
                  const id = item?.Ingredient_ID || item?.id;
                  return (
                    <div
                      key={`${ingredientName || 'ingredient'}-${index}`}
                      onClick={() => id && onViewIngredient && onViewIngredient(id)}
                      className={`flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-white/45 dark:bg-zinc-900/60 border border-white/50 dark:border-zinc-800/70 transition-all duration-300 ${
                        id
                          ? 'hover:border-accent-coral/30 hover:bg-accent-coral/5 cursor-pointer'
                          : ''
                      }`}
                    >
                      <span className="text-sm font-bold text-ink dark:text-zinc-200">
                        {valueOrSoon(ingredientName)}
                      </span>
                      <span className="text-xs font-semibold text-ink-muted dark:text-zinc-500 text-right">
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
        </div>

        <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80">
          <h2 className="text-xl font-extrabold text-ink dark:text-zinc-100 mb-5">
            Nutritional Information
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {nutritionFields.map((field) => (
              <div key={field} className="rounded-xl bg-white/45 dark:bg-zinc-900/60 border border-white/50 dark:border-zinc-800/70 p-4">
                <p className="text-[9px] uppercase tracking-widest font-extrabold text-ink-muted dark:text-zinc-500">
                  {field}
                </p>
                <p className="text-sm font-extrabold text-ink dark:text-zinc-100 mt-1">
                  {valueOrSoon(nutrition[field] || nutrition[field.replaceAll(' ', '_')] || nutrition[field.toLowerCase()])}
                </p>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}

export default CocktailDetail;
