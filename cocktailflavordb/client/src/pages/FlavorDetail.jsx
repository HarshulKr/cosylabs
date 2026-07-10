import React, { useCallback, useState, useRef } from 'react';
import { ArrowLeft, ExternalLink, Atom, HelpCircle, Thermometer, Weight, Droplet, ArrowRight, X, RefreshCw } from 'lucide-react';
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

const formatFormula = (formula) => {
  if (!formula || formula === 'N/A') return 'N/A';
  const parts = formula.split(/(\d+)/);
  return parts.map((part, index) => {
    if (/^\d+$/.test(part)) {
      return <sub key={index}>{part}</sub>;
    }
    return part;
  });
};

const getCocktailImage = (cocktail) => {
  if (cocktail.image) return cocktail.image;
  const imageId = cocktail.image_id || cocktail.Image_ID || cocktail.imageId;
  if (imageId) return getImageUrl(imageId);
  
  const id = cocktail.id || cocktail.Cocktail_ID;
  if (id && id >= 100000 && id < 110000) {
    return getImageUrl(`allrecipes_${id - 100000}`);
  }
  return publicAsset('/logo.png');
};

const getIngredientImage = (ing) => {
  if (ing.image) return ing.image;
  
  const id = Number(ing.id || ing.Ingredient_ID);
  if (id === 0) return 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8b/Lime_Blossom.jpg/220px-Lime_Blossom.jpg';
  if (id === 2) return 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e4/P1030323.JPG/250px-P1030323.JPG';
  if (id === 3) return 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/Orange_juice_1_edit1.jpg/220px-Orange_juice_1_edit1.jpg';
  if (id === 4) return 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/DecaturGins.jpg/250px-DecaturGins.jpg';
  
  return publicAsset('/ingredient_placeholder.jpg');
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
        <p className="text-sm font-extrabold text-ink dark:text-zinc-150 leading-snug break-words">
          {valueOrSoon(value)}
        </p>
      </div>
    </div>
  );
}

export function FlavorDetail({ pubchemId, onBack, onViewCocktail, onViewIngredient }) {
  const [ingredientsPage, setIngredientsPage] = useState(1);
  const [cocktailsPage, setCocktailsPage] = useState(1);

  const fetchDetail = useCallback(() => {
    if (!pubchemId) {
      return Promise.reject(new Error('No flavor compound selected.'));
    }
    return apiClient.get(`/flavors/${pubchemId}`);
  }, [pubchemId]);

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
            Back to Compounds
          </Button>
        </div>
      </div>
    );
  }

  const compound = data?.compound || {};
  const cocktails = data?.cocktails || [];
  const ingredients = data?.ingredients || [];

  const commonName = compound.common_name || 'Unknown Compound';
  const pubchemLink = `https://pubchem.ncbi.nlm.nih.gov/compound/${compound.pubchem_id}`;
  const formula = compound.chemical_formula || 'N/A';
  const molecularWeight = compound.molecular_weight ? `${compound.molecular_weight} g/mol` : 'N/A';

  // Ingredients pagination
  const INGREDIENTS_PER_PAGE = 4;
  const totalIngredientsPages = Math.max(1, Math.ceil(ingredients.length / INGREDIENTS_PER_PAGE));
  const startIngredientsIndex = (ingredientsPage - 1) * INGREDIENTS_PER_PAGE;
  const paginatedIngredients = ingredients.slice(startIngredientsIndex, startIngredientsIndex + INGREDIENTS_PER_PAGE);

  // Cocktails pagination
  const COCKTAILS_PER_PAGE = 4;
  const totalCocktailsPages = Math.max(1, Math.ceil(cocktails.length / COCKTAILS_PER_PAGE));
  const startCocktailsIndex = (cocktailsPage - 1) * COCKTAILS_PER_PAGE;
  const paginatedCocktails = cocktails.slice(startCocktailsIndex, startCocktailsIndex + COCKTAILS_PER_PAGE);

  return (
    <div className="w-full pt-20 pb-16 animate-fade-in flex flex-col min-h-screen">
      
      {/* Back button header */}
      <section className="max-w-6xl w-full mx-auto px-6 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-colors"
        >
          <ArrowLeft size={15} />
          Back to Compounds
        </button>
      </section>

      {/* VERTICAL PAGE LAYOUT */}
      <div className="max-w-6xl w-full mx-auto px-6 flex flex-col gap-8">
        
        {/* 1. Flavor Compound Details (Full width row with image, title, and description) */}
        <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 flex flex-col md:flex-row gap-6 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-left">
          <div className="w-full md:w-64 h-48 rounded-2xl overflow-hidden bg-white dark:bg-zinc-950 flex items-center justify-center p-3 select-none border border-zinc-200/50 dark:border-zinc-800/40 relative shadow-inner shrink-0">
            <img
              src={`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${compound.pubchem_id}/PNG`}
              alt={`${commonName} chemical structure`}
              className="max-h-full max-w-full object-contain dark:invert transition-all duration-300"
              onError={(e) => {
                e.target.src = publicAsset('/flavor_placeholder.jpg');
              }}
            />
          </div>
          <div className="flex flex-col justify-between py-1 flex-grow gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-ink dark:text-zinc-100">
                  {commonName}
                </h1>
                {compound.classification && (
                  <span className="text-[10px] font-bold px-3 py-1.5 rounded-full bg-blue-500/10 text-blue-500 dark:text-cyan-400 border border-blue-500/20 uppercase tracking-widest shrink-0">
                    {compound.classification}
                  </span>
                )}
              </div>
              
              {compound.description && (
                <div className="border-l-4 border-accent-coral bg-white/40 dark:bg-zinc-900/40 p-4 text-ink-muted dark:text-zinc-300 rounded-r-xl text-xs leading-relaxed font-medium shadow-sm">
                  {compound.description}
                </div>
              )}
            </div>

            {compound.flavor_profile && compound.flavor_profile.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {compound.flavor_profile.map((profileTag, idx) => (
                  <span
                    key={idx}
                    className="text-[9px] font-extrabold px-2.5 py-1 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 uppercase tracking-wider border border-zinc-200/10 dark:border-zinc-700/30"
                  >
                    {profileTag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </GlassCard>

        {/* 2. Chemical Information (Grid of InfoTiles) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <InfoTile icon={Weight} label="Mol. Weight" value={molecularWeight} />
          <InfoTile icon={Thermometer} label="Boiling Point" value={compound.boiling_point} />
          <InfoTile icon={Droplet} label="Density" value={compound.density} />
          
          {/* PubChem ID Link Tile */}
          <div className="rounded-2xl bg-white/55 dark:bg-zinc-900/60 border border-white/60 dark:border-zinc-800/80 p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-accent-coral/10 text-accent-coral flex items-center justify-center shrink-0">
              <Atom size={17} />
            </div>
            <div className="min-w-0">
              <p className="text-[9px] uppercase tracking-widest font-extrabold text-ink-muted dark:text-zinc-500">
                PubChem ID
              </p>
              <a
                href={pubchemLink}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-extrabold text-blue-500 hover:text-accent-coral dark:text-cyan-400 dark:hover:text-white transition-all leading-snug flex items-center gap-1 mt-0.5"
              >
                {compound.pubchem_id}
                <ExternalLink size={11} />
              </a>
            </div>
          </div>
        </div>

        {/* 3. Found in Ingredients (Horizontal gallery with pagination) */}
        <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-left space-y-6">
          <div className="border-b border-zinc-250/20 dark:border-zinc-800/40 pb-3 flex justify-between items-center">
            <h3 className="text-sm uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500">
              Found in Ingredients ({ingredients.length})
            </h3>
          </div>

          {ingredients.length === 0 ? (
            <div className="rounded-2xl p-6 border border-zinc-200/50 dark:border-zinc-800/40 bg-white/20 dark:bg-zinc-900/20 text-center text-xs text-zinc-400 italic">
              No associated ingredients found
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {paginatedIngredients.map((ing) => (
                  <div
                    key={ing.id}
                    onClick={() => onViewIngredient && onViewIngredient(ing.id)}
                    className="flex flex-col p-3 border border-zinc-150 dark:border-zinc-800/80 rounded-[1.5rem] bg-white dark:bg-zinc-900 cursor-pointer group/card hover:border-accent-coral/40 hover:shadow-xl hover:scale-[1.015] transition-all duration-300 min-h-[220px] justify-between text-center select-none"
                  >
                    <div className="space-y-3">
                      <div className="w-full h-28 rounded-xl overflow-hidden relative shadow-inner">
                        <img
                          src={getIngredientImage(ing)}
                          alt={ing.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover/card:scale-105 transition-all duration-500"
                          onError={(e) => {
                            e.target.src = publicAsset('/ingredient_placeholder.jpg');
                          }}
                        />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <h4 className="text-xs font-bold text-ink dark:text-zinc-200 truncate capitalize leading-tight">
                          {ing.name}
                        </h4>
                        <span className="text-[8px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-extrabold truncate">
                          {ing.category || 'Ingredient'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-extrabold text-accent-coral mt-3">
                      <span>View Details</span>
                      <ArrowRight size={10} className="group-hover/card:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalIngredientsPages > 1 && (
                <div className="flex items-center justify-center gap-4 pt-4 border-t border-zinc-200/10 dark:border-zinc-800/20 select-none">
                  <Button
                    variant="glass"
                    disabled={ingredientsPage === 1}
                    onClick={() => setIngredientsPage(ingredientsPage - 1)}
                    className="py-1 px-3 text-xs font-semibold uppercase tracking-wider"
                  >
                    Previous
                  </Button>
                  <span className="text-xs font-bold text-ink dark:text-zinc-300">
                    Page {ingredientsPage} / {totalIngredientsPages}
                  </span>
                  <Button
                    variant="glass"
                    disabled={ingredientsPage >= totalIngredientsPages}
                    onClick={() => setIngredientsPage(ingredientsPage + 1)}
                    className="py-1 px-3 text-xs font-semibold uppercase tracking-wider"
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </GlassCard>

        {/* 4. Related Cocktails (Horizontal gallery with pagination) */}
        <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl text-left space-y-6">
          <div className="border-b border-zinc-250/20 dark:border-zinc-800/40 pb-3 flex justify-between items-center">
            <h3 className="text-sm uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500">
              Related Cocktails ({cocktails.length})
            </h3>
          </div>

          {cocktails.length === 0 ? (
            <div className="rounded-2xl p-6 border border-zinc-200/50 dark:border-zinc-800/40 bg-white/20 dark:bg-zinc-900/20 text-center text-xs text-zinc-400 italic">
              No related cocktails found
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                {paginatedCocktails.map((cocktail) => (
                  <div
                    key={cocktail.id}
                    onClick={() => onViewCocktail && onViewCocktail(cocktail)}
                    className="flex flex-col p-3 border border-zinc-150 dark:border-zinc-800/80 rounded-[1.5rem] bg-white dark:bg-zinc-900 cursor-pointer group/card hover:border-accent-coral/40 hover:shadow-xl hover:scale-[1.015] transition-all duration-300 min-h-[220px] justify-between text-center select-none"
                  >
                    <div className="space-y-3">
                      <div className="w-full h-28 rounded-xl overflow-hidden relative shadow-inner">
                        <img
                          src={getCocktailImage(cocktail)}
                          alt={cocktail.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover/card:scale-105 transition-all duration-500"
                          onError={(e) => {
                            e.target.src = publicAsset('/logo.png');
                          }}
                        />
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <h4 className="text-xs font-bold text-ink dark:text-zinc-200 truncate capitalize leading-tight">
                          {cocktail.name}
                        </h4>
                        <span className="text-[8px] text-ink-muted dark:text-zinc-500 uppercase tracking-widest font-extrabold truncate">
                          {cocktail.category || 'Cocktail'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-extrabold text-accent-coral mt-3">
                      <span>View Recipe</span>
                      <ArrowRight size={10} className="group-hover/card:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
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

export default FlavorDetail;
