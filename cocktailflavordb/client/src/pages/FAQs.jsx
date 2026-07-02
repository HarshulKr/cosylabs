import React, { useState } from 'react';
import GlassCard from '../components/ui/GlassCard';
import { ChevronDown, HelpCircle } from 'lucide-react';

export function FAQs() {
  const [openIndex, setOpenIndex] = useState(null);

  const toggleFAQ = (index) => {
    if (openIndex === index) {
      setOpenIndex(null);
    } else {
      setOpenIndex(index);
    }
  };

  const faqData = [
    {
      q: "What is CocktailFlavourDB?",
      a: "CocktailFlavourDB is a structured cocktail recipe database that helps users easily discover drinks based on their preferences. It provides detailed ingredients, quantities, and step-by-step instructions, along with powerful search filters for title, category, included/excluded ingredients, and nutrition."
    },
    {
      q: "What are the different concepts represented in CocktailFlavourDB, and how do they relate to each other?",
      a: "CocktailFlavourDB represents each cocktail as a structured record containing its basic details, ingredients, preparation steps, timings, nutrition, and ratings. Every cocktail is linked to its ingredients, instructions, and nutritional profile through a unified schema, enabling organized browsing and powerful search queries."
    },
    {
      q: "What types of queries are processed by CocktailFlavourDB?",
      a: "CocktailFlavourDB supports searches by title, category, ingredients (include/exclude), nutrition ranges, cooking processes, and utensils. All queries offer autocomplete and can be combined for precise results."
    },
    {
      q: "How do I use \"Cocktail Search\"?",
      a: "CocktailFlavourDB provides four search tabs: Title (search by name/category with autocomplete), Ingredients (include or exclude ingredients), Nutrition (filter by calorie, carb, protein, and fat ranges), and Advanced (combine all filters plus cooking processes and utensils). Results appear in a table, and each cocktail opens to its detailed recipe page."
    },
    {
      q: "How do I use \"Advanced Search\"?",
      a: "The Advanced Search tab lets you combine multiple filters—category/title, included or excluded ingredients, nutrition ranges, cooking processes, and utensils. Each section offers autocomplete and can be used alone or together to build complex queries, helping you find cocktails that fit very specific requirements."
    },
    {
      q: "What are CocktailFlavourDB Statistics?",
      a: "CocktailFlavourDB aggregates several dataset statistics:\n\n• UniqueIngredient: Tracks every unique ingredient and how frequently it appears across cocktails.\n• UniqueUtensils: Stores all utensils used in preparation along with their usage frequency.\n• UniqueInstructions: Records preparation processes (e.g., shaking, stirring, blending) and how often each method occurs.\n• Nutrition Statistics: Computes nutritional distributions (mean/min/max/std) for calories, carbohydrates, protein, and fat.\n\nThese datasets power advanced search filters and provide insights into ingredient popularity, preparation trends, and nutritional patterns."
    },
    {
      q: "What are the prerequisites required to use CocktailFlavourDB?",
      a: "CocktailFlavourDB is a simple web-based app that works on any modern browser with JavaScript and an active internet connection. No downloads or plugins are needed. It is fully responsive and supports both light and dark modes."
    },
    {
      q: "How are nutritional and alcohol content values calculated and sourced?",
      a: "Nutritional and alcohol content values are sourced from publicly available online databases and official product information. These data are programmatically aggregated and normalized through our data-mapping pipelines."
    },
    {
      q: "What are the categories ingredients are sorted into?",
      a: "Ingredients are grouped into Base Spirits, Liqueurs, Mixers, Juices, Syrups, Garnishes, and Condiments. Each category is linked to its functional role within the drink."
    },
    {
      q: "How does the integration of CocktailFlavourDB with FlavorDB work?",
      a: "CocktailFlavourDB is interconnected with FlavorDB for ingredient flavor-compound data and shared ingredient networks, enabling flavor analysis and discovery."
    },
    {
      q: "What browsers are supported by CocktailFlavourDB?",
      a: "Google Chrome (latest version recommended), Mozilla Firefox (latest version recommended), Microsoft Edge (latest version recommended), and Safari (latest version recommended on macOS and iOS)."
    },
    {
      q: "What is the Tech Stack used to build CocktailFlavourDB?",
      a: "• Frontend: React.js 18, Vite, React Router, Tailwind CSS, Radix UI, and React Query.\n• Backend: Node.js with Express.js.\n• Database: MySQL with structured relational tables and indexes.\n• Machine Learning: spaCy and Hugging Face transformers for NER, mapping, and similarity."
    },
    {
      q: "What are the sources of information for CocktailFlavourDB?",
      a: "Data sources include The CocktailFlavourDB API, IBA cocktail lists, and verified open datasets of drinks and ingredients."
    },
    {
      q: "Does CocktailFlavourDB use cookies?",
      a: "No. CocktailFlavourDB does not use cookies. We don’t track you, and no personal data is stored in your browser via cookies."
    },
    {
      q: "Can I access CocktailFlavourDB using my mobile phone?",
      a: "Yes, CocktailFlavourDB is fully responsive and works smoothly on mobile devices. It supports all major mobile browsers and touch-friendly layouts."
    },
    {
      q: "How do I contribute to the data in CocktailFlavourDB?",
      a: "You may contact us at bagler+cocktaildb@iiitd.ac.in for errata with relevant references. We will add a form soon."
    },
    {
      q: "What is the license under which CocktailFlavourDB is available?",
      a: "CocktailFlavourDB data is available under CC BY-NC-SA 3.0."
    },
    {
      q: "Who is the team behind CocktailFlavourDB?",
      a: "Prof. Ganesh Bagler (bagler+cocktaildb@iiitd.ac.in) and the Complex Systems Lab (CoSyLab) research team at IIIT-Delhi."
    },
    {
      q: "How should I cite CocktailFlavourDB?",
      a: "Please cite as: IIIT-Delhi. CocktailFlavourDB. Available at: https://cosylab.iiitd.edu.in/cocktaildb."
    }
  ];

  return (
    <div className="w-full pt-24 md:pt-28 pb-16 px-6 md:px-12 max-w-4xl mx-auto flex flex-col gap-8 md:gap-10 select-none">
      
      {/* Header */}
      <div className="w-full text-center animate-fade-in">
        <span className="text-[10px] md:text-xs font-bold tracking-widest text-accent-coral uppercase">
          Frequently asked questions
        </span>
        <h1 className="text-3xl md:text-4xl font-extrabold text-ink dark:text-zinc-100 tracking-tight mt-2 flex items-center justify-center gap-3">
          <HelpCircle className="text-accent-coral shrink-0" size={32} />
          <span>FAQs</span>
        </h1>
        <p className="text-xs md:text-sm text-ink-muted dark:text-zinc-400 max-w-lg mx-auto mt-3 leading-relaxed font-semibold">
          Quick answers about CocktailFlavourDB, search features, data sources, and usage.
        </p>
        <div className="h-1 w-12 bg-accent-coral mx-auto mt-4 rounded-full" />
      </div>

      {/* Accordions List */}
      <div className="flex flex-col gap-4 animate-fade-in">
        {faqData.map((item, idx) => {
          const isOpen = openIndex === idx;
          const displayIndex = idx + 1;
          
          return (
            <GlassCard 
              key={idx} 
              className={`p-0 overflow-hidden border transition-all duration-300
                ${isOpen 
                  ? 'border-accent-coral/40 dark:border-accent-coral/30 shadow-lg shadow-accent-coral/5' 
                  : 'border-white/40 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700/60 shadow-sm'}
              `}
            >
              {/* Question Clickable Header */}
              <button
                type="button"
                onClick={() => toggleFAQ(idx)}
                className="w-full flex items-center justify-between p-5 md:p-6 text-left focus:outline-none group select-none"
              >
                <div className="flex items-center gap-3 pr-4">
                  {/* Q Badge */}
                  <span className={`px-2 py-0.5 rounded-md font-extrabold text-[10px] md:text-xs uppercase border tracking-wider shrink-0 transition-colors duration-300
                    ${isOpen 
                      ? 'bg-accent-coral/10 border-accent-coral/30 text-accent-coral' 
                      : 'bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-ink-muted dark:text-zinc-400 group-hover:text-ink dark:group-hover:text-zinc-200'}
                  `}>
                    Q{displayIndex}
                  </span>
                  
                  {/* Question Text */}
                  <span className={`font-bold text-sm md:text-base transition-colors duration-300
                    ${isOpen 
                      ? 'text-accent-coral' 
                      : 'text-ink dark:text-zinc-200 group-hover:text-accent-coral'}
                  `}>
                    {item.q}
                  </span>
                </div>

                {/* Chevron Toggle Icon */}
                <div className={`p-1.5 rounded-full transition-all duration-300
                  ${isOpen 
                    ? 'bg-accent-coral/10 text-accent-coral rotate-180' 
                    : 'bg-zinc-100 dark:bg-zinc-800/60 text-ink-muted dark:text-zinc-400 group-hover:bg-zinc-200 dark:group-hover:bg-zinc-700/60'}
                `}>
                  <ChevronDown size={14} />
                </div>
              </button>

              {/* Answer Box */}
              {isOpen && (
                <div className="px-6 pb-5 pt-2 border-t border-zinc-200/50 dark:border-zinc-800/50 text-xs md:text-sm text-ink-muted dark:text-zinc-400 leading-relaxed whitespace-pre-wrap select-text animate-fade-in">
                  {item.a}
                </div>
              )}
            </GlassCard>
          );
        })}
      </div>

    </div>
  );
}

export default FAQs;
