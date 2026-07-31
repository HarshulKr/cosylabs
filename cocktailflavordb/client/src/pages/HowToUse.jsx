import React, { useState } from 'react';
import { 
  Search, 
  Sparkles, 
  Network, 
  ArrowRight, 
  Check, 
  GlassWater, 
  Leaf, 
  Dna, 
  Activity, 
  HelpCircle,
  ChevronRight
} from 'lucide-react';
import GlassCard from '../components/ui/GlassCard';
import Button from '../components/ui/Button';

export function HowToUse({ onNavigate }) {
  const [activeTab, setActiveTab] = useState('all');

  const categories = [
    {
      id: 'search',
      title: '1. Search & Explore',
      icon: Search,
      badge: 'Find Anything',
      accentColor: 'text-sky-500 bg-sky-500/10 border-sky-500/30',
      description: 'Search recipes, raw ingredients, aroma molecules, or nutrition targets.',
      cards: [
        {
          icon: GlassWater,
          title: 'Cocktail Search',
          tag: 'Recipes',
          steps: [
            'Type drink name (e.g., Mojito)',
            'Filter by category (Classic, Tropical, Sour)',
            'Click View Recipe for exact steps & measurements'
          ],
          pageKey: 'cocktails',
          buttonText: 'Search Cocktails'
        },
        {
          icon: Leaf,
          title: 'Ingredients Catalog',
          tag: 'Base Liquors & Mixers',
          steps: [
            'Filter by type (Spirits, Juices, Herbs, Bitters)',
            'See recipe frequency counts',
            'Click details to view all drinks using it'
          ],
          pageKey: 'ingredients',
          buttonText: 'Browse Ingredients'
        },
        {
          icon: Dna,
          title: 'Flavor Compounds',
          tag: 'Aroma Chemistry',
          steps: [
            'Search organic molecules (Limonene, Eugenol)',
            'View 2D chemical structure & PubChem ID',
            'See matching cocktails & ingredients'
          ],
          pageKey: 'flavors',
          buttonText: 'Explore Compounds'
        },
        {
          icon: Activity,
          title: 'By Nutrition',
          tag: 'Dietary Filters',
          steps: [
            'Set calorie targets (kcal)',
            'Filter by carbs, protein, and fat',
            'Find low-calorie & keto-friendly drinks'
          ],
          pageKey: 'cocktails',
          buttonText: 'Nutrition Filter'
        }
      ]
    },
    {
      id: 'pairing',
      title: '2. Pairing Explorer',
      icon: Sparkles,
      badge: 'Smart Matches',
      accentColor: 'text-accent-coral bg-accent-coral/10 border-accent-coral/30',
      description: 'Discover matching cocktails and complementary ingredient pairings.',
      cards: [
        {
          icon: GlassWater,
          title: 'Cocktail Pairings',
          tag: 'Similar Drinks',
          steps: [
            'Pick a cocktail (e.g., Old Fashioned)',
            'See Match Score % (e.g., 92% Match)',
            'View shared ingredients & recipes'
          ],
          pageKey: 'pairing-explorer',
          buttonText: 'Pair a Cocktail'
        },
        {
          icon: Leaf,
          title: 'Ingredient Pairings',
          tag: 'Flavor Compatibility',
          steps: [
            'Pick an ingredient (e.g., Lime Juice)',
            'Calculates shared aroma molecules',
            'Find natural flavor combinations'
          ],
          pageKey: 'pairing-explorer',
          buttonText: 'Pair an Ingredient'
        }
      ]
    },
    {
      id: 'network',
      title: '3. Flavor Network',
      icon: Network,
      badge: 'Visual Graph',
      accentColor: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30',
      description: 'Interactive map connecting Cocktails, Ingredients, and Compounds.',
      cards: [
        {
          icon: Network,
          title: 'Node Graph Map',
          tag: '3 View Modes',
          steps: [
            'Switch views: Ingredient, Cocktail, or Compound',
            'Single-click node: Inspect relationship stats',
            'Double-click node: Center map around it'
          ],
          pageKey: 'network',
          buttonText: 'Launch Network'
        },
        {
          icon: HelpCircle,
          title: 'Graph Color Legend',
          tag: 'Quick Guide',
          steps: [
            '🔵 Blue = Cocktails',
            '🟢 Green = Ingredients',
            '🔴 Coral = Flavor Compounds'
          ],
          pageKey: 'network',
          buttonText: 'Inspect Graph'
        }
      ]
    }
  ];

  return (
    <div className="w-full pt-20 md:pt-24 pb-16 px-6 md:px-12 max-w-5xl mx-auto flex flex-col gap-8 select-none animate-fade-in text-left">
      
      {/* Short & Clean Header */}
      <div className="text-center space-y-2">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-accent-coral">
          Quick Guide
        </span>
        <h1 className="text-3xl md:text-4xl font-black text-ink dark:text-zinc-100 tracking-tight">
          How to Use CocktailFlavorDB
        </h1>
        <p className="text-xs md:text-sm text-ink-muted dark:text-zinc-400 font-medium max-w-md mx-auto">
          Explore our platform in 3 easy steps. Select a category below to get started.
        </p>
      </div>

      {/* Category Tabs */}
      <div className="flex justify-center gap-2 flex-wrap">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'all'
              ? 'bg-accent-coral text-white shadow'
              : 'bg-white/60 dark:bg-zinc-900/60 text-zinc-500 dark:text-zinc-400 border border-zinc-200/50 dark:border-zinc-800'
          }`}
        >
          All Features
        </button>
        {categories.map((cat) => {
          const Icon = cat.icon;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveTab(cat.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                activeTab === cat.id
                  ? 'bg-accent-coral text-white shadow'
                  : 'bg-white/60 dark:bg-zinc-900/60 text-zinc-500 dark:text-zinc-400 border border-zinc-200/50 dark:border-zinc-800'
              }`}
            >
              <Icon size={14} />
              <span>{cat.title}</span>
            </button>
          );
        })}
      </div>

      {/* Simplified Sections */}
      <div className="space-y-10">
        {categories
          .filter((cat) => activeTab === 'all' || activeTab === cat.id)
          .map((cat) => (
            <section key={cat.id} className="space-y-4">
              
              {/* Category Header */}
              <div className="flex items-center justify-between border-b border-zinc-200/40 dark:border-zinc-800/60 pb-2">
                <div className="flex items-center gap-2">
                  <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${cat.accentColor}`}>
                    {cat.badge}
                  </span>
                  <h2 className="text-lg md:text-xl font-extrabold text-ink dark:text-zinc-100">
                    {cat.title}
                  </h2>
                </div>
                <p className="text-xs text-zinc-400 hidden sm:block font-medium">
                  {cat.description}
                </p>
              </div>

              {/* Minimal Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-4">
                {cat.cards.map((card, idx) => {
                  const CardIcon = card.icon;
                  return (
                    <GlassCard
                      key={idx}
                      className="p-5 border border-white/60 dark:border-zinc-800/80 bg-white/70 dark:bg-zinc-900/70 rounded-2xl flex flex-col justify-between hover:border-accent-coral/40 transition-all duration-200 group"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-xl bg-accent-coral/10 text-accent-coral flex items-center justify-center shrink-0">
                              <CardIcon size={16} />
                            </div>
                            <h3 className="text-sm font-bold text-ink dark:text-zinc-100 group-hover:text-accent-coral transition-colors">
                              {card.title}
                            </h3>
                          </div>
                          <span className="text-[8px] font-bold uppercase tracking-wider text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                            {card.tag}
                          </span>
                        </div>

                        {/* Short 3-step checklist */}
                        <div className="space-y-1.5 pt-1">
                          {card.steps.map((step, sIdx) => (
                            <div key={sIdx} className="flex items-center gap-2 text-xs text-ink-muted dark:text-zinc-300 font-medium">
                              <span className="w-4 h-4 rounded-full bg-accent-coral/10 text-accent-coral text-[9px] font-black flex items-center justify-center shrink-0">
                                {sIdx + 1}
                              </span>
                              <span className="truncate">{step}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Clean Action Link */}
                      {onNavigate && (
                        <button
                          onClick={() => {
                            onNavigate(card.pageKey);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="w-full mt-4 py-2 rounded-xl bg-zinc-100 hover:bg-accent-coral hover:text-white dark:bg-zinc-800 dark:hover:bg-accent-coral text-[10px] font-bold uppercase tracking-wider text-ink dark:text-zinc-200 transition-all flex items-center justify-center gap-1"
                        >
                          <span>{card.buttonText}</span>
                          <ArrowRight size={11} />
                        </button>
                      )}
                    </GlassCard>
                  );
                })}
              </div>

            </section>
          ))}
      </div>

      {/* Pro-Tip Bar */}
      <GlassCard className="p-4 border border-white/60 dark:border-zinc-800/80 bg-white/70 dark:bg-zinc-900/70 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <Sparkles className="text-accent-coral shrink-0" size={18} />
          <p className="text-ink-muted dark:text-zinc-300 font-medium">
            <strong className="text-ink dark:text-zinc-100 font-bold">Pro-Tip:</strong> Use <span className="text-accent-coral font-bold">Pairing Explorer</span> for ingredient ideas, then view <span className="text-accent-coral font-bold">Flavor Network</span> to see shared aroma molecules.
          </p>
        </div>
        {onNavigate && (
          <Button
            variant="secondary"
            onClick={() => {
              onNavigate('network');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="py-1.5 px-4 text-[10px] font-bold uppercase shrink-0 whitespace-nowrap"
          >
            Try Network Map
          </Button>
        )}
      </GlassCard>

    </div>
  );
}

export default HowToUse;
