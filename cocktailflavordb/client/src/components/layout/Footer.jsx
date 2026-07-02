import React from 'react';
import {
  GraduationCap,
  Briefcase,
  Code2,
  Camera,
  Globe,
  BookOpen
} from 'lucide-react';
import { publicAsset } from '../../lib/publicAsset';

export function Footer({ onNavigate }) {
  const socialLinks = [
    { icon: <GraduationCap size={18} />, url: 'https://scholar.google.com/citations?user=qyth_0QAAAAJ', label: 'Google Scholar' },
    { icon: <Briefcase size={18} />, url: 'https://linkedin.com/in/ganeshbagler', label: 'LinkedIn' },
    { icon: <Globe size={18} />, url: 'https://x.com/gansbags', label: 'X (Twitter)' },
    { icon: <Code2 size={18} />, url: 'https://github.com/cosylabiiit', label: 'GitHub' },
    { icon: <BookOpen size={18} />, url: 'https://en.wikipedia.org/wiki/Ganesh_Bagler', label: 'Wikipedia' },
    { icon: <Camera size={18} />, url: 'https://instagram.com/gansbags', label: 'Instagram' }
  ];

  return (
    <footer className="bg-surface-dark text-zinc-400 py-12 px-6 border-t border-zinc-900">
      <div className="max-w-6xl mx-auto flex flex-col items-center gap-8">
        
        {/* Top: Logo & Branding */}
        <div className="flex flex-col sm:flex-row items-center gap-3 select-none">
          <img src={publicAsset('/cosylab_logo.png')} alt="CoSyLab Logo" className="h-10 w-auto object-contain brightness-0 invert" />
          <div className="h-6 w-[1px] bg-zinc-800 hidden sm:block" />
          <span className="text-zinc-200 font-bold tracking-wider uppercase text-xs">
            Complex Systems Lab
          </span>
        </div>

        {/* Center: Social Links */}
        <div className="flex items-center justify-center gap-3.5 flex-wrap">
          {socialLinks.map((link, idx) => (
            <a
              key={idx}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-800/80 flex items-center justify-center hover:bg-accent-coral hover:text-white hover:border-accent-coral hover:scale-105 active:scale-95 transition-all duration-300 shadow-md text-zinc-400"
              aria-label={link.label}
            >
              {link.icon}
            </a>
          ))}
        </div>

        {/* Bottom: Legal Text & Credits */}
        <div className="w-full max-w-3xl text-center flex flex-col gap-4 text-xs md:text-sm leading-relaxed border-t border-zinc-900/60 pt-6">
          <p className="font-semibold text-zinc-300">
            IIIT-Delhi | Prof. Ganesh Bagler
          </p>

          <p className="text-zinc-500 max-w-2xl mx-auto text-[11px] leading-relaxed">
            Medical Disclaimer: The contents of this website, such as text, graphics, images, and other material are for informational purposes only. The content is not intended to be a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition.
          </p>

          <div className="flex flex-col md:flex-row items-center justify-center gap-2 md:gap-4 text-zinc-500 text-[11px] font-medium">
            <span>© 2026 CoSyLab (IIIT-Delhi). All rights reserved.</span>
            <span className="hidden md:inline text-zinc-700">•</span>
            <span>
              Licensed under <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/" target="_blank" rel="noopener noreferrer" className="hover:text-accent-coral underline transition-all duration-300">CC BY-NC-SA 3.0</a>
            </span>
          </div>
        </div>

      </div>
    </footer>
  );
}

export default Footer;
