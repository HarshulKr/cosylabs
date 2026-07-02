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
  const imageId = cocktail.Image_ID || cocktail.image_id || cocktail.imageId;
  if (imageId) return getImageUrl(imageId);
  
  const id = cocktail.Cocktail_ID || cocktail.id;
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
  const [activeIngredient, setActiveIngredient] = useState(null);
  const [modalCocktails, setModalCocktails] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const modalAbortRef = useRef(null);

  const fetchDetail = useCallback(() => {
    if (!pubchemId) {
      return Promise.reject(new Error('No flavor compound selected.'));
    }
    return apiClient.get(`/flavors/${pubchemId}`);
  }, [pubchemId]);

  const { data, loading, error, execute } = useApi(fetchDetail);

  const viewCocktailsForIngredient = async (ingredientName) => {
    if (modalAbortRef.current) {
      modalAbortRef.current.abort();
    }
    const controller = new AbortController();
    modalAbortRef.current = controller;

    setActiveIngredient(ingredientName);
    setModalLoading(true);
    setModalCocktails([]);
    try {
      const response = await apiClient.post('/cocktails/search/ingredients', {
        used: [ingredientName],
        notUsed: [],
        page: 1
      }, {
        signal: controller.signal
      });

      if (controller.signal.aborted) return;

      let list = [];
      if (Array.isArray(response)) {
        list = response;
      } else if (response && typeof response === 'object') {
        list = response.payload || response.results || response.data || [];
      }

      setModalCocktails(Array.isArray(list) ? list.slice(0, 10) : []);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Failed to load cocktails for ingredient:', err.message);
      }
    } finally {
      if (!controller.signal.aborted) {
        setModalLoading(false);
      }
    }
  };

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

  return (
    <div className="w-full pt-20 pb-16 animate-fade-in flex flex-col min-h-screen">
      
      {/* 1. HEADER SECTION */}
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

      {/* 2. MAIN GRID LAYOUT */}
      <div className="max-w-6xl w-full mx-auto px-6 grid grid-cols-1 lg:grid-cols-[0.8fr_1.2fr] gap-8">
        
        {/* LEFT COLUMN: CHEMICAL METRICS */}
        <div className="space-y-6">
          
          {/* MOLECULE STRUCTURE CARD */}
          <GlassCard className="p-6 border border-white/50 dark:border-zinc-800/80 text-center flex flex-col items-center gap-5 bg-white/60 dark:bg-zinc-900/60 rounded-[2rem] shadow-xl">
            {/* PubChem Drawing image */}
            <div className="w-full h-44 rounded-2xl overflow-hidden bg-white dark:bg-zinc-950 flex items-center justify-center p-3 select-none border border-zinc-200/50 dark:border-zinc-800/40 relative shadow-inner">
              <img
                src={`https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${compound.pubchem_id}/PNG`}
                alt={`${commonName} chemical structure`}
                className="max-h-full max-w-full object-contain dark:invert transition-all duration-300"
                onError={(e) => {
                  e.target.src = publicAsset('/flavor_placeholder.jpg');
                }}
              />
            </div>

            {/* Chemical Formula */}
            <div className="space-y-1">
              <h2 className="text-2xl font-extrabold text-blue-500 dark:text-cyan-400 font-mono tracking-wider">
                {formatFormula(formula)}
              </h2>
              <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400">
                {commonName}
              </p>
            </div>

            {/* Classification Badge */}
            {compound.classification && (
              <span className="text-[10px] font-bold px-3 py-1.5 rounded-full bg-blue-500/10 text-blue-500 dark:text-cyan-400 border border-blue-500/20 uppercase tracking-widest">
                {compound.classification}
              </span>
            )}
          </GlassCard>

          {/* 4 PROPERTY TILES */}
          <div className="grid grid-cols-2 gap-4">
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

        </div>

        {/* RIGHT COLUMN: DESCRIPTION, INGREDIENTS & COCKTAILS */}
        <div className="space-y-6">
          
          {/* PROFILE SUMMARY */}
          <div className="text-left space-y-4">
            <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-ink dark:text-zinc-100">
              {commonName}
            </h1>
            
            {/* Profile Tags list */}
            {compound.flavor_profile && compound.flavor_profile.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {compound.flavor_profile.map((profileTag, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] font-extrabold px-3 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 uppercase tracking-widest border border-zinc-200/10 dark:border-zinc-700/30"
                  >
                    {profileTag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* BLOCKQUOTE DESCRIPTION */}
          {compound.description && (
            <div className="border-l-4 border-accent-coral bg-white/40 dark:bg-zinc-900/40 p-5 text-ink-muted dark:text-zinc-300 rounded-r-2xl text-sm leading-relaxed my-5 font-medium shadow-sm">
              {compound.description}
            </div>
          )}

          {/* TWO SUB-COLUMNS FOR INGREDIENTS AND COCKTAILS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            
            {/* FOUND IN INGREDIENTS */}
            <div className="space-y-4">
              <h3 className="text-xs uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500">
                Found in Ingredients ({ingredients.length})
              </h3>
              
              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {ingredients.length === 0 ? (
                  <div className="rounded-2xl p-6 border border-zinc-200/50 dark:border-zinc-800/40 bg-white/20 dark:bg-zinc-900/20 text-center text-xs text-zinc-400 italic">
                    No associated ingredients found
                  </div>
                ) : (
                  ingredients.map((ing, idx) => {
                    const imgUrl = getIngredientImage(ing);
                    return (
                      <div
                        key={ing.id || idx}
                        onClick={() => onViewIngredient && onViewIngredient(ing.id)}
                        className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/55 dark:bg-zinc-900/60 border border-white/60 dark:border-zinc-800/80 hover:border-accent-coral/30 hover:scale-[1.01] cursor-pointer transition-all duration-300 text-left"
                      >
                        <div className="w-11 h-11 rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-950 select-none shadow-inner border border-zinc-100 dark:border-zinc-800/40 shrink-0">
                          <img
                            src={imgUrl}
                            alt={ing.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.src = publicAsset('/ingredient_placeholder.jpg');
                            }}
                          />
                        </div>
                        <div className="min-w-0 flex-grow">
                          <h4 className="text-xs font-bold text-ink dark:text-zinc-200 truncate capitalize leading-tight">
                            {ing.name}
                          </h4>
                          <p className="text-[9px] uppercase tracking-wider font-extrabold text-ink-muted dark:text-zinc-500 mt-0.5 truncate">
                            {ing.category}
                          </p>
                        </div>
                        <ArrowRight size={12} className="text-accent-coral opacity-0 group-hover:opacity-100 transition-all shrink-0 mr-1" />
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* RELATED COCKTAILS */}
            <div className="space-y-4">
              <h3 className="text-xs uppercase font-extrabold tracking-widest text-ink-muted dark:text-zinc-500">
                Related Cocktails ({cocktails.length})
              </h3>

              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {cocktails.length === 0 ? (
                  <div className="rounded-2xl p-6 border border-zinc-200/50 dark:border-zinc-800/40 bg-white/20 dark:bg-zinc-900/20 text-center text-xs text-zinc-400 italic">
                    No related cocktails found
                  </div>
                ) : (
                  cocktails.map((cocktail, idx) => {
                    const imgUrl = getCocktailImage(cocktail);
                    return (
                      <div
                        key={cocktail.id || idx}
                        onClick={() => onViewCocktail(cocktail)}
                        className="flex items-center gap-3.5 p-3 rounded-2xl bg-white/55 dark:bg-zinc-900/60 border border-white/60 dark:border-zinc-800/80 hover:border-accent-coral/30 hover:scale-[1.01] cursor-pointer transition-all duration-300 text-left"
                      >
                        <div className="w-11 h-11 rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-950 select-none shadow-inner border border-zinc-100 dark:border-zinc-800/40 shrink-0">
                          <img
                            src={imgUrl}
                            alt={cocktail.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.src = publicAsset('/logo.png');
                            }}
                          />
                        </div>
                        <div className="min-w-0 flex-grow">
                          <h4 className="text-xs font-bold text-ink dark:text-zinc-200 truncate capitalize leading-tight">
                            {cocktail.name}
                          </h4>
                          <p className="text-[9px] uppercase tracking-wider font-extrabold text-ink-muted dark:text-zinc-500 mt-0.5 truncate">
                            {cocktail.category}
                          </p>
                        </div>
                        <ArrowRight size={12} className="text-accent-coral opacity-0 group-hover:opacity-100 transition-all shrink-0 mr-1" />
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* 3. INGREDIENT RECIPES EXPLORER MODAL */}
      {activeIngredient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-xs animate-fade-in">
          <div className="glass-card max-w-md w-full p-6 relative border border-white/50 dark:border-zinc-800/80 shadow-2xl flex flex-col gap-4 max-h-[85vh] overflow-y-auto">
            
            {/* Close Button */}
            <button
              type="button"
              onClick={() => setActiveIngredient(null)}
              className="absolute top-4 right-4 text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-all focus:outline-none"
              aria-label="Close modal"
            >
              <X size={20} />
            </button>

            <div className="text-left space-y-1">
              <span className="text-[9px] uppercase font-bold tracking-widest text-accent-coral">Cocktail Recipes</span>
              <h3 className="text-lg font-extrabold text-ink dark:text-zinc-200 capitalize">
                {activeIngredient}
              </h3>
              <p className="text-xs text-ink-muted dark:text-zinc-400 leading-relaxed">
                Here are some cocktails that use this ingredient.
              </p>
            </div>

            <div className="space-y-2 mt-2">
              {modalLoading ? (
                <div className="space-y-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-12 w-full bg-zinc-200 dark:bg-zinc-850 rounded-xl animate-pulse" />
                  ))}
                </div>
              ) : modalCocktails.length === 0 ? (
                <div className="text-center py-6 text-xs text-zinc-400 italic select-none">
                  No cocktail recipes found containing this ingredient in our database.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {modalCocktails.map((cocktail) => {
                    const id = cocktail.Cocktail_ID || cocktail.id;
                    const title = cocktail.Cocktail_Title || cocktail.name;
                    return (
                      <div
                        key={id}
                        onClick={() => {
                          setActiveIngredient(null);
                          onViewCocktail(cocktail);
                        }}
                        className="flex justify-between items-center px-4 py-3 rounded-xl bg-white/40 dark:bg-zinc-850/40 border border-white/40 dark:border-zinc-800/50 hover:border-accent-coral/30 hover:bg-accent-coral/10 dark:hover:bg-accent-coral/10 cursor-pointer transition-all duration-300"
                      >
                        <span className="text-xs font-bold text-ink dark:text-zinc-300">{title}</span>
                        <ArrowRight size={12} className="text-accent-coral" />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <Button
              variant="secondary"
              onClick={() => setActiveIngredient(null)}
              className="py-2.5 px-6 text-xs w-full mt-2 font-bold"
            >
              Close
            </Button>

          </div>
        </div>
      )}

    </div>
  );
}

export default FlavorDetail;
