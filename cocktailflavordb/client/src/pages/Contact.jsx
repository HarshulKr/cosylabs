import React from 'react';
import GlassCard from '../components/ui/GlassCard';
import { Mail, Phone, MapPin } from 'lucide-react';

export function Contact() {
  return (
    <div className="w-full pt-24 md:pt-28 pb-16 px-6 md:px-12 max-w-4xl mx-auto flex flex-col gap-8 md:gap-10 select-none">
      
      {/* Page Header */}
      <div className="w-full text-center animate-fade-in">
        <span className="text-[10px] md:text-xs font-bold tracking-widest text-accent-coral uppercase">
          Get In Touch
        </span>
        <h1 className="text-3xl md:text-4xl font-extrabold text-ink dark:text-zinc-100 tracking-tight mt-2">
          Contact us
        </h1>
        <div className="h-1 w-12 bg-accent-coral mx-auto mt-3 rounded-full" />
      </div>

      {/* Main Split Layout Card */}
      <GlassCard className="grid grid-cols-1 md:grid-cols-2 gap-8 p-6 md:p-10 border border-white/40 dark:border-zinc-800 shadow-2xl hover:shadow-xl transition-all duration-300 animate-fade-in">
        
        {/* Left Column: Contact info details */}
        <div className="flex flex-col text-left select-text">
          <span className="text-[10px] md:text-xs font-bold tracking-widest text-accent-coral uppercase tracking-widest leading-none">
            CoSyLab Research Team
          </span>
          <h2 className="text-xl md:text-2xl font-extrabold text-ink dark:text-zinc-100 tracking-tight mt-2.5">
            Prof. Ganesh Bagler
          </h2>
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
              <span>R&D Block</span>
              <span>Okhla Phase III, Near Govindpuri Metro Station</span>
              <span>New Delhi, India 110020</span>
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
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3504.646736200259!2d77.27027581508027!3d28.535313982457493!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390ce3c16e028cd1%3A0x65dc240ec4d4229b!2sIIIT-Delhi%20R%26D%20Block!5e0!3m2!1sen!2sin!4v1690000000000!5m2!1sen!2sin"
              className="w-full h-full border-0 absolute inset-0"
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>

      </GlassCard>

    </div>
  );
}

export default Contact;
