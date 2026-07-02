import React from 'react';
import Hero from '../components/home/Hero';
import CocktailOfTheDay from '../components/home/CocktailOfTheDay';
import SearchCuration from '../components/home/SearchCuration';
import PairingExplorerTeaser from '../components/home/PairingExplorerTeaser';
import HighestRated from '../components/home/HighestRated';
import CocktailNetworkPreview from '../components/home/CocktailNetworkPreview';

export function Home({ onShowPlaceholder, onExploreCocktails, onViewCocktail, onViewFlavor, onViewFullNetwork }) {
  return (
    <div className="flex flex-col w-full gap-10 md:gap-16 pb-16 animate-fade-in">
      <Hero onShowPlaceholder={onShowPlaceholder} onExploreCocktails={onExploreCocktails} />
      <CocktailOfTheDay onViewCocktail={onViewCocktail} />
      <SearchCuration onShowPlaceholder={onViewCocktail} onViewFlavor={onViewFlavor} />
      <PairingExplorerTeaser onShowPlaceholder={onShowPlaceholder} />
      <HighestRated onShowPlaceholder={onViewCocktail} />
      <CocktailNetworkPreview onViewFullNetwork={onViewFullNetwork} />
    </div>
  );
}

export default Home;
