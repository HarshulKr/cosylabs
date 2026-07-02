import React, { useState } from 'react';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import About from './pages/About';
import Contact from './pages/Contact';
import FAQs from './pages/FAQs';
import Ingredients from './pages/Ingredients';
import Cocktails from './pages/Cocktails';
import CocktailDetail from './pages/CocktailDetail';
import Flavors from './pages/Flavors';
import FlavorDetail from './pages/FlavorDetail';
import IngredientDetail from './pages/IngredientDetail';
import PairingExplorer from './pages/PairingExplorer';
import FlavorNetwork from './pages/FlavorNetwork';
import { X, Wrench } from 'lucide-react';
import Button from './components/ui/Button';

export function App() {
  const [placeholderFeature, setPlaceholderFeature] = useState(null);
  const [currentPage, setCurrentPage] = useState('home');
  const [selectedCocktail, setSelectedCocktail] = useState(null);
  const [selectedFlavorId, setSelectedFlavorId] = useState(null);
  const [selectedIngredientId, setSelectedIngredientId] = useState(null);
  const [pairingTab, setPairingTab] = useState('cocktail');

  const openCocktailDetail = (cocktail) => {
    setSelectedCocktail(cocktail);
    setCurrentPage('cocktail-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openFlavorDetail = (pubchemId) => {
    setSelectedFlavorId(pubchemId);
    setCurrentPage('flavor-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openIngredientDetail = (ingredientId) => {
    setSelectedIngredientId(ingredientId);
    setCurrentPage('ingredient-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openPairingExplorer = (tabName) => {
    setPairingTab(tabName || 'cocktail');
    setCurrentPage('pairing-explorer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToPage = (page) => {
    if (page !== 'cocktail-detail') {
      setSelectedCocktail(null);
    }
    if (page !== 'flavor-detail') {
      setSelectedFlavorId(null);
    }
    if (page !== 'ingredient-detail') {
      setSelectedIngredientId(null);
    }
    setCurrentPage(page);
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'about':
        return <About />;
      case 'contact':
        return <Contact />;
      case 'faqs':
        return <FAQs />;
      case 'cocktails':
        return <Cocktails onViewCocktail={openCocktailDetail} />;
      case 'cocktail-detail':
        return (
          <CocktailDetail
            cocktailRef={selectedCocktail}
            onBack={() => navigateToPage('cocktails')}
            onViewIngredient={openIngredientDetail}
          />
        );
      case 'ingredients':
        return <Ingredients onViewIngredient={openIngredientDetail} onShowPlaceholder={openCocktailDetail} />;
      case 'ingredient-detail':
        return (
          <IngredientDetail
            ingredientId={selectedIngredientId}
            onBack={() => navigateToPage('ingredients')}
            onViewCocktail={openCocktailDetail}
            onViewFlavor={openFlavorDetail}
            onViewIngredient={openIngredientDetail}
          />
        );
      case 'flavors':
        return <Flavors onViewFlavor={openFlavorDetail} onShowPlaceholder={openCocktailDetail} />;
      case 'flavor-detail':
        return (
          <FlavorDetail
            pubchemId={selectedFlavorId}
            onBack={() => navigateToPage('flavors')}
            onViewCocktail={openCocktailDetail}
            onViewIngredient={openIngredientDetail}
          />
        );
      case 'pairing-explorer':
        return (
          <PairingExplorer
            initialTab={pairingTab}
            onBack={() => navigateToPage('home')}
            onViewCocktail={openCocktailDetail}
            onViewFlavor={openFlavorDetail}
            onViewIngredient={openIngredientDetail}
          />
        );
      case 'network':
        return (
          <FlavorNetwork
            onBack={() => navigateToPage('home')}
            onViewCocktail={openCocktailDetail}
            onViewIngredient={openIngredientDetail}
            onViewFlavor={openFlavorDetail}
          />
        );
      case 'home':
      default:
        return (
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
        );
    }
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
        {renderPage()}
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
