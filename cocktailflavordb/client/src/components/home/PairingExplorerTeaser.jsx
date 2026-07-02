import React from 'react';
import Button from '../ui/Button';
import { publicAsset } from '../../lib/publicAsset';

export function PairingExplorerTeaser({ onShowPlaceholder }) {
  return (
    <section className="py-16 px-6 relative overflow-hidden select-none" id="pairing">
      {/* Blurred background bar image */}
      <div
        className="absolute inset-0 bg-cover bg-center blur-md opacity-35 dark:opacity-25 scale-105"
        style={{ backgroundImage: `url('${publicAsset('/heropage.webp')}'), url('${publicAsset('/heropage.jpg')}')` }}
      />

      {/* Content wrapper */}
      <div className="relative max-w-4xl mx-auto text-center flex flex-col items-center gap-5 py-8">
        <h2 className="text-2xl md:text-4xl font-extrabold text-ink dark:text-zinc-100">
          Pairing Explorer
        </h2>

        <p className="text-xs md:text-sm text-ink-muted dark:text-zinc-400 max-w-lg leading-relaxed font-medium">
          Discover ingredient harmonies, molecular matches, and construct harmonious recipes. Choose your pairing lens below.
        </p>

        <div className="flex flex-wrap justify-center gap-4 mt-3">
          <Button
            variant="glass"
            onClick={() => onShowPlaceholder('Pair a Cocktail')}
            className="py-2.5 px-8 text-xs uppercase tracking-widest font-bold border-white/40 bg-white/30 backdrop-blur-md"
          >
            Pair a Cocktail
          </Button>
          <Button
            variant="glass"
            onClick={() => onShowPlaceholder('Pair an Ingredient')}
            className="py-2.5 px-8 text-xs uppercase tracking-widest font-bold border-white/40 bg-white/30 backdrop-blur-md"
          >
            Pair an Ingredient
          </Button>
        </div>
      </div>
    </section>
  );
}

export default PairingExplorerTeaser;
