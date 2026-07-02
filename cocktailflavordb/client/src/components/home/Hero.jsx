import React from 'react';
import Button from '../ui/Button';
import { publicAsset } from '../../lib/publicAsset';

export function Hero({ onShowPlaceholder, onExploreCocktails }) {
  return (
    <div className="relative w-full h-[85vh] min-h-[500px] md:h-screen flex items-center justify-start overflow-hidden select-none">
      {/* Full-bleed background image */}
      <div
        className="absolute inset-0 bg-cover bg-center scale-105 animate-pulse-slow"
        style={{ backgroundImage: `url('${publicAsset('/heropage.webp')}'), url('${publicAsset('/heropage.jpg')}')` }}
      />

      {/* Scrim dark gradient overlay at the bottom-left */}
      <div className="absolute inset-0 bg-gradient-to-tr from-black/85 via-black/40 to-transparent lg:from-black/75 lg:via-black/30" />

      {/* Main Header Copy */}
      <div className="relative max-w-6xl w-full mx-auto px-6 md:px-12 flex flex-col gap-5 text-left text-white mt-12 animate-fade-in">
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.1] max-w-2xl drop-shadow-md">
          Welcome to <span className="text-accent-coral">CocktailFlavourDB</span>
        </h1>

        <p className="text-sm sm:text-base md:text-lg font-medium text-zinc-300 max-w-md drop-shadow-sm leading-relaxed">
          16.8K+ recipes, 7.5K+ ingredients, infinite inspiration. Explore relationships between flavor compounds and recipes.
        </p>

        <div className="flex flex-wrap gap-4 mt-3">
          <Button
            variant="primary"
            onClick={onExploreCocktails}
            className="py-3 px-8 text-xs sm:text-sm uppercase tracking-widest font-bold"
          >
            Explore Cocktails
          </Button>
          <Button
            variant="glass"
            onClick={() => {
              const el = document.getElementById('cocktail-network-preview');
              if (el) {
                el.scrollIntoView({ behavior: 'smooth' });
              } else {
                onShowPlaceholder('Cocktail Network');
              }
            }}
            className="py-3 px-8 text-xs sm:text-sm uppercase tracking-widest font-bold border-white text-white hover:bg-white/20"
          >
            Cocktail Network
          </Button>
        </div>
      </div>
    </div>
  );
}

export default Hero;
