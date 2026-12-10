import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Bus,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  Globe,
  Lock,
  LogIn,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Ticket,
  User,
  X,
} from 'lucide-react';
import busHeroImg from './bus-hero.jpg';
import {
  formatArabicDate,
  getEffectiveSeatPrice,
  getStationIndexByName,
  getTodayISO,
  getWhatsAppUrl,
  HIACE_LAYOUT,
  INBOUND_STATIONS,
  inferDirectionFromStations,
  SPECIAL_SHARM_SEATS,
  STATIONS,
} from './busConfig';
import { supabase } from './supabase';
import {
  createCustomerBookings,
  fetchCustomerTripsForDate,
  type CustomerTripOption,
} from './customerBookingService';
import type { BookingRecord, TripDirection } from './booking';

const ALL_STATION_NAMES = Array.from(
  new Set([...STATIONS.map((s) => s.name), ...INBOUND_STATIONS.map((s) => s.name)])
);

const i18n = {
  ar: {
    brandTitle: 'أبو كريم باص',
    brandSub: 'للنقل والسياحة',
    langLabel: 'English',
    login: 'دخول',
    myTrips: 'تذاكري',
    heroTitle: 'رحلتك تبدأ من هنا',
    heroSub: 'احجز تذكرتك بسهولة واستمتع برحلة مريحة وآمنة مع أبو كريم باص',
    searchTitle: 'ابحث عن رحلة',
    oneway: 'ذهاب فقط',
    roundtrip: 'ذهاب وعودة',
    from: 'من',
    to: 'إلى',
    date: 'التاريخ',
    returnDate: 'تاريخ العودة',
    searchBtn: 'بحث عن الرحلات',
    policy: 'سياسة الاسترجاع والخصوصية',
    loading: 'جاري تحميل الرحلات...',
    back: 'تعديل البحث',
    step1: 'اختر الرحلة',
    step2: 'ادفع بأمان',
    step3: 'استمتع برحلتك',
    availTrips: 'الرحلات المتاحة',
    availSub: 'اختر الموعد المناسب لجدولك',
    sortByTime: 'ترتيب حسب الموعد',
    currency: 'ج.م',
    departure: 'القيام',
    seatsAvail: 'مقاعد متاحة',
    tripCompleted: 'الرحلة مكتملة',
    tripLocked: 'مغلق من الإدارة',
    enRoute: 'في الطريق حالياً',
    selectSeat: 'اختر مقعدك',
    hideSeats: 'إخفاء المقاعد',
    avail: 'متاح',
    booked: 'محجوز',
    driver: 'السائق',
    specialSeat: 'مميز',
    selectedSeats: 'المقاعد المختارة',
    confirmSeat: 'تأكيد',
    seatWord: 'مقعد',
    bookSeatTitle: 'حجز مقعد',
    totalPrice: 'الإجمالي',
    policeTitle: 'خصم الشرطة (20%)',
    apply: 'تفعيل',
    selectStations: 'تأكيد محطات الركوب والنزول:',
    payOnBoard: 'الدفع عند الصعود',
    vodafoneCash: 'فودافون كاش (حجز 15 دقيقة)',
    instapay: 'إنستا باي (حجز 15 دقيقة)',
    payNow: 'تأكيد الحجز الآن',
    pleaseLogin: 'برجاء تسجيل الدخول أولاً لإتمام الحجز',
    loginTitle: 'تسجيل الدخول - أبو كريم باص',
    confirmLogin: 'تأكيد الدخول',
    ticketsTitle: 'تذاكري المحجوزة',
    noTickets: 'لا توجد حجوزات حتى الآن',
    bookedOk: 'تم تأكيد حجزك بنجاح!',
    whatsappTicket: 'إرسال التذكرة واتساب',
  },
  en: {
    brandTitle: 'ABOU KARIM BUS',
    brandSub: 'Transport & Tourism',
    langLabel: 'العربية',
    login: 'Login',
    myTrips: 'My Trips',
    heroTitle: 'Your Journey Starts Here',
    heroSub: 'Book your ticket easily and enjoy a comfortable trip with Abou Karim Bus',
    searchTitle: 'Search for Trips',
    oneway: 'One Way',
    roundtrip: 'Round Trip',
    from: 'From',
    to: 'To',
    date: 'Date',
    returnDate: 'Return Date',
    searchBtn: 'Search Trips',
    policy: 'Return and Privacy Policy',
    loading: 'Loading trips...',
    back: 'Edit Search',
    step1: 'Select Trip',
    step2: 'Pay Securely',
    step3: 'Enjoy Your Trip',
    availTrips: 'Available Trips',
    availSub: 'Choose the journey that best suits your schedule',
    sortByTime: 'Sort by Departure Time',
    currency: 'EGP',
    departure: 'Departure',
    seatsAvail: 'Seats available',
    tripCompleted: 'Trip Completed',
    tripLocked: 'Closed by Admin',
    enRoute: 'En Route Now',
    selectSeat: 'Select Your Seat',
    hideSeats: 'Hide Seats',
    avail: 'Available',
    booked: 'Booked',
    driver: 'Driver',
    specialSeat: 'VIP',
    selectedSeats: 'Selected Seats',
    confirmSeat: 'Confirm',
    seatWord: 'Seat',
    bookSeatTitle: 'Book Seat',
    totalPrice: 'Total Price',
    policeTitle: 'Police Discount (20%)',
    apply: 'Apply',
    selectStations: 'Confirm boarding & drop-off stations:',
    payOnBoard: 'Pay on Board',
    vodafoneCash: 'Vodafone Cash (15-min hold)',
    instapay: 'InstaPay (15-min hold)',
    payNow: 'Confirm Booking',
    pleaseLogin: 'Please login first to complete booking',
    loginTitle: 'Login - Abou Karim Bus',
    confirmLogin: 'Sign In',
    ticketsTitle: 'My Confirmed Tickets',
    noTickets: 'No bookings yet',
    bookedOk: 'Booking confirmed successfully!',
    whatsappTicket: 'Send Ticket via WhatsApp',
  },
};

const STORAGE_TICKETS_KEY = 'abou_karim_customer_tickets_v1';
const STORAGE_USER_KEY = 'abou_karim_customer_user_v1';

export function App() {
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [view, setView] = useState<'search' | 'loading' | 'trips'>('search');

  const [tripType, setTripType] = useState<'oneway' | 'roundtrip'>('oneway');
  const [fromStation, setFromStation] = useState<string>('المحلة الكبرى');
  const [toStation, setToStation] = useState<string>('شرم الشيخ');
  const [travelDate, setTravelDate] = useState<string>(() => getTodayISO());
  const [returnDate, setReturnDate] = useState<string>(() => getTodayISO());

  const [stationPickerTarget, setStationPickerTarget] = useState<'from' | 'to' | null>(null);
  const [stationSearch, setStationSearch] = useState<string>('');

  const [trips, setTrips] = useState<CustomerTripOption[]>([]);
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [selectedSeatsByKey, setSelectedSeatsByKey] = useState<Record<string, number[]>>({});

  const [activeBookingTrip, setActiveBookingTrip] = useState<CustomerTripOption | null>(null);
  const [policeDiscount, setPoliceDiscount] = useState<boolean>(false);
  const [modalFrom, setModalFrom] = useState<string>('المحلة الكبرى');
  const [modalTo, setModalTo] = useState<string>('شرم الشيخ');
  const [phone1, setPhone1] = useState<string>('');
  const [phone2, setPhone2] = useState<string>('');
  const [nationalId, setNationalId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'pay_on_board' | 'vodafone_cash' | 'instapay'>('pay_on_board');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formErrors, setFormErrors] = useState<{ p1?: boolean; p2?: boolean; nid?: boolean }>({});

  const [user, setUser] = useState<{ name: string; phone: string } | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loginOpen, setLoginOpen] = useState<boolean>(false);
  const [loginName, setLoginName] = useState<string>('');
  const [loginPhone, setLoginPhone] = useState<string>('');

  const [ticketsOpen, setTicketsOpen] = useState<boolean>(false);
  const [policyOpen, setPolicyOpen] = useState<boolean>(false);
  const [myTickets, setMyTickets] = useState<BookingRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_TICKETS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [toast, setToast] = useState<{ msg: string; type: 'warn' | 'ok' } | null>(null);

  const t = i18n[lang];
  const direction: TripDirection = useMemo(
    () => inferDirectionFromStations(fromStation, toStation),
    [fromStation, toStation]
  );

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const showToast = (msg: string, type: 'warn' | 'ok' = 'warn') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  };

  const loadTrips = useCallback(async () => {
    const data = await fetchCustomerTripsForDate(travelDate, direction);
    setTrips(data);
    if (data.length > 0 && !expandedKey) {
      const firstOpen = data.find((tr) => !tr.isLocked && !tr.isEnded && !tr.isPassed);
      if (firstOpen) setExpandedKey(`${firstOpen.tripTime}__${firstOpen.vehicleNumber}`);
    }
  }, [travelDate, direction, expandedKey]);

  // Live Supabase Realtime sync when viewing trips
  useEffect(() => {
    if (view !== 'trips') return;
    const channel = supabase
      .channel('abou-karim-customer-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
        loadTrips();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_configs' }, () => {
        loadTrips();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [view, loadTrips]);

  const handleSearch = async () => {
    if (fromStation === toStation) {
      showToast(lang === 'ar' ? 'يرجى اختيار محطة وصول مختلفة' : 'Please select a different destination');
      return;
    }
    setView('loading');
    try {
      await loadTrips();
      setView('trips');
    } catch {
      showToast(lang === 'ar' ? 'تعذر تحميل الرحلات، تأكد من الاتصال' : 'Failed to load trips');
      setView('search');
    }
  };

  const sortedTrips = useMemo(() => {
    return [...trips].sort((a, b) =>
      sortAsc ? a.tripTime.localeCompare(b.tripTime) : b.tripTime.localeCompare(a.tripTime)
    );
  }, [trips, sortAsc]);

  const calcSeatPrice = (trip: CustomerTripOption, seatNumber: number) => {
    const fromIdx = getStationIndexByName(fromStation, direction);
    const toIdx = getStationIndexByName(toStation, direction);
    return getEffectiveSeatPrice({
      fromIndex: fromIdx >= 0 ? fromIdx : 0,
      toIndex: toIdx >= 0 ? toIdx : direction === 'inbound' ? 15 : 17,
      seatNumber,
      direction,
      basePrice: trip.basePrice,
      seatPrices: trip.seatPrices,
    }).price;
  };

  const openBookingModal = (trip: CustomerTripOption) => {
    setActiveBookingTrip(trip);
    setPoliceDiscount(false);
    setModalFrom(fromStation);
    setModalTo(toStation);
    setPhone1(user?.phone || '');
    setPhone2(user?.phone || '');
    setFormErrors({});
  };

  const handleConfirmBooking = async () => {
    if (!activeBookingTrip) return;
    const key = `${activeBookingTrip.tripTime}__${activeBookingTrip.vehicleNumber}`;
    const seats = selectedSeatsByKey[key] ?? [];
    if (seats.length === 0) return;

    const p1Ok = /^01[0-9]{9}$/.test(phone1.trim());
    const p2Ok = /^01[0-9]{9}$/.test(phone2.trim());
    const nidOk = /^[0-9]{14}$/.test(nationalId.trim());
    setFormErrors({ p1: !p1Ok, p2: !p2Ok, nid: !nidOk });
    if (!p1Ok || !p2Ok || !nidOk) return;

    if (!user) {
      showToast(t.pleaseLogin);
      setLoginPhone(phone1.trim());
      setLoginOpen(true);
      return;
    }

    setSubmitting(true);
    try {
      const created = await createCustomerBookings({
        travelDate,
        tripTime: activeBookingTrip.tripTime,
        direction,
        vehicleNumber: activeBookingTrip.vehicleNumber,
        seatNumbers: seats,
        passengerName: user.name,
        phone: phone1.trim(),
        nationalId: nationalId.trim(),
        fromStation: modalFrom,
        toStation: modalTo,
        paymentMethod,
        policeDiscount,
        basePrice: activeBookingTrip.basePrice,
        seatPrices: activeBookingTrip.seatPrices,
      });

      const updatedTickets = [...created, ...myTickets];
      setMyTickets(updatedTickets);
      try {
        localStorage.setItem(STORAGE_TICKETS_KEY, JSON.stringify(updatedTickets));
      } catch {
        // ignore storage error
      }

      setSelectedSeatsByKey((prev) => ({ ...prev, [key]: [] }));
      setActiveBookingTrip(null);
      await loadTrips();
      showToast(t.bookedOk, 'ok');
      setTicketsOpen(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'حدث خطأ أثناء الحجز');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = () => {
    const cleanName = loginName.trim() || 'عميل أبو كريم';
    const cleanPhone = loginPhone.trim() || '01000000000';
    const nextUser = { name: cleanName, phone: cleanPhone };
    setUser(nextUser);
    try {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(nextUser));
    } catch {
      // ignore
    }
    setLoginOpen(false);
    showToast(lang === 'ar' ? `أهلاً بك يا ${cleanName}` : `Welcome, ${cleanName}`, 'ok');
  };

  const activeBookingSeats = activeBookingTrip
    ? selectedSeatsByKey[`${activeBookingTrip.tripTime}__${activeBookingTrip.vehicleNumber}`] ?? []
    : [];

  const activeBookingTotal = useMemo(() => {
    if (!activeBookingTrip) return 0;
    const raw = activeBookingSeats.reduce(
      (sum, s) => sum + calcSeatPrice(activeBookingTrip, s),
      0
    );
    return policeDiscount ? Math.round(raw * 0.8) : raw;
  }, [activeBookingTrip, activeBookingSeats, policeDiscount]);

  return (
    <div className="min-h-screen bg-[#f4f2f7] flex flex-col">
      {toast && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-[100] px-4 py-2.5 rounded-xl shadow-lg text-xs font-bold border max-w-[92vw] ${
            toast.type === 'ok'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-amber-50 text-amber-900 border-amber-300'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="w-full max-w-md mx-auto min-h-screen bg-[#f6f4f9] shadow-2xl flex flex-col relative">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-purple-100 px-4 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setView('search')}
            className="flex items-center gap-2 text-start"
          >
            <div className="w-9 h-9 rounded-full bg-purple-900 flex items-center justify-center text-white shadow-sm shrink-0">
              <Bus className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-extrabold text-purple-950">{t.brandTitle}</div>
              <div className="text-[10px] font-semibold text-purple-600">{t.brandSub}</div>
            </div>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTicketsOpen(true)}
              className="px-2.5 py-1.5 rounded-lg bg-purple-50 text-purple-900 text-xs font-bold hover:bg-purple-100 transition flex items-center gap-1"
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>{t.myTrips}</span>
              {myTickets.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-purple-800 text-white text-[10px]">
                  {myTickets.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
              className="px-2.5 py-1.5 rounded-lg border border-purple-200 bg-white text-purple-900 text-xs font-bold hover:bg-purple-50 flex items-center gap-1"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{t.langLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-purple-800 text-white text-xs font-bold hover:bg-purple-900 flex items-center gap-1"
            >
              {user ? <User className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
              <span>{user ? user.name.split(' ')[0] : t.login}</span>
            </button>
          </div>
        </header>

        {/* VIEW 1: SEARCH */}
        {view === 'search' && (
          <main className="flex-1 flex flex-col pb-8">
            <section className="relative h-56 w-full overflow-hidden">
              <img src={busHeroImg} alt="Abou Karim Bus" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-br from-purple-950/90 via-purple-800/75 to-indigo-950/85 flex flex-col justify-center px-5 pb-6">
                <h1 className="text-2xl font-extrabold text-white mb-1.5">{t.heroTitle}</h1>
                <p className="text-xs sm:text-sm text-purple-100 leading-relaxed max-w-xs">
                  {t.heroSub}
                </p>
              </div>
            </section>

            <section className="-mt-7 mx-3.5 bg-white rounded-3xl shadow-xl border border-purple-100 p-5 relative z-10">
              <div className="text-center mb-4">
                <h2 className="text-base font-extrabold text-purple-900 inline-block border-b-2 border-purple-700 pb-1">
                  {t.searchTitle}
                </h2>
              </div>

              <div className="flex items-center justify-center gap-6 mb-4">
                <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-gray-700">
                  <input
                    type="radio"
                    checked={tripType === 'oneway'}
                    onChange={() => setTripType('oneway')}
                    className="accent-purple-800 w-4 h-4"
                  />
                  <span>{t.oneway}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-gray-700">
                  <input
                    type="radio"
                    checked={tripType === 'roundtrip'}
                    onChange={() => setTripType('roundtrip')}
                    className="accent-purple-800 w-4 h-4"
                  />
                  <span>{t.roundtrip}</span>
                </label>
              </div>

              {/* From */}
              <div className="mb-3">
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-700 mb-1.5">
                  <MapPin className="w-3.5 h-3.5 text-orange-500" />
                  <span>{t.from}</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setStationSearch('');
                    setStationPickerTarget('from');
                  }}
                  className="w-full px-3.5 py-3 rounded-xl bg-gray-100 hover:bg-gray-200/70 border border-gray-200 flex items-center justify-between text-sm font-semibold text-gray-800"
                >
                  <span>{fromStation}</span>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>
              </div>

              {/* Swap */}
              <div className="flex justify-center -my-1.5 relative z-10">
                <button
                  type="button"
                  onClick={() => {
                    const prevFrom = fromStation;
                    setFromStation(toStation);
                    setToStation(prevFrom);
                  }}
                  className="w-8 h-8 rounded-full bg-purple-100 text-purple-800 hover:bg-purple-200 border border-purple-200 flex items-center justify-center shadow-sm"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>

              {/* To */}
              <div className="mb-3">
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-700 mb-1.5">
                  <MapPin className="w-3.5 h-3.5 text-purple-700" />
                  <span>{t.to}</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setStationSearch('');
                    setStationPickerTarget('to');
                  }}
                  className="w-full px-3.5 py-3 rounded-xl bg-gray-100 hover:bg-gray-200/70 border border-gray-200 flex items-center justify-between text-sm font-semibold text-gray-800"
                >
                  <span>{toStation}</span>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </button>
              </div>

              {/* Date */}
              <div className="mb-4">
                <label className="flex items-center gap-1.5 text-xs font-bold text-gray-700 mb-1.5">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{t.date}</span>
                </label>
                <input
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl bg-gray-100 border border-gray-200 text-sm font-semibold text-gray-800"
                />
              </div>

              {tripType === 'roundtrip' && (
                <div className="mb-4">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-gray-700 mb-1.5">
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t.returnDate}</span>
                  </label>
                  <input
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3.5 py-3 rounded-xl bg-gray-100 border border-gray-200 text-sm font-semibold text-gray-800"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleSearch}
                className="w-full py-3.5 rounded-xl bg-purple-800 hover:bg-purple-900 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition"
              >
                <Search className="w-4 h-4" />
                <span>{t.searchBtn}</span>
              </button>

              <div className="text-center mt-3">
                <button
                  type="button"
                  onClick={() => setPolicyOpen(true)}
                  className="text-xs font-semibold text-purple-700 hover:underline"
                >
                  {t.policy}
                </button>
              </div>
            </section>
          </main>
        )}

        {/* VIEW 2: LOADING */}
        {view === 'loading' && (
          <section className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-12 h-12 rounded-full border-4 border-purple-200 border-t-purple-800 animate-spin mb-4" />
            <p className="text-sm font-bold text-purple-900">{t.loading}</p>
          </section>
        )}

        {/* VIEW 3: AVAILABLE TRIPS */}
        {view === 'trips' && (
          <main className="flex-1 flex flex-col pb-8">
            <div className="relative h-36 w-full overflow-hidden">
              <img src={busHeroImg} alt="Abou Karim Fleet" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-br from-purple-950/90 via-purple-800/75 to-indigo-950/85 flex flex-col justify-between p-4">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setView('search')}
                    className="px-3 py-1 rounded-full bg-white/20 hover:bg-white/30 text-white text-xs font-bold backdrop-blur-sm"
                  >
                    {t.back}
                  </button>
                  <span className="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold truncate">
                    {fromStation} ← {toStation}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-white">
                  <div className="flex flex-col items-center">
                    <MapPin className="w-4 h-4 mb-1" />
                    <span className="text-[10px] font-semibold">{t.step1}</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <CreditCard className="w-4 h-4 mb-1" />
                    <span className="text-[10px] font-semibold">{t.step2}</span>
                  </div>
                  <div className="flex flex-col items-center">
                    <Bus className="w-4 h-4 mb-1" />
                    <span className="text-[10px] font-semibold">{t.step3}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-4 pt-4 pb-2 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-purple-950">{t.availTrips}</h2>
                <p className="text-[11px] text-gray-500">{formatArabicDate(travelDate)}</p>
              </div>
              <button
                type="button"
                onClick={() => setSortAsc((s) => !s)}
                className="px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-xs font-bold text-purple-900 shadow-sm flex items-center gap-1"
              >
                <span>{sortAsc ? '↑' : '↓'}</span>
                <span>{t.sortByTime}</span>
              </button>
            </div>

            <div className="px-3.5 space-y-4 mt-2">
              {sortedTrips.map((trip) => {
                const key = `${trip.tripTime}__${trip.vehicleNumber}`;
                const takenSet = new Set([...trip.bookedSeats, ...trip.disabledSeats]);
                const availCount = Math.max(0, 15 - takenSet.size);
                const isClosed = trip.isLocked || trip.isEnded || trip.isPassed || availCount === 0;
                const isExpanded = expandedKey === key;
                const selectedSeats = selectedSeatsByKey[key] ?? [];
                const samplePrice = calcSeatPrice(trip, 3);

                return (
                  <div
                    key={key}
                    className="bg-white rounded-3xl shadow-md border border-purple-100 p-4"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-3 py-1 rounded-full bg-amber-300 text-amber-950 text-xs font-extrabold">
                        {samplePrice} {t.currency}
                      </span>
                      <div className="text-end">
                        <div className="text-xs font-extrabold text-gray-800 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-purple-700" />
                          <span>{trip.label} ({trip.tripTime})</span>
                        </div>
                        <div className="text-[11px] font-semibold text-gray-500">
                          {trip.vehicleLabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex-1 text-center">
                        <div className="text-[10px] font-bold text-gray-400 mb-0.5">{t.from}</div>
                        <div className="px-2.5 py-2 rounded-xl bg-purple-100 text-purple-950 text-xs font-extrabold truncate">
                          {trip.routeFrom || fromStation}
                        </div>
                      </div>
                      <div className="w-7 h-7 rounded-full bg-purple-800 text-white flex items-center justify-center text-xs shrink-0 mt-3">
                        ⇄
                      </div>
                      <div className="flex-1 text-center">
                        <div className="text-[10px] font-bold text-gray-400 mb-0.5">{t.to}</div>
                        <div className="px-2.5 py-2 rounded-xl bg-purple-100 text-purple-950 text-xs font-extrabold truncate">
                          {trip.routeTo || toStation}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={isClosed}
                        onClick={() => setExpandedKey(isExpanded ? null : key)}
                        className={`flex-1 py-2.5 px-3 rounded-xl font-bold text-xs text-white transition flex items-center justify-center gap-1 ${
                          isClosed
                            ? 'bg-red-700 opacity-90 cursor-not-allowed'
                            : 'bg-purple-800 hover:bg-purple-900'
                        }`}
                      >
                        {trip.isLocked ? (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>{t.tripLocked}</span>
                          </>
                        ) : isClosed ? (
                          <span>{t.tripCompleted}</span>
                        ) : isExpanded ? (
                          <>
                            <ChevronUp className="w-4 h-4" />
                            <span>{t.hideSeats}</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4" />
                            <span>{t.selectSeat}</span>
                          </>
                        )}
                      </button>

                      <div className="text-[11px] font-extrabold text-purple-900 whitespace-nowrap">
                        {availCount} {t.seatsAvail}
                      </div>
                    </div>

                    {isExpanded && !isClosed && (
                      <div className="mt-4 pt-4 border-t border-purple-100">
                        <div className="flex items-center justify-center gap-4 text-[11px] font-bold text-gray-600 mb-3">
                          <span className="flex items-center gap-1">
                            <span className="w-3 h-3 rounded bg-purple-300 inline-block" />
                            {t.avail}
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-3 h-3 rounded bg-gray-300 inline-block" />
                            {t.booked}
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-3 h-3 rounded bg-purple-900 inline-block" />
                            {t.driver}
                          </span>
                        </div>

                        <div className="bg-gray-100 rounded-2xl p-3 max-w-[280px] mx-auto space-y-2.5">
                          {HIACE_LAYOUT.map((row) => (
                            <div
                              key={row.rowLabel}
                              className={`grid gap-2 ${
                                row.isFrontCab
                                  ? 'grid-cols-3'
                                  : row.seats.length === 4
                                    ? 'grid-cols-4'
                                    : 'grid-cols-3'
                              }`}
                            >
                              {row.isFrontCab && (
                                <div className="h-12 rounded-xl bg-purple-900 text-white flex flex-col items-center justify-center text-[11px] font-extrabold">
                                  <span>D</span>
                                  <span className="text-[9px]">{t.driver}</span>
                                </div>
                              )}
                              {row.seats.map((seatDef) => {
                                if (!seatDef) return null;
                                const sNum = seatDef.seatNumber;
                                const isTaken = takenSet.has(sNum);
                                const isSel = selectedSeats.includes(sNum);
                                const isVip = SPECIAL_SHARM_SEATS.includes(sNum);
                                return (
                                  <button
                                    key={sNum}
                                    type="button"
                                    disabled={isTaken}
                                    onClick={() => {
                                      setSelectedSeatsByKey((prev) => {
                                        const cur = prev[key] ?? [];
                                        const next = cur.includes(sNum)
                                          ? cur.filter((x) => x !== sNum)
                                          : [...cur, sNum].sort((a, b) => a - b);
                                        return { ...prev, [key]: next };
                                      });
                                    }}
                                    className={`h-12 rounded-xl flex flex-col items-center justify-center text-xs font-extrabold transition ${
                                      isTaken
                                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                        : isSel
                                          ? 'bg-purple-900 text-white ring-2 ring-purple-400'
                                          : isVip
                                            ? 'bg-amber-200 hover:bg-amber-300 text-amber-950'
                                            : 'bg-purple-300/80 hover:bg-purple-400/80 text-purple-950'
                                    }`}
                                  >
                                    <span className="flex items-center gap-0.5">
                                      {isSel && <Check className="w-3 h-3" />}
                                      {sNum}
                                    </span>
                                    <span className="text-[9px] font-semibold">
                                      {isVip ? t.specialSeat : `${calcSeatPrice(trip, sNum)}`}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          ))}
                        </div>

                        {selectedSeats.length > 0 && (
                          <div className="mt-3 space-y-2">
                            <div className="bg-purple-50 border border-purple-200 rounded-xl px-3 py-2 flex items-center justify-between text-xs font-bold text-purple-950">
                              <span>
                                {t.selectedSeats}: {selectedSeats.join(', ')}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-purple-800 text-white text-[11px]">
                                {selectedSeats.length}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => openBookingModal(trip)}
                              className="w-full py-3 rounded-xl bg-purple-800 hover:bg-purple-900 text-white font-extrabold text-sm shadow transition"
                            >
                              {t.confirmSeat} {selectedSeats.length} {t.seatWord}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </main>
        )}
      </div>

      {/* Station Picker Modal */}
      {stationPickerTarget && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[82vh] flex flex-col shadow-2xl">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-purple-950">
                {stationPickerTarget === 'from' ? t.from : t.to}
              </h3>
              <button
                type="button"
                onClick={() => setStationPickerTarget(null)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-gray-100">
              <input
                type="text"
                value={stationSearch}
                onChange={(e) => setStationSearch(e.target.value)}
                placeholder={lang === 'ar' ? 'ابحث باسم المحطة...' : 'Search station...'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-100 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-600"
              />
            </div>
            <div className="overflow-y-auto p-2 space-y-1 flex-1">
              {ALL_STATION_NAMES.filter((s) =>
                s.toLowerCase().includes(stationSearch.trim().toLowerCase())
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    if (stationPickerTarget === 'from') setFromStation(st);
                    else setToStation(st);
                    setStationPickerTarget(null);
                  }}
                  className="w-full text-start px-3.5 py-2.5 rounded-xl hover:bg-purple-50 text-sm font-semibold text-gray-800"
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {activeBookingTrip && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[90vh] overflow-y-auto shadow-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-extrabold text-purple-950">
                {t.bookSeatTitle} ({activeBookingSeats.join(', ')})
              </h3>
              <button
                type="button"
                onClick={() => setActiveBookingTrip(null)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center mb-4">
              <span className="inline-block px-4 py-1.5 rounded-xl bg-purple-100 text-purple-900 text-sm font-extrabold">
                {t.totalPrice}: {activeBookingTotal} {t.currency}
              </span>
            </div>

            <div className="bg-purple-50/70 border border-purple-100 rounded-2xl p-3 mb-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-purple-950 flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-purple-800" />
                  {t.policeTitle}
                </span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={policeDiscount}
                    onChange={(e) => setPoliceDiscount(e.target.checked)}
                    className="accent-purple-800 w-4 h-4"
                  />
                  <span className="text-xs font-bold text-purple-800">{t.apply}</span>
                </label>
              </div>
              <p className="text-[11px] text-gray-500 mb-2">{t.selectStations}</p>
              <div className="space-y-2">
                <select
                  value={modalFrom}
                  onChange={(e) => setModalFrom(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-purple-200 text-xs font-bold"
                >
                  {ALL_STATION_NAMES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <select
                  value={modalTo}
                  onChange={(e) => setModalTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-purple-200 text-xs font-bold"
                >
                  {ALL_STATION_NAMES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2.5 mb-4">
              <div>
                <input
                  type="tel"
                  maxLength={11}
                  value={phone1}
                  onChange={(e) => setPhone1(e.target.value)}
                  placeholder={lang === 'ar' ? 'رقم الهاتف (010xxxxxxxx)' : 'Phone Number'}
                  className="w-full px-3.5 py-3 rounded-xl bg-gray-100 border border-gray-200 text-sm font-semibold"
                />
                {formErrors.p1 && (
                  <p className="text-[11px] text-red-600 font-semibold mt-1">
                    {lang === 'ar' ? 'يرجى إدخال رقم هاتف صحيح (11 رقم)' : 'Enter valid 11-digit phone'}
                  </p>
                )}
              </div>
              <div>
                <input
                  type="tel"
                  maxLength={11}
                  value={phone2}
                  onChange={(e) => setPhone2(e.target.value)}
                  placeholder={lang === 'ar' ? 'تأكيد رقم الهاتف' : 'Confirm Phone Number'}
                  className="w-full px-3.5 py-3 rounded-xl bg-gray-100 border border-gray-200 text-sm font-semibold"
                />
                {formErrors.p2 && (
                  <p className="text-[11px] text-red-600 font-semibold mt-1">
                    {lang === 'ar' ? 'يرجى إدخال رقم الهاتف الثاني' : 'Confirm phone number'}
                  </p>
                )}
              </div>
              <div>
                <input
                  type="text"
                  maxLength={14}
                  value={nationalId}
                  onChange={(e) => setNationalId(e.target.value)}
                  placeholder={lang === 'ar' ? 'الرقم القومي (14 رقم)' : 'National ID (14 digits)'}
                  className="w-full px-3.5 py-3 rounded-xl bg-gray-100 border border-gray-200 text-sm font-semibold"
                />
                {formErrors.nid && (
                  <p className="text-[11px] text-red-600 font-semibold mt-1">
                    {lang === 'ar' ? 'يرجى إدخال الرقم القومي (14 رقم)' : 'Enter 14-digit National ID'}
                  </p>
                )}
              </div>

              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as 'pay_on_board' | 'vodafone_cash' | 'instapay')
                }
                className="w-full px-3.5 py-3 rounded-xl bg-gray-100 border border-gray-200 text-sm font-bold"
              >
                <option value="pay_on_board">{t.payOnBoard}</option>
                <option value="vodafone_cash">{t.vodafoneCash}</option>
                <option value="instapay">{t.instapay}</option>
              </select>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmBooking}
              className="w-full py-3.5 rounded-xl bg-purple-800 hover:bg-purple-900 disabled:opacity-60 text-white font-extrabold text-sm shadow-md"
            >
              {submitting ? '...' : t.payNow}
            </button>
          </div>
        </div>
      )}

      {/* Login Modal */}
      {loginOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold text-purple-950">{t.loginTitle}</h3>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 mb-4">
              <input
                type="text"
                value={loginName}
                onChange={(e) => setLoginName(e.target.value)}
                placeholder={lang === 'ar' ? 'الاسم بالكامل' : 'Full Name'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-100 border border-gray-200 text-sm font-semibold"
              />
              <input
                type="tel"
                maxLength={11}
                value={loginPhone}
                onChange={(e) => setLoginPhone(e.target.value)}
                placeholder={lang === 'ar' ? 'رقم الموبايل' : 'Mobile Number'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-100 border border-gray-200 text-sm font-semibold"
              />
            </div>
            <button
              type="button"
              onClick={handleLoginSubmit}
              className="w-full py-3 rounded-xl bg-purple-800 hover:bg-purple-900 text-white font-bold text-sm"
            >
              {t.confirmLogin}
            </button>
          </div>
        </div>
      )}

      {/* My Tickets Modal */}
      {ticketsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-5 max-h-[85vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
              <h3 className="text-base font-extrabold text-purple-950">{t.ticketsTitle}</h3>
              <button
                type="button"
                onClick={() => setTicketsOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-3 flex-1">
              {myTickets.length === 0 ? (
                <p className="text-center text-sm text-gray-500 py-8">{t.noTickets}</p>
              ) : (
                myTickets.map((b) => (
                  <div
                    key={b.id}
                    className="p-3.5 rounded-2xl border border-purple-200 bg-purple-50/50 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-purple-900">
                        {t.seatWord} {b.seat_number}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                        {b.total_price} {t.currency}
                      </span>
                    </div>
                    <div className="text-sm font-extrabold text-gray-900">
                      {b.from_station} ← {b.to_station}
                    </div>
                    <div className="text-xs text-gray-600 font-semibold">
                      {b.travel_date} • {b.trip_time}
                    </div>
                    <a
                      href={getWhatsAppUrl({
                        phone: b.phone,
                        passengerName: b.passenger_name,
                        travelDate: b.travel_date,
                        tripTime: b.trip_time,
                        direction: b.direction,
                        seatNumber: b.seat_number,
                        fromStation: b.from_station,
                        toStation: b.to_station,
                        totalPrice: b.total_price,
                        paidAmount: b.paid_amount,
                        remainingAmount: b.remaining_amount,
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{t.whatsappTicket}</span>
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Policy Modal */}
      {policyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-sm bg-white rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold text-purple-950">{t.policy}</h3>
              <button
                type="button"
                onClick={() => setPolicyOpen(false)}
                className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed mb-4">
              {lang === 'ar'
                ? 'يمكن تعديل أو إلغاء التذكرة قبل موعد قيام الرحلة بـ 6 ساعات على الأقل. يتم تأكيد الحجز برقم الهاتف والرقم القومي لضمان سلامة الركاب مع شركة أبو كريم باص.'
                : 'Tickets may be modified or cancelled at least 6 hours before departure. Bookings are verified by mobile number and National ID.'}
            </p>
            <button
              type="button"
              onClick={() => setPolicyOpen(false)}
              className="w-full py-2.5 rounded-xl bg-purple-800 text-white text-xs font-bold"
            >
              {lang === 'ar' ? 'حسناً' : 'OK'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
