import React from 'react';
import { Globe } from 'lucide-react';
import { useBus } from '../context/BusContext';

export const Navbar: React.FC = () => {
  const {
    t,
    activeView,
    setActiveView,
    bookingStep,
    goToLandingSection,
    toggleLanguage,
  } = useBus();

  const handleBookNav = () => {
    goToLandingSection();
  };

  return (
    <header className="no-print sticky top-0 z-40 bg-white/95 backdrop-blur-sm text-zinc-900 border-b border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={handleBookNav}
          className="text-lg sm:text-xl font-extrabold tracking-tight text-zinc-950 hover:text-zinc-700 border-b-2 border-[#FACC15] pb-0.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
        >
          {t.brandName}
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Main navigation"
          className="flex items-center gap-4 sm:gap-6 overflow-x-auto"
        >
          <button
            type="button"
            onClick={handleBookNav}
            className={`relative py-2 text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15] ${
              activeView === 'book' && bookingStep === 'home'
                ? 'text-zinc-950'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            {t.navHome}
            {activeView === 'book' && bookingStep === 'home' && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-[#FACC15]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => goToLandingSection('company-features')}
            className="hidden md:inline-block relative py-2 text-sm font-bold text-zinc-500 hover:text-zinc-900 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
          >
            {t.navFeatures}
          </button>

          <button
            type="button"
            onClick={() => goToLandingSection('popular-routes')}
            className="hidden md:inline-block relative py-2 text-sm font-bold text-zinc-500 hover:text-zinc-900 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15]"
          >
            {t.navPopular}
          </button>

          <button
            type="button"
            onClick={() => setActiveView('my_bookings')}
            className={`relative py-2 text-sm font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FACC15] ${
              activeView === 'my_bookings'
                ? 'text-zinc-950'
                : 'text-zinc-500 hover:text-zinc-900'
            }`}
          >
            {t.navMyBookings}
            {activeView === 'my_bookings' && (
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-[#FACC15]"
              />
            )}
          </button>
        </nav>

        {/* Zone 3: Single primary action (Language Switcher) */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg bg-[#FACC15] text-zinc-950 hover:bg-[#EAB308] active:scale-[0.98] text-xs sm:text-sm font-extrabold whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900"
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span>{t.switchLang}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
