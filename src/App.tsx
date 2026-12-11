import React from 'react';
import { MyBookingsView } from './components/MyBookingsView';
import { Navbar } from './components/Navbar';
import { SearchAndTripsWorkspace } from './components/SearchAndTripsWorkspace';
import { BusProvider, useBus } from './context/BusContext';

const AppShell: React.FC = () => {
  const { activeView, setActiveView, goToLandingSection, t, toast } = useBus();

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 text-zinc-900">
      <Navbar />

      <main className="flex-1">
        {activeView === 'book' && <SearchAndTripsWorkspace />}
        {activeView === 'my_bookings' && <MyBookingsView />}
      </main>

      <footer className="no-print border-t border-zinc-800 bg-zinc-950 text-zinc-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-6 border-b border-zinc-800">
            <div className="space-y-1.5">
              <span className="inline-block text-lg font-extrabold text-white border-b-2 border-[#FACC15] pb-0.5">
                {t.brandName}
              </span>
              <p className="text-xs text-zinc-400">{t.footerCopy}</p>
            </div>

            {/* Company Fleet & Route Stats */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm font-bold text-white">
              <span className="font-mono-num text-[#FACC15]">{t.fleetCapacity}</span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="font-mono-num">{t.routeCoverage}</span>
              <span aria-hidden="true" className="text-zinc-600">·</span>
              <span className="font-mono-num">{t.dailyDeparturesStat}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-400">
            <div className="flex flex-wrap items-center gap-5 font-semibold">
              <button
                type="button"
                onClick={() => goToLandingSection()}
                className="hover:text-[#FACC15] transition-colors cursor-pointer"
              >
                {t.navHome}
              </button>
              <button
                type="button"
                onClick={() => goToLandingSection('company-features')}
                className="hover:text-[#FACC15] transition-colors cursor-pointer"
              >
                {t.navFeatures}
              </button>
              <button
                type="button"
                onClick={() => goToLandingSection('popular-routes')}
                className="hover:text-[#FACC15] transition-colors cursor-pointer"
              >
                {t.navPopular}
              </button>
              <button
                type="button"
                onClick={() => setActiveView('my_bookings')}
                className="hover:text-[#FACC15] transition-colors cursor-pointer"
              >
                {t.navMyBookings}
              </button>
            </div>
            <span className="font-mono-num text-zinc-500">
              {t.brandName} © {new Date().getFullYear()}
            </span>
          </div>
        </div>
      </footer>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-zinc-950 text-[#FACC15] border border-zinc-800 px-5 py-3 rounded-xl shadow-lg text-xs sm:text-sm font-bold whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <BusProvider>
      <AppShell />
    </BusProvider>
  );
}
