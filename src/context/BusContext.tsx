import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DAILY_SCHEDULE_TEMPLATES,
  getLocalISODate,
} from '../data/seedTrips';
import {
  getEffectiveSeatFare,
  getStationById,
  resolveStationIdAny,
  sortDepartureTimeValue,
  STATIONS,
  toRouteDirectionMode,
} from '../data/stationsAndPricing';
import { TRANSLATIONS } from '../i18n/translations';
import {
  supabase,
  SupabaseBookingRow,
  SupabaseDirection,
  SupabasePaymentOption,
  SupabaseTripConfigRow,
} from '../lib/supabase';
import {
  AppView,
  Booking,
  BookingStatus,
  BookingStep,
  Language,
  PaymentMethod,
  PaymentTier,
  StationId,
  Trip,
  TripDirection,
} from '../types/bus';

const LANG_KEY = 'akb_lang_v1';
const MY_BOOKING_CODES_KEY = 'akb_my_booking_codes_v1';

interface CreateBookingInput {
  tripId: string;
  trip?: Trip;
  travelDate: string;
  tripTime: string;
  direction?: TripDirection;
  vehicleNumber?: number;
  originId: StationId;
  destinationId: StationId;
  seatNumbers: number[];
  passengerName: string;
  passengerPhone: string;
  paymentMethod: PaymentMethod;
  paymentTier: PaymentTier;
}

interface BusContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (typeof TRANSLATIONS)['ar'] | (typeof TRANSLATIONS)['en'];
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  bookingStep: BookingStep;
  setBookingStep: (step: BookingStep) => void;
  goToLandingSection: (sectionId?: string) => void;
  trips: Trip[];
  getTripsForDate: (date: string, direction?: TripDirection) => Trip[];
  activeDateBookings: Booking[];
  myBookings: Booking[];
  myBookingCodes: string[];
  isSyncing: boolean;
  syncError: string | null;
  toast: string | null;
  showToast: (msg: string) => void;
  setSubscribedDateAndTime: (travelDate: string, tripTime?: string | null) => void;
  ensureTripsForDate: (date: string) => void;
  getOccupiedSeatsForSegment: (
    tripId: string,
    originId: StationId,
    destinationId: StationId,
    tripOverride?: Trip
  ) => Map<number, Booking>;
  getDynamicTripOrigin: (trip: Trip) => StationId;
  createBooking: (input: CreateBookingInput) => Promise<Booking[] | null>;
  completePendingPayment: (
    bookingCode: string,
    option: SupabasePaymentOption,
    totalPrice: number
  ) => Promise<boolean>;
  cancelBooking: (bookingCode: string) => Promise<boolean>;
  lookupRemoteBookings: (query: string) => Promise<Booking[]>;
  refreshAllBookings: () => Promise<void>;
}

const BusContext = createContext<BusContextValue | null>(null);

function loadSavedBookingCodes(): string[] {
  try {
    const raw = localStorage.getItem(MY_BOOKING_CODES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((c): c is string => typeof c === 'string' && c.trim().length > 0);
    }
  } catch {
    // Ignore storage errors
  }
  return [];
}

function saveBookingCodes(codes: string[]) {
  try {
    localStorage.setItem(MY_BOOKING_CODES_KEY, JSON.stringify(codes));
  } catch {
    // Ignore storage errors
  }
}

function resolveViewFromUrl(): AppView {
  if (typeof window === 'undefined') return 'book';
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  if (hash === '#/my-bookings' || path === '/my-bookings') {
    return 'my_bookings';
  }
  return 'book';
}

function normalizeTripTime(rawTime: string | undefined | null): string {
  if (!rawTime) return '09:00';
  return rawTime.slice(0, 5);
}

function resolveStationFromRow(indexVal: number | undefined, nameVal: string | undefined): StationId {
  if (typeof indexVal === 'number') {
    const byOrder = STATIONS.find((s) => s.order === indexVal);
    if (byOrder) return byOrder.id;
  }
  if (nameVal) {
    const clean = nameVal.trim().toLowerCase();
    const byName = STATIONS.find(
      (s) => s.nameAr === nameVal.trim() || s.nameEn.toLowerCase() === clean
    );
    if (byName) return byName.id;
  }
  return 'samanoud';
}

function inferDirectionFromBookingRow(
  rawDir: string | null | undefined,
  originIdx: number,
  destIdx: number
): SupabaseDirection {
  const clean = (rawDir || '').trim().toLowerCase();
  if (clean === 'inbound' || clean === 'northbound' || clean === 'return') {
    return 'inbound';
  }
  if (clean === 'outbound' || clean === 'southbound') {
    return 'outbound';
  }
  return destIdx >= originIdx ? 'outbound' : 'inbound';
}

function inferDirectionFromConfigRow(row: SupabaseTripConfigRow): TripDirection {
  const clean = (row.direction || '').trim().toLowerCase();
  if (clean === 'inbound' || clean === 'northbound' || clean === 'return') {
    return 'northbound';
  }
  if (clean === 'outbound' || clean === 'southbound') {
    return 'southbound';
  }
  if (row.route_from && row.route_to) {
    const fromId = resolveStationIdAny(row.route_from);
    const toId = resolveStationIdAny(row.route_to);
    if (fromId && toId) {
      return getStationById(toId).order < getStationById(fromId).order
        ? 'northbound'
        : 'southbound';
    }
  }
  const time = normalizeTripTime(row.trip_time);
  const matchingTemplates = DAILY_SCHEDULE_TEMPLATES.filter((tpl) => tpl.departureTime === time);
  if (matchingTemplates.length === 1) {
    return matchingTemplates[0].direction;
  }
  return 'southbound';
}

function parseDisabledSeats(raw: SupabaseTripConfigRow['disabled_seats']): number[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = raw.split(',');
    }
  }
  return list
    .map((item) => Number(String(item).trim()))
    .filter((n) => Number.isInteger(n) && n >= 1 && n <= 15);
}

function parseCustomStations(
  raw: SupabaseTripConfigRow['custom_stations'],
  direction: TripDirection
): StationId[] | undefined {
  if (!raw) return undefined;
  let items: Array<string | number> = [];
  if (Array.isArray(raw)) {
    items = raw;
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) items = parsed;
      else items = raw.split(',');
    } catch {
      items = raw.split(',');
    }
  }
  const resolved = new Set<StationId>();
  items.forEach((token) => {
    const stId = resolveStationIdAny(token);
    if (stId) resolved.add(stId);
  });
  if (resolved.size === 0) return undefined;
  return Array.from(resolved).sort((a, b) => {
    const oa = getStationById(a).order;
    const ob = getStationById(b).order;
    return direction === 'southbound' ? oa - ob : ob - oa;
  });
}

function parseSeatPrices(
  raw: SupabaseTripConfigRow['seat_prices']
): Record<number, number> | undefined {
  if (!raw) return undefined;
  let obj: unknown = raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      obj = JSON.parse(raw);
    } catch {
      return undefined;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return undefined;
  const out: Record<number, number> = {};
  Object.entries(obj as Record<string, unknown>).forEach(([k, v]) => {
    const seatNum = Number(k);
    const priceNum = Number(v);
    if (
      Number.isInteger(seatNum) &&
      seatNum >= 1 &&
      seatNum <= 15 &&
      Number.isFinite(priceNum) &&
      priceNum > 0
    ) {
      out[seatNum] = priceNum;
    }
  });
  return Object.keys(out).length > 0 ? out : undefined;
}

function buildMergedTripsForDate(
  date: string,
  configs: SupabaseTripConfigRow[]
): Trip[] {
  const today = getLocalISODate(0);
  const isToday = date === today;
  const result: Trip[] = [];

  // Normalize config entries
  const normalizedConfigs = configs.map((cfg) => {
    const time = normalizeTripTime(cfg.trip_time);
    const direction = inferDirectionFromConfigRow(cfg);
    const vehicleNumber = Number(cfg.vehicle_number ?? 1) || 1;
    const capacity = Math.max(1, Math.min(15, Number(cfg.capacity ?? 15) || 15));
    const disabledSeats = parseDisabledSeats(cfg.disabled_seats);
    const customStations = parseCustomStations(cfg.custom_stations, direction);
    const basePriceNum = Number(cfg.base_price ?? 0);
    const basePrice =
      Number.isFinite(basePriceNum) && basePriceNum > 0 ? basePriceNum : undefined;
    const seatPrices = parseSeatPrices(cfg.seat_prices);

    return {
      raw: cfg,
      time,
      direction,
      vehicleNumber,
      capacity,
      disabledSeats,
      customStations,
      basePrice,
      seatPrices,
    };
  });

  const consumedConfigIds = new Set<string>();

  // 1. Standard scheduled departures (Vehicle 1), overridden or locked by trip_configs
  DAILY_SCHEDULE_TEMPLATES.forEach((tpl) => {
    const matchingCfg = normalizedConfigs.find(
      (c) =>
        c.time === tpl.departureTime &&
        c.direction === tpl.direction &&
        c.vehicleNumber === 1
    );

    if (matchingCfg) {
      consumedConfigIds.add(matchingCfg.raw.id);
      if (matchingCfg.raw.is_locked) {
        return; // Locked by Admin -> Hide from customers
      }
      result.push({
        ...tpl,
        id: `${tpl.code}_${date}_v1`,
        date,
        vehicleNumber: 1,
        vehicleLabel: matchingCfg.raw.vehicle_label ?? undefined,
        capacity: matchingCfg.capacity,
        disabledSeats: matchingCfg.disabledSeats,
        isLocked: false,
        isCustom: Boolean(matchingCfg.raw.is_custom),
        tripLabel: matchingCfg.raw.trip_label ?? undefined,
        routeFrom: matchingCfg.raw.route_from ?? undefined,
        routeTo: matchingCfg.raw.route_to ?? undefined,
        customStations: matchingCfg.customStations,
        basePrice: matchingCfg.basePrice,
        seatPrices: matchingCfg.seatPrices,
        driverNameAr: matchingCfg.raw.driver_name || tpl.driverNameAr,
        driverNameEn: matchingCfg.raw.driver_name || tpl.driverNameEn,
        vehiclePlate: matchingCfg.raw.vehicle_plate || tpl.vehiclePlate,
        status: isToday ? tpl.status : 'scheduled',
      });
    } else {
      result.push({
        ...tpl,
        id: `${tpl.code}_${date}_v1`,
        date,
        vehicleNumber: 1,
        capacity: 15,
        disabledSeats: [],
        status: isToday ? tpl.status : 'scheduled',
      });
    }
  });

  // 2. Additional vehicles (vehicle_number > 1) and custom/extra trips added in Admin trip_configs
  normalizedConfigs.forEach((cfg) => {
    if (consumedConfigIds.has(cfg.raw.id)) return;
    if (cfg.raw.is_locked) return; // Locked -> Hide

    const matchingTpl = DAILY_SCHEDULE_TEMPLATES.find(
      (tpl) => tpl.departureTime === cfg.time && tpl.direction === cfg.direction
    );
    const baseCode = matchingTpl
      ? matchingTpl.code
      : cfg.direction === 'northbound'
      ? `RET-${cfg.time.replace(':', '')}`
      : `EXT-${cfg.time.replace(':', '')}`;
    const code = cfg.vehicleNumber > 1 ? `${baseCode}-V${cfg.vehicleNumber}` : baseCode;

    result.push({
      id: `${code}_${date}_${cfg.raw.id.slice(0, 8)}`,
      code,
      date,
      departureTime: cfg.time,
      direction: cfg.direction,
      vehicleNumber: cfg.vehicleNumber,
      vehicleLabel: cfg.raw.vehicle_label ?? undefined,
      capacity: cfg.capacity,
      disabledSeats: cfg.disabledSeats,
      isLocked: false,
      isCustom: Boolean(cfg.raw.is_custom),
      tripLabel: cfg.raw.trip_label ?? undefined,
      routeFrom: cfg.raw.route_from ?? undefined,
      routeTo: cfg.raw.route_to ?? undefined,
      customStations: cfg.customStations,
      basePrice: cfg.basePrice,
      seatPrices: cfg.seatPrices,
      driverNameAr:
        cfg.raw.driver_name ||
        matchingTpl?.driverNameAr ||
        'سائق أبو كريم باص',
      driverNameEn:
        cfg.raw.driver_name ||
        matchingTpl?.driverNameEn ||
        'Abo Kareem Driver',
      driverPhone: matchingTpl?.driverPhone || '01000000000',
      vehiclePlate: cfg.raw.vehicle_plate || matchingTpl?.vehiclePlate || 'تويوتا هايس',
      vehicleModel: 'Toyota HiAce',
      status: 'scheduled',
    });
  });

  return result.sort((a, b) => {
    const timeDiff =
      sortDepartureTimeValue(a.departureTime) - sortDepartureTimeValue(b.departureTime);
    if (timeDiff !== 0) return timeDiff;
    return a.vehicleNumber - b.vehicleNumber;
  });
}

function mapSupabaseStatus(status: SupabaseBookingRow['payment_status']): BookingStatus {
  if (status === 'paid') return 'confirmed';
  if (status === 'cancelled') return 'cancelled';
  return 'pending';
}

function mapRowToBooking(row: SupabaseBookingRow): Booking {
  const originId = resolveStationFromRow(row.origin_index, row.origin_name);
  const destinationId = resolveStationFromRow(row.destination_index, row.destination_name);
  const originIdx =
    typeof row.origin_index === 'number' ? row.origin_index : getStationById(originId).order;
  const destIdx =
    typeof row.destination_index === 'number'
      ? row.destination_index
      : getStationById(destinationId).order;

  const tripTime = normalizeTripTime(row.trip_time);
  const bookingDir = inferDirectionFromBookingRow(row.direction, originIdx, destIdx);
  const tripDir: TripDirection = bookingDir === 'inbound' ? 'northbound' : 'southbound';
  const vehicleNumber = Number(row.vehicle_number ?? 1) || 1;
  const matchedTpl = DAILY_SCHEDULE_TEMPLATES.find(
    (tpl) => tpl.departureTime === tripTime && tpl.direction === tripDir
  );
  const scheduleCode = matchedTpl?.code ?? tripTime;
  const travelDate = row.travel_date ?? getLocalISODate(0);
  const total = Number(row.total_price ?? 0);
  const paid = Number(row.paid_amount ?? 0);
  const remaining =
    row.remaining_amount !== undefined && row.remaining_amount !== null
      ? Number(row.remaining_amount)
      : Math.max(0, total - paid);
  const status = mapSupabaseStatus(row.payment_status);

  const paymentTier: PaymentTier =
    row.payment_option === 'deposit' ? 'deposit_50' : 'full_100';

  return {
    id: String(row.id ?? row.booking_code),
    referenceCode: row.booking_code,
    tripId: `${scheduleCode}_${travelDate}_v${vehicleNumber}`,
    tripScheduleCode: scheduleCode,
    tripTime,
    direction: bookingDir,
    vehicleNumber,
    travelDate,
    originId,
    originIndex: originIdx,
    destinationId,
    destinationIndex: destIdx,
    seatNumbers: [Number(row.seat_number)],
    passengerName: row.passenger_name ?? '',
    passengerPhone: row.passenger_phone ?? '',
    paymentMethod: row.payment_option === 'deposit' || status === 'confirmed' ? 'card' : 'cash',
    paymentOption: row.payment_option === 'deposit' ? 'deposit' : 'full',
    paymentTier,
    paidAmount: paid,
    remainingAmount: remaining,
    holdExpiresAt: row.expires_at ?? undefined,
    pricePerSeat: total,
    totalPrice: total,
    status,
    bookingSource: row.booking_source ?? 'customer_app',
    createdAt: row.created_at ?? new Date().toISOString(),
  };
}

function doIndicesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  const minA = Math.min(aStart, aEnd);
  const maxA = Math.max(aStart, aEnd);
  const minB = Math.min(bStart, bEnd);
  const maxB = Math.max(bStart, bEnd);
  return Math.max(minA, minB) < Math.min(maxA, maxB);
}

export const BusProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'en' || saved === 'ar') return saved;
    } catch {
      // Ignore storage error
    }
    return 'ar';
  });

  const [tripConfigsByDate, setTripConfigsByDate] = useState<
    Record<string, SupabaseTripConfigRow[]>
  >({});
  const [trackedDates, setTrackedDates] = useState<string[]>(() => [
    getLocalISODate(0),
    getLocalISODate(1),
  ]);
  const [activeDateBookings, setActiveDateBookings] = useState<Booking[]>([]);
  const [myBookingCodes, setMyBookingCodes] = useState<string[]>(() => loadSavedBookingCodes());
  const [myBookings, setMyBookings] = useState<Booking[]>([]);
  const [activeView, setActiveViewState] = useState<AppView>(() => resolveViewFromUrl());
  const [bookingStep, setBookingStep] = useState<BookingStep>('home');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const subscribedDateRef = useRef<string>(getLocalISODate(0));
  const subscribedTripTimeRef = useRef<string | null>(null);
  const myCodesRef = useRef<string[]>(myBookingCodes);

  useEffect(() => {
    myCodesRef.current = myBookingCodes;
    saveBookingCodes(myBookingCodes);
  }, [myBookingCodes]);

  const setActiveView = useCallback((view: AppView) => {
    setActiveViewState(view);
    if (typeof window !== 'undefined') {
      const targetHash = view === 'my_bookings' ? '#/my-bookings' : '#/';
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
  }, []);

  const goToLandingSection = useCallback(
    (sectionId?: string) => {
      setActiveView('book');
      setBookingStep('home');
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          if (sectionId) {
            const el = document.getElementById(sectionId);
            if (el) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              return;
            }
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 40);
      }
    },
    [setActiveView]
  );

  useEffect(() => {
    const syncFromUrl = () => setActiveViewState(resolveViewFromUrl());
    window.addEventListener('hashchange', syncFromUrl);
    window.addEventListener('popstate', syncFromUrl);
    return () => {
      window.removeEventListener('hashchange', syncFromUrl);
      window.removeEventListener('popstate', syncFromUrl);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem(LANG_KEY, language);
    } catch {
      // Ignore storage error
    }
  }, [language]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const fetchTripConfigsForDate = useCallback(async (travelDate: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) return;
    try {
      const { data, error } = await supabase
        .from('trip_configs')
        .select('*')
        .eq('travel_date', travelDate)
        .order('trip_time', { ascending: true })
        .order('vehicle_number', { ascending: true });

      if (error || !data) return;

      setTripConfigsByDate((prev) => ({
        ...prev,
        [travelDate]: data as SupabaseTripConfigRow[],
      }));
    } catch {
      // Fall back gracefully to standard schedules if offline
    }
  }, []);

  const ensureTripsForDate = useCallback(
    (date: string) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
      setTrackedDates((prev) => (prev.includes(date) ? prev : [...prev, date]));
      void fetchTripConfigsForDate(date);
    },
    [fetchTripConfigsForDate]
  );

  const getTripsForDate = useCallback(
    (date: string, direction?: TripDirection): Trip[] => {
      const configs = tripConfigsByDate[date] ?? [];
      const merged = buildMergedTripsForDate(date, configs);
      return direction ? merged.filter((tr) => tr.direction === direction) : merged;
    },
    [tripConfigsByDate]
  );

  const trips = useMemo(
    () => trackedDates.flatMap((date) => getTripsForDate(date)),
    [trackedDates, getTripsForDate]
  );

  const runCancelExpiredRpc = useCallback(async () => {
    try {
      await supabase.rpc('cancel_expired_bookings');
    } catch {
      // Ignore network/RPC failure so UI continues safely
    }
  }, []);

  const fetchActiveDateBookings = useCallback(async (travelDate: string, tripTime?: string | null) => {
    setIsSyncing(true);
    try {
      const dateQuery = supabase
        .from('bookings')
        .select('*')
        .in('payment_status', ['pending', 'paid'])
        .eq('travel_date', travelDate);

      const { data: dateRows, error: dateError } = await dateQuery;

      if (dateError) {
        setSyncError(dateError.message);
        return;
      }

      let mergedRows: SupabaseBookingRow[] = (dateRows as SupabaseBookingRow[]) ?? [];

      if (tripTime) {
        const { data: tripRows, error: tripError } = await supabase
          .from('bookings')
          .select('*')
          .in('payment_status', ['pending', 'paid'])
          .eq('travel_date', travelDate)
          .eq('trip_time', tripTime);

        if (!tripError && tripRows) {
          const otherTimeRows = mergedRows.filter(
            (r) => normalizeTripTime(r.trip_time) !== tripTime
          );
          mergedRows = [...otherTimeRows, ...(tripRows as SupabaseBookingRow[])];
        }
      }

      const now = Date.now();
      const validBookings = mergedRows
        .map(mapRowToBooking)
        .filter((b) => {
          if (b.status === 'pending' && b.holdExpiresAt) {
            const exp = Date.parse(b.holdExpiresAt);
            if (!Number.isNaN(exp) && exp <= now) return false;
          }
          return true;
        });

      setSyncError(null);
      setActiveDateBookings(validBookings);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Supabase sync error');
    } finally {
      setIsSyncing(false);
    }
  }, []);

  const fetchMyBookings = useCallback(async (codes?: string[]) => {
    const targetCodes = codes ?? myCodesRef.current;
    if (targetCodes.length === 0) {
      setMyBookings([]);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .in('booking_code', targetCodes)
        .order('created_at', { ascending: false });

      if (error) {
        return;
      }
      const mapped = ((data as SupabaseBookingRow[]) ?? []).map(mapRowToBooking);
      setMyBookings(mapped);
    } catch {
      // Non-fatal
    }
  }, []);

  const refreshAllBookings = useCallback(async () => {
    await runCancelExpiredRpc();
    await Promise.all([
      fetchActiveDateBookings(subscribedDateRef.current, subscribedTripTimeRef.current),
      fetchTripConfigsForDate(subscribedDateRef.current),
      fetchMyBookings(),
    ]);
  }, [runCancelExpiredRpc, fetchActiveDateBookings, fetchTripConfigsForDate, fetchMyBookings]);

  const setSubscribedDateAndTime = useCallback(
    (travelDate: string, tripTime?: string | null) => {
      const dateChanged = subscribedDateRef.current !== travelDate;
      const timeChanged = subscribedTripTimeRef.current !== (tripTime ?? null);
      subscribedDateRef.current = travelDate;
      subscribedTripTimeRef.current = tripTime ?? null;
      if (dateChanged || timeChanged) {
        void fetchActiveDateBookings(travelDate, tripTime ?? null);
      }
      if (dateChanged) {
        void fetchTripConfigsForDate(travelDate);
      }
    },
    [fetchActiveDateBookings, fetchTripConfigsForDate]
  );

  // Initial load & Realtime subscriptions for BOTH public.bookings AND public.trip_configs
  useEffect(() => {
    void refreshAllBookings();

    const expiryInterval = window.setInterval(() => {
      void refreshAllBookings();
    }, 30000);

    const bookingsChannel = supabase
      .channel('public-bookings-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bookings' },
        () => {
          void fetchActiveDateBookings(subscribedDateRef.current, subscribedTripTimeRef.current);
          void fetchMyBookings();
        }
      )
      .subscribe();

    const configsChannel = supabase
      .channel('public-trip-configs-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'trip_configs' },
        () => {
          void fetchTripConfigsForDate(subscribedDateRef.current);
        }
      )
      .subscribe();

    return () => {
      window.clearInterval(expiryInterval);
      void supabase.removeChannel(bookingsChannel);
      void supabase.removeChannel(configsChannel);
    };
  }, [refreshAllBookings, fetchActiveDateBookings, fetchTripConfigsForDate, fetchMyBookings]);

  useEffect(() => {
    void fetchMyBookings(myBookingCodes);
  }, [myBookingCodes, fetchMyBookings]);

  const getOccupiedSeatsForSegment = useCallback(
    (
      tripId: string,
      originId: StationId,
      destinationId: StationId,
      tripOverride?: Trip
    ) => {
      const map = new Map<number, Booking>();
      const targetTrip = tripOverride ?? trips.find((t) => t.id === tripId);
      const originIdx = getStationById(originId).order;
      const destIdx = getStationById(destinationId).order;
      const now = Date.now();

      const targetDirMode: SupabaseDirection | undefined = targetTrip
        ? toRouteDirectionMode(targetTrip.direction)
        : undefined;
      const targetVehicleNum = targetTrip?.vehicleNumber ?? 1;

      activeDateBookings
        .filter((b) => {
          if (b.status === 'cancelled') return false;
          if (b.status === 'pending' && b.holdExpiresAt) {
            const exp = Date.parse(b.holdExpiresAt);
            if (!Number.isNaN(exp) && exp <= now) return false;
          }
          if (targetTrip) {
            const sameDate = b.travelDate === targetTrip.date;
            const sameTime = b.tripTime === targetTrip.departureTime;
            const sameVehicle = (b.vehicleNumber ?? 1) === targetVehicleNum;
            const bookingDir =
              b.direction ?? (b.destinationIndex >= b.originIndex ? 'outbound' : 'inbound');
            const sameDirection = !targetDirMode || bookingDir === targetDirMode;
            return sameDate && sameTime && sameVehicle && sameDirection;
          }
          return b.tripId === tripId;
        })
        .forEach((b) => {
          if (doIndicesOverlap(originIdx, destIdx, b.originIndex, b.destinationIndex)) {
            b.seatNumbers.forEach((seat) => {
              map.set(seat, b);
            });
          }
        });

      return map;
    },
    [activeDateBookings, trips]
  );

  const getDynamicTripOrigin = useCallback(
    (trip: Trip): StationId => {
      const defaultOrigin: StationId =
        trip.customStations && trip.customStations.length >= 2
          ? trip.customStations[0]
          : trip.direction === 'northbound'
          ? 'sharm_el_sheikh'
          : 'samanoud';

      if (trip.direction !== 'southbound') {
        return defaultOrigin;
      }

      const targetDirMode = toRouteDirectionMode(trip.direction);
      const targetVehicleNum = trip.vehicleNumber ?? 1;
      const now = Date.now();

      const tripBookings = activeDateBookings.filter((b) => {
        if (b.status === 'cancelled') return false;
        if (b.status === 'pending' && b.holdExpiresAt) {
          const exp = Date.parse(b.holdExpiresAt);
          if (!Number.isNaN(exp) && exp <= now) return false;
        }
        const sameDate = b.travelDate === trip.date;
        const sameTime = b.tripTime === trip.departureTime;
        const sameVehicle = (b.vehicleNumber ?? 1) === targetVehicleNum;
        const bookingDir =
          b.direction ?? (b.destinationIndex >= b.originIndex ? 'outbound' : 'inbound');
        return sameDate && sameTime && sameVehicle && bookingDir === targetDirMode;
      });

      const hasSamanoud = tripBookings.some(
        (b) => b.originId === 'samanoud' || b.originIndex === 0
      );
      if (hasSamanoud) {
        return 'samanoud';
      }

      const hasBeforeMahalla = tripBookings.some((b) => b.originIndex < 3);
      const hasMahalla = tripBookings.some(
        (b) => b.originId === 'mahalla' || b.originIndex === 3
      );
      if (!hasBeforeMahalla && hasMahalla) {
        return 'mahalla';
      }

      return defaultOrigin;
    },
    [activeDateBookings]
  );

  const createBooking = useCallback(
    async (input: CreateBookingInput): Promise<Booking[] | null> => {
      if (input.paymentTier !== 'deposit_50' && input.paymentTier !== 'full_100') {
        showToast(
          language === 'ar'
            ? 'يرجى اختيار الدفع الفوري (50% عربون أو 100% كامل المبلغ) لإتمام الحجز.'
            : 'Please select 50% deposit or 100% full instant payment to book.'
        );
        return null;
      }

      const originStation = getStationById(input.originId);
      const destStation = getStationById(input.destinationId);
      const sortedSeats = [...input.seatNumbers].sort((a, b) => a - b);
      const paymentOption: SupabasePaymentOption =
        input.paymentTier === 'deposit_50' ? 'deposit' : 'full';
      const paymentStatus = 'paid' as const;
      const expiresAt = null;
      const targetVehicleNum = input.vehicleNumber ?? input.trip?.vehicleNumber ?? 1;
      const targetDirection: SupabaseDirection = input.direction
        ? toRouteDirectionMode(input.direction)
        : input.trip?.direction
        ? toRouteDirectionMode(input.trip.direction)
        : destStation.order >= originStation.order
        ? 'outbound'
        : 'inbound';

      // 1. Clean expired holds and verify seats are still open on Supabase (scoped to travel_date + trip_time + direction + vehicle_number)
      await runCancelExpiredRpc();
      const { data: liveRows, error: checkErr } = await supabase
        .from('bookings')
        .select('*')
        .in('payment_status', ['pending', 'paid'])
        .eq('travel_date', input.travelDate)
        .eq('trip_time', input.tripTime);

      if (checkErr) {
        setSyncError(checkErr.message);
        showToast(
          language === 'ar'
            ? `تعذر الاتصال بقاعدة البيانات: ${checkErr.message}`
            : `Database error: ${checkErr.message}`
        );
        return null;
      }

      const now = Date.now();
      const activeLive = ((liveRows as SupabaseBookingRow[]) ?? []).filter((r) => {
        if (r.payment_status === 'pending' && r.expires_at) {
          const exp = Date.parse(r.expires_at);
          if (!Number.isNaN(exp) && exp <= now) return false;
        }
        const rowVehicle = Number(r.vehicle_number ?? 1) || 1;
        if (rowVehicle !== targetVehicleNum) return false;
        const rowDir = inferDirectionFromBookingRow(
          r.direction,
          Number(r.origin_index),
          Number(r.destination_index)
        );
        if (rowDir !== targetDirection) return false;
        return true;
      });

      const hasConflict = sortedSeats.some((seat) =>
        activeLive.some(
          (r) =>
            Number(r.seat_number) === seat &&
            doIndicesOverlap(
              originStation.order,
              destStation.order,
              Number(r.origin_index),
              Number(r.destination_index)
            )
        )
      );

      if (hasConflict) {
        await fetchActiveDateBookings(input.travelDate, input.tripTime);
        showToast(
          language === 'ar'
            ? 'تم حجز أحد المقاعد للتو. يرجى اختيار مقاعد متاحة.'
            : 'One of the selected seats was just booked. Please pick open seats.'
        );
        return null;
      }

      // 2. Build one Supabase public.bookings row per selected seat (strictly paid)
      const baseCode = `AKB-${Math.floor(1000 + Math.random() * 9000)}`;
      const rowsToInsert: SupabaseBookingRow[] = sortedSeats.map((seat) => {
        const seatPrice = getEffectiveSeatFare(input.originId, input.destinationId, seat, input.trip);
        const paidAmount = paymentOption === 'deposit' ? seatPrice / 2 : seatPrice;
        const remainingAmount = Math.max(0, seatPrice - paidAmount);
        const bookingCode =
          sortedSeats.length === 1 ? baseCode : `${baseCode}-S${seat}`;

        return {
          booking_code: bookingCode,
          travel_date: input.travelDate,
          trip_time: input.tripTime,
          direction: targetDirection,
          vehicle_number: targetVehicleNum,
          origin_index: originStation.order,
          origin_name: originStation.nameAr,
          destination_index: destStation.order,
          destination_name: destStation.nameAr,
          seat_number: seat,
          passenger_name: input.passengerName.trim(),
          passenger_phone: input.passengerPhone.trim(),
          total_price: seatPrice,
          paid_amount: paidAmount,
          remaining_amount: remainingAmount,
          payment_option: paymentOption,
          payment_status: paymentStatus,
          booking_source: 'customer_app',
          expires_at: expiresAt,
        };
      });

      let { data: insertedRows, error: insertErr } = await supabase
        .from('bookings')
        .insert(rowsToInsert)
        .select('*');

      // Fallback cleanly if bookings.direction column hasn't been added to Postgres yet
      if (
        insertErr &&
        (insertErr.code === '42703' ||
          insertErr.code === 'PGRST204' ||
          insertErr.message?.includes('direction'))
      ) {
        const rowsWithoutDirection = rowsToInsert.map(({ direction: _dir, ...rest }) => rest);
        const retryRes = await supabase
          .from('bookings')
          .insert(rowsWithoutDirection)
          .select('*');
        insertedRows = retryRes.data;
        insertErr = retryRes.error;
      }

      if (insertErr) {
        setSyncError(insertErr.message);
        showToast(
          language === 'ar'
            ? `تعذر إتمام الحجز في قاعدة البيانات: ${insertErr.message}`
            : `Failed to save booking: ${insertErr.message}`
        );
        return null;
      }

      const finalRows =
        insertedRows && insertedRows.length > 0
          ? (insertedRows as SupabaseBookingRow[])
          : rowsToInsert;
      const createdBookings = finalRows.map(mapRowToBooking);
      const newCodes = createdBookings.map((b) => b.referenceCode);

      setMyBookingCodes((prev) => {
        const merged = [...newCodes, ...prev.filter((c) => !newCodes.includes(c))];
        return merged;
      });
      setSyncError(null);

      await Promise.all([
        fetchActiveDateBookings(input.travelDate, input.tripTime),
        fetchMyBookings([...newCodes, ...myCodesRef.current]),
      ]);

      return createdBookings;
    },
    [
      runCancelExpiredRpc,
      fetchActiveDateBookings,
      fetchMyBookings,
      language,
      showToast,
    ]
  );

  const completePendingPayment = useCallback(
    async (
      bookingCode: string,
      option: SupabasePaymentOption,
      totalPrice: number
    ): Promise<boolean> => {
      const paidAmount = option === 'deposit' ? Math.ceil(totalPrice * 0.5) : totalPrice;
      const remainingAmount = Math.max(0, totalPrice - paidAmount);

      const { error } = await supabase
        .from('bookings')
        .update({
          payment_status: 'paid',
          payment_option: option,
          paid_amount: paidAmount,
          remaining_amount: remainingAmount,
          expires_at: null,
        })
        .eq('booking_code', bookingCode);

      if (error) {
        showToast(
          language === 'ar'
            ? `تعذر تأكيد الدفع: ${error.message}`
            : `Failed to confirm payment: ${error.message}`
        );
        return false;
      }

      await refreshAllBookings();
      return true;
    },
    [language, refreshAllBookings, showToast]
  );

  const cancelBooking = useCallback(
    async (bookingCode: string): Promise<boolean> => {
      const { error } = await supabase
        .from('bookings')
        .update({
          payment_status: 'cancelled',
          expires_at: null,
        })
        .eq('booking_code', bookingCode);

      if (error) {
        showToast(
          language === 'ar'
            ? `تعذر إلغاء الحجز: ${error.message}`
            : `Failed to cancel booking: ${error.message}`
        );
        return false;
      }

      await refreshAllBookings();
      return true;
    },
    [language, refreshAllBookings, showToast]
  );

  const lookupRemoteBookings = useCallback(async (query: string): Promise<Booking[]> => {
    const clean = query.trim();
    if (!clean) return [];
    const { data, error } = await supabase
      .from('bookings')
      .select('*')
      .or(`booking_code.ilike.%${clean}%,passenger_phone.ilike.%${clean}%`)
      .order('created_at', { ascending: false })
      .limit(25);

    if (error || !data) return [];
    return (data as SupabaseBookingRow[]).map(mapRowToBooking);
  }, []);

  const t = TRANSLATIONS[language];

  return (
    <BusContext.Provider
      value={{
        language,
        setLanguage,
        toggleLanguage,
        t,
        activeView,
        setActiveView,
        bookingStep,
        setBookingStep,
        goToLandingSection,
        trips,
        getTripsForDate,
        activeDateBookings,
        myBookings,
        myBookingCodes,
        isSyncing,
        syncError,
        toast,
        showToast,
        setSubscribedDateAndTime,
        ensureTripsForDate,
        getOccupiedSeatsForSegment,
        getDynamicTripOrigin,
        createBooking,
        completePendingPayment,
        cancelBooking,
        lookupRemoteBookings,
        refreshAllBookings,
      }}
    >
      {children}
    </BusContext.Provider>
  );
};

export function useBus() {
  const ctx = useContext(BusContext);
  if (!ctx) {
    throw new Error('useBus must be used inside BusProvider');
  }
  return ctx;
}
