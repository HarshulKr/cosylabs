import React, { useState, useEffect } from 'react';
import { Sun, Moon, Menu, X } from 'lucide-react';
import useTheme from '../../hooks/useTheme';
import { publicAsset } from '../../lib/publicAsset';

export function Navbar({ currentPage, onNavigate, onShowPlaceholder }) {
  const { toggleTheme, isDark } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { label: 'Home', href: '#' },
    { label: 'Cocktails', href: '#cocktails' },
    { label: 'Ingredients', href: '#ingredients' },
    { label: 'Flavor compounds', href: '#flavor' },
    { label: 'Pairing explorer', href: '#pairing' },
    { label: 'Flavor network', href: '#network' },
    { label: 'How to use', href: '/how-to-use' },
    { label: 'About', href: '#about' },
    { label: 'FAQs', href: '#faqs' }
  ];

  const isActive = (item) => {
    const labelLower = item.label.toLowerCase();
    if (labelLower === 'how to use') return currentPage === 'how-to-use';
    if (labelLower === 'about') return currentPage === 'about';
    if (labelLower === 'faqs') return currentPage === 'faqs';
    if (labelLower === 'cocktails') return currentPage === 'cocktails';
    if (labelLower === 'ingredients') return currentPage === 'ingredients';
    if (labelLower === 'flavor compounds') return currentPage === 'flavors';
    if (labelLower === 'pairing explorer' || labelLower === 'paring explorer') return currentPage === 'pairing-explorer';
    if (labelLower === 'flavor network') return currentPage === 'network';
    if (labelLower === 'home') return currentPage === 'home';
    return false;
  };

  const handleLinkClick = (e, item) => {
    const labelLower = item.label.toLowerCase();

    if (labelLower === 'how to use') {
      e.preventDefault();
      onNavigate('how-to-use');
      setIsOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    
    if (labelLower === 'about') {
      e.preventDefault();
      onNavigate('about');
      setIsOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    
    if (labelLower === 'faqs') {
      e.preventDefault();
      onNavigate('faqs');
      setIsOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (labelLower === 'ingredients') {
      e.preventDefault();
      onNavigate('ingredients');
      setIsOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (labelLower === 'flavor compounds') {
      e.preventDefault();
      onNavigate('flavors');
      setIsOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (labelLower === 'pairing explorer' || labelLower === 'paring explorer') {
      e.preventDefault();
      onNavigate('pairing-explorer');
      setIsOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (labelLower === 'flavor network') {
      e.preventDefault();
      onNavigate('network');
      setIsOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (labelLower === 'cocktails') {
      e.preventDefault();
      onNavigate('cocktails');
      setIsOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (item.label === 'Home') {
      e.preventDefault();
      onNavigate('home');
      setIsOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // If we're not on home and clicked a home anchor
    if (currentPage !== 'home') {
      e.preventDefault();
      onNavigate('home');
      setIsOpen(false);
      setTimeout(() => {
        const targetId = item.href.substring(1);
        const element = document.getElementById(targetId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        } else {
          if (onShowPlaceholder) {
            onShowPlaceholder(item.label);
          }
        }
      }, 150);
      return;
    }

    // Already on home page
    const targetId = item.href.substring(1);
    const element = document.getElementById(targetId);
    if (element) {
      e.preventDefault();
      element.scrollIntoView({ behavior: 'smooth' });
      setIsOpen(false);
    } else {
      e.preventDefault();
      if (onShowPlaceholder) {
        onShowPlaceholder(item.label);
      }
      setIsOpen(false);
    }
  };

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-50 w-full flex items-center justify-between px-6 md:px-12 py-3 transition-all duration-300 backdrop-blur-md border-b
          ${isScrolled
            ? 'bg-white/90 border-zinc-200 dark:bg-zinc-950/90 dark:border-zinc-800/80 shadow-md'
            : 'bg-white/40 border-zinc-200/20 dark:bg-black/30 dark:border-zinc-900/10'}
        `}
      >
        {/* Left: Brand Logo & Title */}
        <a 
          href="#" 
          onClick={(e) => {
            e.preventDefault();
            onNavigate('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2 outline-none select-none shrink-0"
        >
          <img src={publicAsset('/logo.png')} alt="CocktailFlavorDB Logo" className="w-10 h-10 object-contain" />
          <span className="font-extrabold text-base md:text-lg tracking-tight text-ink dark:text-zinc-100">
            CocktailFlavorDB
          </span>
        </a>

        {/* Right: Desktop Menu Items & Actions */}
        <div className="flex items-center gap-6 xl:gap-8">
          {/* Desktop Menu Items */}
          <div className="hidden lg:flex items-center gap-6 xl:gap-8">
            {navItems.map((item) => {
              const active = isActive(item);
              return (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item)}
                  className={`text-xs font-semibold transition-colors duration-200 select-none whitespace-nowrap
                    ${active 
                      ? 'text-accent-coral dark:text-accent-coral font-bold' 
                      : 'text-ink-muted hover:text-ink dark:text-zinc-400 dark:hover:text-zinc-200'}
                  `}
                >
                  {item.label}
                </a>
              );
            })}
          </div>

          {/* Theme Toggle & Mobile Trigger */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="w-9 h-9 rounded-full flex items-center justify-center text-ink dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-all duration-300 focus:outline-none"
              aria-label="Toggle light and dark theme"
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center text-ink dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/80 transition-all duration-300 focus:outline-none"
              aria-label="Toggle menu"
            >
              {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-cream/95 dark:bg-zinc-950/95 backdrop-blur-md flex flex-col pt-24 px-6 animate-fade-in lg:hidden">
          <div className="flex flex-col gap-1 overflow-y-auto max-h-[70vh] py-4">
            {navItems.map((item) => {
              const active = isActive(item);
              return (
                <a
                  key={item.label}
                  href={item.href}
                  onClick={(e) => handleLinkClick(e, item)}
                  className={`w-full px-5 py-3 rounded-2xl text-sm font-bold transition-all duration-200
                    ${active 
                      ? 'bg-accent-coral/10 text-accent-coral' 
                      : 'text-ink hover:bg-white/50 dark:text-zinc-300 dark:hover:bg-zinc-900/60'}
                  `}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}

export default Navbar;
