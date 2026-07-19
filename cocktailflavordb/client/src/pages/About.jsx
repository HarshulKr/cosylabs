import React from 'react';
import GlassCard from '../components/ui/GlassCard';
import { publicAsset } from '../lib/publicAsset';
import {
  Martini,
  Leaf,
  Atom,
  Sparkles,
  ChevronRight,
  ArrowUpRight,
  Mail,
  Phone,
  MapPin
} from 'lucide-react';

export function About() {
  const platformStats = [
    { value: '16,895+', label: 'Cocktails', color: 'text-node-cocktail' },
    { value: '2,000+', label: 'Ingredients', color: 'text-node-ingredient' },
    { value: '7,800+', label: 'Flavor Compounds', color: 'text-node-compound' },
    { value: '100,000+', label: 'Pairings', color: 'text-accent-coral' },
    { value: '50,000+', label: 'Ratings', color: 'text-yellow-500' }
  ];

  return (
    <div className="w-full pt-24 md:pt-28 pb-16 px-6 md:px-12 max-w-6xl mx-auto flex flex-col gap-12 md:gap-16 select-none">
      
      {/* 1. Intro Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center animate-fade-in">
        
        {/* Left Column: Heading & Flows */}
        <div className="lg:col-span-7 flex flex-col gap-5 text-left">
          <span className="text-[10px] md:text-xs font-bold tracking-widest text-accent-coral uppercase select-none">
            Mixology & Flavor Science
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold text-ink dark:text-zinc-100 tracking-tight leading-[1.15]">
            About us
          </h1>
          <p className="text-sm md:text-base text-ink-muted dark:text-zinc-400 font-semibold leading-relaxed">
            CocktailFlavorDB bridges the worlds of mixology and flavor science.
          </p>
          <p className="text-xs md:text-sm text-ink-muted dark:text-zinc-500 leading-relaxed">
            We combine CocktailFlavorDB and FlavorDB to help users discover hidden relationships between cocktails, ingredients and flavor compounds.
          </p>

          {/* Simple Process Flow Diagram */}
          <div className="flex flex-wrap items-center gap-2 mt-4">
            
            {/* Step 1: Cocktail */}
            <div className="flex items-center gap-1">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-node-cocktail/10 border border-node-cocktail/25 text-node-cocktail hover:scale-105 active:scale-95 transition-all duration-300">
                <Martini size={14} className="animate-pulse" />
                <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider">Cocktail</span>
              </div>
              <ChevronRight size={14} className="text-ink-muted dark:text-zinc-600 animate-pulse-slow" />
            </div>

            {/* Step 2: Ingredient */}
            <div className="flex items-center gap-1">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-node-ingredient/10 border border-node-ingredient/25 text-node-ingredient hover:scale-105 active:scale-95 transition-all duration-300">
                <Leaf size={14} />
                <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider">Ingredient</span>
              </div>
              <ChevronRight size={14} className="text-ink-muted dark:text-zinc-600 animate-pulse-slow" />
            </div>

            {/* Step 3: Flavor Compound */}
            <div className="flex items-center gap-1">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-node-compound/10 border border-node-compound/25 text-node-compound hover:scale-105 active:scale-95 transition-all duration-300">
                <Atom size={14} className="spin-slow" />
                <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider">Flavor Compound</span>
              </div>
              <ChevronRight size={14} className="text-ink-muted dark:text-zinc-600 animate-pulse-slow" />
            </div>

            {/* Step 4: New Discoveries */}
            <div className="flex items-center gap-1">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-accent-coral/10 border border-accent-coral/25 text-accent-coral hover:scale-105 active:scale-95 transition-all duration-300">
                <Sparkles size={14} />
                <span className="text-[10px] md:text-xs font-bold uppercase tracking-wider">New Discoveries</span>
              </div>
            </div>

          </div>
        </div>

        {/* Right Column: Hero Image Frame */}
        <div className="lg:col-span-5 w-full flex justify-center">
          <div className="relative group overflow-hidden rounded-[2.5rem] border border-white/50 dark:border-zinc-800 shadow-2xl transition-all duration-500 max-w-sm md:max-w-md lg:max-w-full">
            {/* Elegant glassmorphic background layer */}
            <div className="absolute inset-0 bg-gradient-to-tr from-accent-coral/10 via-transparent to-node-compound/10 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
            <img 
              src={publicAsset('/heropage.webp')} 
              alt="Hands clinking red cocktails" 
              className="w-full h-[280px] sm:h-[340px] lg:h-[380px] object-cover transition-transform duration-700 group-hover:scale-105"
            />
          </div>
        </div>

      </section>

      {/* 2. Why CocktailDB Section */}
      <section className="flex flex-col gap-6 w-full mt-4">
        <div className="w-full text-center">
          <h2 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-200 tracking-tight">
            why cocktailDB
          </h2>
          <div className="h-1 w-12 bg-accent-coral mx-auto mt-2 rounded-full" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
          {/* Card 1: The Problem */}
          <GlassCard className="flex flex-col gap-4 p-6 md:p-8 hover:-translate-y-1 hover:border-accent-coral/20 hover:shadow-xl hover:shadow-black/5 transition-all duration-300">
            <div className="w-10 h-10 rounded-2xl bg-accent-coral/10 text-accent-coral flex items-center justify-center font-bold text-sm">
              !
            </div>
            <h3 className="text-base md:text-lg font-bold text-ink dark:text-zinc-200">
              The Problem
            </h3>
            <p className="text-xs md:text-sm text-ink-muted dark:text-zinc-400 leading-relaxed">
              Most cocktail websites only provide recipes and instructions. Users cannot understand why ingredients pair well together or how flavor chemistry influences cocktail creation.
            </p>
          </GlassCard>

          {/* Card 2: Our Solution */}
          <GlassCard className="flex flex-col gap-4 p-6 md:p-8 hover:-translate-y-1 hover:border-node-ingredient/25 hover:shadow-xl hover:shadow-black/5 transition-all duration-300">
            <div className="w-10 h-10 rounded-2xl bg-node-ingredient/10 text-node-ingredient flex items-center justify-center font-bold">
              ✓
            </div>
            <h3 className="text-base md:text-lg font-bold text-ink dark:text-zinc-200">
              Our Solution
            </h3>
            <p className="text-xs md:text-sm text-ink-muted dark:text-zinc-400 leading-relaxed">
              CocktailFlavorDB integrates CocktailDB and FlavorDB to expose relationships between cocktails, ingredients and flavor compounds. This transforms cocktail exploration into a knowledge discovery experience.
            </p>
          </GlassCard>
        </div>
      </section>

      {/* 3. Explore the Flavor Journey Section */}
      <section className="flex flex-col gap-6 w-full">
        <div className="w-full text-center">
          <h2 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-200 tracking-tight">
            Explore the flavor Journey
          </h2>
          <p className="text-xs md:text-sm text-ink-muted dark:text-zinc-400 max-w-xl mx-auto mt-2 leading-relaxed font-semibold">
            A single cocktail can lead to an ingredient, a shared molecule, a related ingredient and a new drink to explore.
          </p>
          <div className="h-1 w-12 bg-node-compound mx-auto mt-3 rounded-full" />
        </div>

        {/* 5-Step Flowchart Container */}
        <div className="w-full overflow-x-auto no-scrollbar py-4">
          <div className="flex items-center justify-between min-w-[800px] max-w-5xl mx-auto px-4">
            
            {/* Step 1: Mojito */}
            <div className="flex-1 flex flex-col items-center text-center gap-3 group">
              <div className="w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center hover:scale-110 hover:shadow-lg hover:shadow-emerald-500/10 active:scale-95 transition-all duration-300">
                <Martini size={32} />
              </div>
              <div className="flex flex-col select-none">
                <span className="text-xs font-bold text-ink dark:text-zinc-300">Mojito</span>
                <span className="text-[9px] text-ink-muted dark:text-zinc-500 mt-0.5">A cocktail you love</span>
              </div>
            </div>

            {/* Arrow 1 */}
            <div className="px-2">
              <ChevronRight size={16} className="text-ink-muted dark:text-zinc-600 animate-pulse-slow" />
            </div>

            {/* Step 2: Lime Juice */}
            <div className="flex-1 flex flex-col items-center text-center gap-3 group">
              <div className="w-20 h-20 rounded-full bg-lime-500/10 border border-lime-500/20 text-lime-600 dark:text-lime-400 flex items-center justify-center hover:scale-110 hover:shadow-lg hover:shadow-lime-500/10 active:scale-95 transition-all duration-300">
                <Leaf size={32} />
              </div>
              <div className="flex flex-col select-none">
                <span className="text-xs font-bold text-ink dark:text-zinc-300">Lime Juice</span>
                <span className="text-[9px] text-ink-muted dark:text-zinc-500 mt-0.5">Key ingredient</span>
              </div>
            </div>

            {/* Arrow 2 */}
            <div className="px-2">
              <ChevronRight size={16} className="text-ink-muted dark:text-zinc-600 animate-pulse-slow" />
            </div>

            {/* Step 3: Limonene */}
            <div className="flex-1 flex flex-col items-center text-center gap-3 group">
              <div className="w-20 h-20 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center hover:scale-110 hover:shadow-lg hover:shadow-sky-500/10 active:scale-95 transition-all duration-300">
                <Atom size={32} className="spin-slow" />
              </div>
              <div className="flex flex-col select-none">
                <span className="text-xs font-bold text-ink dark:text-zinc-300">Limonene</span>
                <span className="text-[9px] text-ink-muted dark:text-zinc-500 mt-0.5">Flavor compound</span>
              </div>
            </div>

            {/* Arrow 3 */}
            <div className="px-2">
              <ChevronRight size={16} className="text-ink-muted dark:text-zinc-600 animate-pulse-slow" />
            </div>

            {/* Step 4: Orange */}
            <div className="flex-1 flex flex-col items-center text-center gap-3 group">
              <div className="w-20 h-20 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center hover:scale-110 hover:shadow-lg hover:shadow-amber-500/10 active:scale-95 transition-all duration-300">
                {/* Fallback leaf for citrus fruit since we use standard icons */}
                <Leaf size={32} className="rotate-45" />
              </div>
              <div className="flex flex-col select-none">
                <span className="text-xs font-bold text-ink dark:text-zinc-300">Orange</span>
                <span className="text-[9px] text-ink-muted dark:text-zinc-500 mt-0.5">Shared compound source</span>
              </div>
            </div>

            {/* Arrow 4 */}
            <div className="px-2">
              <ChevronRight size={16} className="text-ink-muted dark:text-zinc-600 animate-pulse-slow" />
            </div>

            {/* Step 5: Margarita */}
            <div className="flex-1 flex flex-col items-center text-center gap-3 group">
              <div className="w-20 h-20 rounded-full bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 flex items-center justify-center hover:scale-110 hover:shadow-lg hover:shadow-red-500/10 active:scale-95 transition-all duration-300">
                <Martini size={32} className="scale-x-[-1]" />
              </div>
              <div className="flex flex-col select-none">
                <span className="text-xs font-bold text-ink dark:text-zinc-300">Margarita</span>
                <span className="text-[9px] text-ink-muted dark:text-zinc-500 mt-0.5">New cocktail discovery</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 4. Powered by Two Knowledge Bases Section */}
      <section className="flex flex-col gap-6 w-full">
        <div className="w-full text-center">
          <h2 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-200 tracking-tight">
            Powered by Two Knowledge Bases
          </h2>
          <div className="h-1 w-12 bg-accent-coral mx-auto mt-2 rounded-full" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
          {/* CocktailDB Database Portal */}
          <a 
            href="https://cosylab.iiitd.edu.in/cocktaildb/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="group flex"
          >
            <GlassCard className="w-full flex flex-col gap-4 p-6 md:p-8 hover:-translate-y-1 hover:border-accent-coral/30 hover:shadow-2xl hover:shadow-accent-coral/5 transition-all duration-300 text-left cursor-pointer border border-white/40 dark:border-zinc-800">
              <div className="flex items-center justify-between w-full">
                <div className="w-12 h-12 rounded-2xl bg-node-cocktail/10 text-node-cocktail flex items-center justify-center">
                  <Martini size={22} />
                </div>
                <ArrowUpRight size={18} className="text-ink-muted group-hover:text-accent-coral group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300" />
              </div>
              <div className="flex flex-col gap-1.5">
                <h3 className="text-base md:text-lg font-extrabold text-ink dark:text-zinc-200 group-hover:text-accent-coral transition-colors duration-300">
                  CocktailFlavorDB
                </h3>
                <p className="text-xs md:text-sm text-ink-muted dark:text-zinc-400 leading-relaxed">
                  Explore thousands of catalogued cocktail recipes, preparation methodologies, source information, classifications, and rating systems.
                </p>
              </div>
              <span className="text-[10px] font-bold text-accent-coral uppercase tracking-wider mt-auto select-none">
                Visit Database →
              </span>
            </GlassCard>
          </a>

          {/* FlavorDB Database Portal */}
          <a 
            href="https://cosylab.iiitd.edu.in/flavordb/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="group flex"
          >
            <GlassCard className="w-full flex flex-col gap-4 p-6 md:p-8 hover:-translate-y-1 hover:border-node-ingredient/30 hover:shadow-2xl hover:shadow-node-ingredient/5 transition-all duration-300 text-left cursor-pointer border border-white/40 dark:border-zinc-800">
              <div className="flex items-center justify-between w-full">
                <div className="w-12 h-12 rounded-2xl bg-node-ingredient/10 text-node-ingredient flex items-center justify-center">
                  <Atom size={22} className="spin-slow" />
                </div>
                <ArrowUpRight size={18} className="text-ink-muted group-hover:text-node-ingredient group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-300" />
              </div>
              <div className="flex flex-col gap-1.5">
                <h3 className="text-base md:text-lg font-extrabold text-ink dark:text-zinc-200 group-hover:text-node-ingredient transition-colors duration-300">
                  FlavorDB
                </h3>
                <p className="text-xs md:text-sm text-ink-muted dark:text-zinc-400 leading-relaxed">
                  Discover underlying chemical flavor compounds, molecular overlaps, and odorants that define taste and explain ingredient affinities.
                </p>
              </div>
              <span className="text-[10px] font-bold text-node-ingredient uppercase tracking-wider mt-auto select-none">
                Visit Database →
              </span>
            </GlassCard>
          </a>
        </div>
      </section>

      {/* 5. Platform Statistics Section */}
      <section className="flex flex-col gap-6 w-full">
        <div className="w-full text-center">
          <h2 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-200 tracking-tight">
            Platform Statistics
          </h2>
          <div className="h-1 w-12 bg-accent-coral mx-auto mt-2 rounded-full" />
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-2">
          {platformStats.map((stat, index) => (
            <GlassCard key={index} className="flex flex-col items-center justify-center p-6 text-center select-none hover:-translate-y-1 hover:shadow-xl hover:shadow-black/5 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-300">
              <span className={`text-2xl md:text-3xl font-extrabold tracking-tight ${stat.color}`}>
                {stat.value}
              </span>
              <span className="text-[9px] md:text-[10px] font-bold text-ink-muted dark:text-zinc-400 uppercase tracking-widest mt-1.5 leading-snug">
                {stat.label}
              </span>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* 6. Contact Section */}
      <section id="contact" className="flex flex-col gap-6 w-full">
        <div className="w-full text-center">
          <span className="text-[10px] md:text-xs font-bold tracking-widest text-accent-coral uppercase">
            Get In Touch
          </span>
          <h2 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-200 tracking-tight mt-2">
            Contact us
          </h2>
          <div className="h-1 w-12 bg-accent-coral mx-auto mt-2 rounded-full" />
        </div>

        {/* Main Split Layout Card */}
        <GlassCard className="grid grid-cols-1 md:grid-cols-2 gap-8 p-6 md:p-10 border border-white/40 dark:border-zinc-800 shadow-2xl hover:shadow-xl transition-all duration-300">

          {/* Left Column: Contact info details */}
          <div className="flex flex-col text-left select-text">
            <span className="text-[10px] md:text-xs font-bold tracking-widest text-accent-coral uppercase leading-none">
              CoSyLab Research Team
            </span>
            <h3 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-100 tracking-tight mt-2.5">
              Prof. Ganesh Bagler
            </h3>
            <p className="text-xs md:text-sm font-bold text-accent-coral uppercase tracking-wider mt-1.5">
              Department of Computational Biology
            </p>
            <p className="text-xs md:text-sm font-bold text-ink dark:text-zinc-300 mt-1 leading-snug">
              Indraprastha Institute of Information Technology Delhi (IIIT Delhi)
            </p>

            {/* Postal Address Block */}
            <div className="flex gap-2.5 mt-5 text-xs md:text-sm text-ink-muted dark:text-zinc-400 select-text items-start">
              <MapPin size={16} className="text-accent-coral shrink-0 mt-0.5" />
              <div className="flex flex-col gap-0.5">
                <span>New Academic Block, GB Pant Institute of Technology</span>
                <span>IIIT Road, Okhla Phase III, Okhla Industrial Estate</span>
                <span>New Delhi, Delhi 110020</span>
              </div>
            </div>

            {/* Links Block */}
            <div className="flex flex-col gap-3 mt-6 border-t border-zinc-200/50 dark:border-zinc-800/80 pt-5 text-xs md:text-sm">

              {/* Email Link */}
              <div className="flex items-center gap-3 text-ink-muted dark:text-zinc-400 select-text">
                <Mail size={15} className="text-accent-coral shrink-0" />
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-ink-muted dark:text-zinc-500">Email:</span>
                  <a
                    href="mailto:bagler+cocktaildb@iiitd.ac.in"
                    className="font-bold text-ink dark:text-zinc-200 hover:text-accent-coral dark:hover:text-accent-coral underline transition-colors"
                  >
                    bagler+cocktaildb@iiitd.ac.in
                  </a>
                </div>
              </div>

              {/* Tel Link */}
              <div className="flex items-center gap-3 text-ink-muted dark:text-zinc-400 select-text">
                <Phone size={15} className="text-accent-coral shrink-0" />
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-ink-muted dark:text-zinc-500">Tel:</span>
                  <a
                    href="tel:+911126907443"
                    className="font-bold text-ink dark:text-zinc-200 hover:text-accent-coral dark:hover:text-accent-coral transition-colors"
                  >
                    +91-11-26907-443 (Work)
                  </a>
                </div>
              </div>

            </div>
          </div>

          {/* Right Column: Google Maps iFrame */}
          <div className="w-full h-full flex justify-center">
            <div className="relative w-full h-[280px] sm:h-[320px] md:h-full rounded-2xl overflow-hidden border border-white/50 dark:border-zinc-800/80 shadow-md">
              <iframe
                title="IIIT Delhi CoSyLab Location Map"
                src="https://www.google.com/maps?q=New+Academic+Block,+GB+Pant+Institute+of+Technology,+IIIT+Road,+Okhla+Phase+III,+Okhla+Industrial+Estate,+New+Delhi,+Delhi+110020&output=embed"
                className="w-full h-full border-0 absolute inset-0"
                allowFullScreen=""
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

        </GlassCard>
      </section>

    </div>
  );
}

export default About;
