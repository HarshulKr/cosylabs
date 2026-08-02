import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import About from './pages/About';
import FAQs from './pages/FAQs';
import Ingredients from './pages/Ingredients';
import Cocktails from './pages/Cocktails';
import CocktailDetail from './pages/CocktailDetail';
import Flavors from './pages/Flavors';
import FlavorDetail from './pages/FlavorDetail';
import IngredientDetail from './pages/IngredientDetail';
import PairingExplorer from './pages/PairingExplorer';
import SearchResults from './pages/SearchResults';
import FlavorNetwork from './pages/FlavorNetwork';
import HowToUse from './pages/HowToUse';
import { X, Wrench } from 'lucide-react';
import Button from './components/ui/Button';

const PAGE_PATHS = {
  home: '/',
  about: '/about',
  contact: '/about',
  faqs: '/faqs',
  'how-to-use': '/how-to-use',
  cocktails: '/cocktails',
  'cocktail-detail': '/cocktails',
  search: '/search',
  ingredients: '/ingredients',
  'ingredient-detail': '/ingredients',
  flavors: '/flavors',
  'flavor-detail': '/flavors',
  'pairing-explorer': '/pairing-explorer',
  network: '/network'
};

// Maps the current URL back to the page keys Navbar uses for its active state.
function getCurrentPage(pathname) {
  if (pathname.startsWith('/cocktails/')) return 'cocktail-detail';
  if (pathname.startsWith('/cocktails')) return 'cocktails';
  if (pathname.startsWith('/ingredients/')) return 'ingredient-detail';
  if (pathname.startsWith('/ingredients')) return 'ingredients';
  if (pathname.startsWith('/flavors/')) return 'flavor-detail';
  if (pathname.startsWith('/flavors')) return 'flavors';
  if (pathname.startsWith('/pairing-explorer')) return 'pairing-explorer';
  if (pathname.startsWith('/search')) return 'search';
  if (pathname.startsWith('/network')) return 'network';
  if (pathname.startsWith('/how-to-use')) return 'how-to-use';
  if (pathname.startsWith('/about')) return 'about';
  if (pathname.startsWith('/contact')) return 'about';
  if (pathname.startsWith('/faqs')) return 'faqs';
  return 'home';
}

function CocktailDetailRoute({ onBack, onViewIngredient }) {
  const { cocktailId } = useParams();
  const location = useLocation();
  // The full cocktail object travels via navigation state; on refresh or a
  // direct link only the URL param is available, so reconstruct a ref the
  // detail API accepts (numeric id, otherwise a title).
  const stateCocktail = location.state?.cocktail;
  const cocktailRef = stateCocktail && typeof stateCocktail === 'object'
    ? stateCocktail
    : /^\d+$/.test(cocktailId) ? { id: cocktailId } : cocktailId;

  return (
    <CocktailDetail
      key={cocktailId}
      cocktailRef={cocktailRef}
      onBack={onBack}
      onViewIngredient={onViewIngredient}
    />
  );
}

function IngredientDetailRoute({ onBack, onViewCocktail, onViewFlavor, onViewIngredient }) {
  const { ingredientId } = useParams();
  return (
    <IngredientDetail
      key={ingredientId}
      ingredientRef={ingredientId}
      onBack={onBack}
      onViewCocktail={onViewCocktail}
      onViewFlavor={onViewFlavor}
      onViewIngredient={onViewIngredient}
    />
  );
}

function FlavorDetailRoute({ onBack, onViewCocktail, onViewIngredient }) {
  const { pubchemId } = useParams();
  return (
    <FlavorDetail
      key={pubchemId}
      pubchemId={pubchemId}
      onBack={onBack}
      onViewCocktail={onViewCocktail}
      onViewIngredient={onViewIngredient}
    />
  );
}

function PairingExplorerRoute({ onBack, onViewCocktail, onViewFlavor, onViewIngredient }) {
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab') || 'cocktail';
  return (
    <PairingExplorer
      key={tab}
      initialTab={tab}
      onBack={onBack}
      onViewCocktail={onViewCocktail}
      onViewFlavor={onViewFlavor}
      onViewIngredient={onViewIngredient}
    />
  );
}

export function App() {
  const [placeholderFeature, setPlaceholderFeature] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const currentPage = getCurrentPage(location.pathname);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [location.pathname]);

  const openCocktailDetail = (cocktail) => {
    const id = cocktail?.Cocktail_ID || cocktail?.id;
    const title = cocktail?.Cocktail_Title || cocktail?.title || cocktail?.name ||
      (typeof cocktail === 'string' ? cocktail : '');
    const ref = id || title;
    if (!ref) return;
    navigate(`/cocktails/${encodeURIComponent(ref)}`, { state: { cocktail } });
  };

  const openFlavorDetail = (pubchemId) => {
    if (pubchemId === null || pubchemId === undefined || pubchemId === '') return;
    navigate(`/flavors/${encodeURIComponent(pubchemId)}`);
  };

  const openIngredientDetail = (ingredientId) => {
    if (ingredientId === null || ingredientId === undefined || ingredientId === '') return;
    navigate(`/ingredients/${encodeURIComponent(ingredientId)}`);
  };

  const openPairingExplorer = (tabName) => {
    navigate(`/pairing-explorer?tab=${tabName || 'cocktail'}`);
  };

  const navigateToPage = (page) => {
    navigate(PAGE_PATHS[page] || '/');
  };

  return (
    <div className="min-h-screen bg-cream dark:bg-zinc-950 flex flex-col justify-between transition-colors duration-300">
      {/* Persistent floating pill header */}
      <Navbar
        currentPage={currentPage}
        onNavigate={navigateToPage}
        onShowPlaceholder={(name) => setPlaceholderFeature(name)}
      />

      {/* Main scrolling viewport page container */}
      <main className="flex-grow">
        <Routes>
          <Route
            path="/"
            element={
              <Home
                onShowPlaceholder={(name) => {
                  if (name === 'Pair a Cocktail') {
                    openPairingExplorer('cocktail');
                  } else if (name === 'Pair an Ingredient') {
                    openPairingExplorer('ingredient');
                  } else if (name === 'Paring explorer' || name === 'Pairing explorer') {
                    openPairingExplorer('cocktail');
                  } else {
                    setPlaceholderFeature(name);
                  }
                }}
                onExploreCocktails={() => navigateToPage('cocktails')}
                onViewCocktail={openCocktailDetail}
                onViewFlavor={openFlavorDetail}
                onViewFullNetwork={() => navigateToPage('network')}
              />
            }
          />
          <Route path="/about" element={<About />} />
          <Route path="/how-to-use" element={<HowToUse onNavigate={navigateToPage} />} />
          {/* Contact is merged into the About page */}
          <Route path="/contact" element={<Navigate to="/about" replace />} />
          <Route path="/faqs" element={<FAQs />} />
          <Route
            path="/cocktails"
            element={<Cocktails onViewCocktail={openCocktailDetail} />}
          />
          <Route
            path="/cocktails/:cocktailId"
            element={
              <CocktailDetailRoute
                onBack={() => navigate(-1)}
                onViewIngredient={openIngredientDetail}
              />
            }
          />
          <Route
            path="/ingredients"
            element={<Ingredients onViewIngredient={openIngredientDetail} onShowPlaceholder={openCocktailDetail} />}
          />
          <Route
            path="/ingredients/:ingredientId"
            element={
              <IngredientDetailRoute
                onBack={() => navigate(-1)}
                onViewCocktail={openCocktailDetail}
                onViewFlavor={openFlavorDetail}
                onViewIngredient={openIngredientDetail}
              />
            }
          />
          <Route
            path="/flavors"
            element={<Flavors onViewFlavor={openFlavorDetail} onShowPlaceholder={openCocktailDetail} />}
          />
          <Route
            path="/flavors/:pubchemId"
            element={
              <FlavorDetailRoute
                onBack={() => navigate(-1)}
                onViewCocktail={openCocktailDetail}
                onViewIngredient={openIngredientDetail}
              />
            }
          />
          <Route
            path="/pairing-explorer"
            element={
              <PairingExplorerRoute
                onBack={() => navigate(-1)}
                onViewCocktail={openCocktailDetail}
                onViewFlavor={openFlavorDetail}
                onViewIngredient={openIngredientDetail}
              />
            }
          />
          <Route
            path="/search"
            element={
              <SearchResults
                onBack={() => navigate(-1)}
                onViewCocktail={openCocktailDetail}
                onViewFlavor={openFlavorDetail}
                onViewIngredient={openIngredientDetail}
              />
            }
          />
          <Route
            path="/network"
            element={
              <FlavorNetwork
                onBack={() => navigate(-1)}
                onViewCocktail={openCocktailDetail}
                onViewIngredient={openIngredientDetail}
                onViewFlavor={openFlavorDetail}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Persistent CoSyLab branding footer */}
      <Footer />

      {/* Glassmorphic Coming Soon Modal */}
      {placeholderFeature && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/40 backdrop-blur-xs animate-fade-in">
          <div className="glass-card max-w-sm w-full p-6 relative border border-white/50 dark:border-zinc-800/80 shadow-2xl flex flex-col items-center text-center gap-4">

            {/* Close Button */}
            <button
              type="button"
              onClick={() => setPlaceholderFeature(null)}
              className="absolute top-4 right-4 text-ink hover:text-accent-coral dark:text-zinc-400 dark:hover:text-white transition-all focus:outline-none"
              aria-label="Close modal"
            >
              <X size={18} />
            </button>

            {/* Icon */}
            <div className="w-12 h-12 rounded-full bg-accent-coral/10 text-accent-coral flex items-center justify-center animate-bounce-slow">
              <Wrench size={22} />
            </div>

            {/* Text Copy */}
            <div className="space-y-1 select-none">
              <span className="text-[9px] uppercase font-bold tracking-widest text-accent-coral">Coming Soon</span>
              <h3 className="text-base font-extrabold text-ink dark:text-zinc-200">
                {placeholderFeature}
              </h3>
              <p className="text-xs text-ink-muted dark:text-zinc-400 leading-relaxed max-w-[240px] mx-auto mt-2">
                This feature is in active development. Please check back when it's fully implemented by the CoSyLab team!
              </p>
            </div>

            {/* Action button */}
            <Button
              variant="secondary"
              onClick={() => setPlaceholderFeature(null)}
              className="py-2.5 px-6 text-xs w-full mt-1 font-bold"
            >
              Close Window
            </Button>

          </div>
        </div>
      )}
    </div>
  );
}

export default App;
