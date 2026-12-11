import React, { useState } from 'react';
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Clock,
  Compass,
  CreditCard,
  Headphones,
  MapPin,
  Search,
  ShieldCheck,
} from 'lucide-react';
import heroHiaceImg from '../assets/images/hero_hiace_transit_1794724741650.jpg';
import rasSedrLagoonImg from '../assets/images/ras_sedr_lagoon_1794900079225.jpg';
import sharmCoastImg from '../assets/images/sharm_coast_destination_1794900079289.jpg';
import sinaiCoastalImg from '../assets/images/sinai_coastal_road_1794724742235.jpg';
import { useBus } from '../context/BusContext';
import { getSegmentFare, getStationById, STATIONS } from '../data/stationsAndPricing';
import { StationId } from '../types/bus';

interface LandingSectionsProps {
  originId: StationId;
  destinationId: StationId;
  onSelectPopularRoute: (origin: StationId, destination: StationId) => void;
  onSelectStationOrigin: (stationId: StationId) => void;
}

export const LandingSections: React.FC<LandingSectionsProps> = ({
  originId,
  destinationId,
  onSelectPopularRoute,
  onSelectStationOrigin,
}) => {
  const { t, language } = useBus();
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const features = [
    {
      num: '01',
      title: t.featSupportTitle,
      desc: t.featSupportDesc,
      Icon: Headphones,
    },
    {
      num: '02',
      title: t.featPunctualityTitle,
      desc: t.featPunctualityDesc,
      Icon: Clock,
    },
    {
      num: '03',
      title: t.featSafetyTitle,
      desc: t.featSafetyDesc,
      Icon: ShieldCheck,
    },
    {
      num: '04',
      title: t.featComfortTitle,
      desc: t.featComfortDesc,
      Icon: Armchair,
    },
  ];

  const steps = [
    {
      title: t.stepSearchTitle,
      desc: t.stepSearchDesc,
      Icon: Search,
    },
    {
      title: t.stepChooseTitle,
      desc: t.stepChooseDesc,
      Icon: CalendarCheck,
    },
    {
      title: t.stepPayTitle,
      desc: t.stepPayDesc,
      Icon: CreditCard,
    },
    {
      title: t.stepEnjoyTitle,
      desc: t.stepEnjoyDesc,
      Icon: Compass,
    },
  ];

  const featuredRoutes: Array<{
    key: string;
    origin: StationId;
    destination: StationId;
    image: string;
    noteAr: string;
    noteEn: string;
  }> = [
    {
      key: 'samanoud_sharm',
      origin: 'samanoud',
      destination: 'sharm_el_sheikh',
      image: sharmCoastImg,
      noteAr: 'سعر موحد لجميع المقاعد',
      noteEn: 'Fixed fare for all 15 seats',
    },
    {
      key: 'mahalla_sharm',
      origin: 'mahalla',
      destination: 'sharm_el_sheikh',
      image: sinaiCoastalImg,
      noteAr: '380 ج.م · مقعد #6 و #9 بـ 400 ج.م',
      noteEn: '380 EGP · Seats #6 & #9 at 400 EGP',
    },
    {
      key: 'tanta_ras_sedr',
      origin: 'tanta',
      destination: 'ras_sedr',
      image: rasSedrLagoonImg,
      noteAr: 'عبر نفق الشهيد وعيون موسى',
      noteEn: 'Via Ahmed Hamdi Tunnel & Ayoun Moussa',
    },
    {
      key: 'el_marg_sharm',
      origin: 'el_marg',
      destination: 'sharm_el_sheikh',
      image: heroHiaceImg,
      noteAr: 'انطلاق مباشر من موقف المرج الجديد',
      noteEn: 'Direct pickup from New El-Marg Hub',
    },
  ];

  const originStation = getStationById(originId);
  const destStation = getStationById(destinationId);
  const isSameStation = originId === destinationId;
  const DirectionArrow = language === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-16 py-12 sm:py-16">
      {/* 1. Value Propositions / Company Features (ميزات الشركة) */}
      <section id="company-features" className="scroll-mt-24 space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight [text-wrap:balance]">
            {t.featuresTitle}
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
            {t.featuresSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map(({ num, title, desc, Icon }) => (
            <div
              key={num}
              className="bg-white border border-zinc-200 rounded-2xl p-6 flex flex-col justify-between gap-5 transition-colors hover:border-zinc-400"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="w-11 h-11 rounded-xl bg-zinc-950 text-[#FACC15] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="font-mono-num text-xs font-extrabold text-zinc-400">
                  {num}
                </span>
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-extrabold text-zinc-950">{title}</h3>
                <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. How It Works (كيف نعمل) */}
      <section className="bg-zinc-950 text-white rounded-3xl p-6 sm:p-10 lg:p-12 border border-zinc-800 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-800 pb-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white [text-wrap:balance]">
              {t.howItWorksTitle}
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              {t.howItWorksSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-zinc-300">
            <span className="font-mono-num text-[#FACC15]">{t.fleetCapacity}</span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span className="font-mono-num">{t.routeCoverage}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map(({ title, desc, Icon }) => (
            <div
              key={title}
              className="bg-zinc-900/90 border border-zinc-800 rounded-2xl p-6 space-y-4"
            >
              <div className="w-11 h-11 rounded-xl bg-[#FACC15] text-zinc-950 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-extrabold text-white">{title}</h3>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Popular Routes (الوجهات الشائعة) */}
      <section id="popular-routes" className="scroll-mt-24 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight [text-wrap:balance]">
              {t.popularRoutes}
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
              {t.popularRoutesSub}
            </p>
          </div>
          <span className="font-mono-num text-xs font-bold text-zinc-600">
            {t.dailyTripsCountLabel} · {t.routeCoverage}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredRoutes.map((route) => {
            const orig = getStationById(route.origin);
            const dest = getStationById(route.destination);
            const fare = getSegmentFare(route.origin, route.destination);
            const imgFailed = Boolean(failedImages[route.key]);

            return (
              <article
                key={route.key}
                className="bg-white border border-zinc-200 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-zinc-400"
              >
                <div className="relative aspect-[4/3] bg-zinc-900 overflow-hidden">
                  {imgFailed ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 p-4 text-center">
                      <MapPin className="w-8 h-8 text-[#FACC15] mb-2" />
                      <span className="text-xs font-bold text-white">
                        {language === 'ar' ? dest.nameAr : dest.nameEn}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={route.image}
                      alt={
                        language === 'ar'
                          ? `${orig.nameAr} إلى ${dest.nameAr}`
                          : `${orig.nameEn} to ${dest.nameEn}`
                      }
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [route.key]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/85 via-zinc-950/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-2 text-white">
                    <div>
                      <span className="block text-[11px] font-semibold text-zinc-300">
                        {t.startingFrom}
                      </span>
                      <span className="font-mono-num text-xl font-extrabold text-[#FACC15]">
                        {fare} {t.egp}
                      </span>
                    </div>
                    <span className="font-mono-num text-[11px] font-semibold text-zinc-200">
                      {t.dailyTripsCountLabel}
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-base font-extrabold text-zinc-950">
                      {language === 'ar'
                        ? `${orig.nameAr} ⇄ ${dest.nameAr}`
                        : `${orig.nameEn} ⇄ ${dest.nameEn}`}
                    </h3>
                    <p className="text-xs text-zinc-600">
                      {language === 'ar' ? route.noteAr : route.noteEn}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectPopularRoute(route.origin, route.destination)}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] active:scale-[0.98] text-zinc-950 text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer"
                  >
                    <span>{t.bookRouteNow}</span>
                    <DirectionArrow className="w-3.5 h-3.5 shrink-0" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. Complete 18-Station Corridor Directory */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-extrabold text-zinc-950">
            {t.routeCoverage}
          </h2>
          <span className="text-xs font-semibold text-zinc-500">
            {language === 'ar'
              ? 'اضغط على أي محطة لتعيينها كمحطة قيام'
              : 'Tap any station to set it as your origin stop'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {STATIONS.map((st, idx) => {
            const isOrigin = st.id === originId;
            const isDest = st.id === destinationId;
            const minOrd = Math.min(originStation.order, destStation.order);
            const maxOrd = Math.max(originStation.order, destStation.order);
            const isInPath = !isSameStation && st.order >= minOrd && st.order <= maxOrd;

            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  if (st.id !== destinationId) {
                    onSelectStationOrigin(st.id);
                  }
                }}
                className={`p-3 rounded-xl border text-start transition-colors cursor-pointer ${
                  isOrigin || isDest
                    ? 'bg-[#FACC15] border-[#EAB308] text-zinc-950'
                    : isInPath
                    ? 'bg-yellow-50 border-yellow-300 text-zinc-950'
                    : 'bg-white border-zinc-200 text-zinc-700 hover:border-zinc-400'
                }`}
              >
                <span className="font-mono-num text-[11px] font-bold opacity-75 block">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-xs sm:text-sm font-bold block truncate">
                  {language === 'ar' ? st.nameAr : st.nameEn}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
