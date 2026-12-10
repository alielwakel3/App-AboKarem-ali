import type { TripDirection } from './booking';

export interface Station {
  index: number;
  name: string;
  shortName: string;
}

export const STATIONS: Station[] = [
  { index: 0, name: 'سمنود', shortName: 'سمنود' },
  { index: 1, name: 'محلة أبو علي', shortName: 'محلة أبو علي' },
  { index: 2, name: 'الزراعة', shortName: 'الزراعة' },
  { index: 3, name: 'المحلة الكبرى', shortName: 'المحلة' },
  { index: 4, name: 'طنطا', shortName: 'طنطا' },
  { index: 5, name: 'بركة السبع', shortName: 'بركة السبع' },
  { index: 6, name: 'قويسنا', shortName: 'قويسنا' },
  { index: 7, name: 'بنها', shortName: 'بنها' },
  { index: 8, name: 'المرج', shortName: 'المرج' },
  { index: 9, name: 'السلام', shortName: 'السلام' },
  { index: 10, name: 'المركز الطبي العالمي', shortName: 'المركز الطبي' },
  { index: 11, name: 'نفق الشهيد أحمد حمدي', shortName: 'النفق' },
  { index: 12, name: 'عيون موسى', shortName: 'عيون موسى' },
  { index: 13, name: 'رأس سدر', shortName: 'رأس سدر' },
  { index: 14, name: 'أبو زنيمة', shortName: 'أبو زنيمة' },
  { index: 15, name: 'أبو رديس', shortName: 'أبو رديس' },
  { index: 16, name: 'الطور', shortName: 'الطور' },
  { index: 17, name: 'شرم الشيخ', shortName: 'شرم الشيخ' },
];

export const INBOUND_STATIONS: Station[] = [
  { index: 0, name: 'شرم الشيخ', shortName: 'شرم الشيخ' },
  { index: 1, name: 'الطور', shortName: 'الطور' },
  { index: 2, name: 'أبو رديس', shortName: 'أبو رديس' },
  { index: 3, name: 'أبو زنيمة', shortName: 'أبو زنيمة' },
  { index: 4, name: 'رأس سدر', shortName: 'رأس سدر' },
  { index: 5, name: 'عيون موسى', shortName: 'عيون موسى' },
  { index: 6, name: 'نفق الشهيد أحمد حمدي', shortName: 'النفق' },
  { index: 7, name: 'المركز الطبي العالمي', shortName: 'المركز الطبي' },
  { index: 8, name: 'السلام', shortName: 'السلام' },
  { index: 9, name: 'المرج', shortName: 'المرج' },
  { index: 10, name: 'بنها', shortName: 'بنها' },
  { index: 11, name: 'قويسنا', shortName: 'قويسنا' },
  { index: 12, name: 'بركة السبع', shortName: 'بركة السبع' },
  { index: 13, name: 'طنطا', shortName: 'طنطا' },
  { index: 14, name: 'المحلة الكبرى', shortName: 'المحلة' },
  { index: 15, name: 'سمنود', shortName: 'سمنود' },
];

export function getStationsForDirection(direction: TripDirection): Station[] {
  return direction === 'inbound' ? INBOUND_STATIONS : STATIONS;
}

export interface TripSchedule {
  time: string;
  label: string;
  period: string;
}

export const DAILY_TRIPS: TripSchedule[] = [
  { time: '16:00', label: '4 عصراً', period: 'عصراً' },
  { time: '20:00', label: '8 مساءً', period: 'مسائي' },
  { time: '22:00', label: '10 مساءً', period: 'مسائي' },
  { time: '00:00', label: '12 منتصف الليل', period: 'ليلي' },
];

export const DAILY_INBOUND_TRIPS: TripSchedule[] = [
  { time: '08:00', label: '8 صباحاً', period: 'صباحي' },
  { time: '12:00', label: '12 ظهراً', period: 'ظهيرة' },
  { time: '15:00', label: '3 عصراً', period: 'عصراً' },
  { time: '19:00', label: '7 مساءً', period: 'مسائي' },
  { time: '22:00', label: '10 مساءً', period: 'مسائي' },
  { time: '02:00', label: '2 فجراً', period: 'فجراً' },
];

export function getPresetTripsForDirection(direction: TripDirection): TripSchedule[] {
  return direction === 'inbound' ? DAILY_INBOUND_TRIPS : DAILY_TRIPS;
}

export const TOTAL_SEATS = 15;
export const SPECIAL_SHARM_SEATS = [6, 9];
export const ADMIN_PIN = '2026';

export interface HiAceSeatDef {
  seatNumber: number;
  label: string;
  isSpecial?: boolean;
}

export interface HiAceRowDef {
  rowLabel: string;
  isFrontCab?: boolean;
  seats: (HiAceSeatDef | null)[];
}

export const HIACE_LAYOUT: HiAceRowDef[] = [
  {
    rowLabel: 'المقدمة (بجوار السائق)',
    isFrontCab: true,
    seats: [
      { seatNumber: 1, label: 'أمامي وسط' },
      { seatNumber: 2, label: 'أمامي يمين' },
    ],
  },
  {
    rowLabel: 'الصف الثاني',
    seats: [
      { seatNumber: 3, label: 'مقعد 3' },
      { seatNumber: 4, label: 'مقعد 4' },
      { seatNumber: 5, label: 'مقعد 5' },
    ],
  },
  {
    rowLabel: 'الصف الثالث',
    seats: [
      { seatNumber: 6, label: 'مقعد 6 (مميز)', isSpecial: true },
      { seatNumber: 7, label: 'مقعد 7' },
      { seatNumber: 8, label: 'مقعد 8' },
    ],
  },
  {
    rowLabel: 'الصف الرابع',
    seats: [
      { seatNumber: 9, label: 'مقعد 9 (مميز)', isSpecial: true },
      { seatNumber: 10, label: 'مقعد 10' },
      { seatNumber: 11, label: 'مقعد 11' },
    ],
  },
  {
    rowLabel: 'الصف الخلفي',
    seats: [
      { seatNumber: 12, label: 'مقعد 12' },
      { seatNumber: 13, label: 'مقعد 13' },
      { seatNumber: 14, label: 'مقعد 14' },
      { seatNumber: 15, label: 'مقعد 15' },
    ],
  },
];

export function getStationIndexByName(
  name: string,
  direction: TripDirection = 'outbound'
): number {
  const list = getStationsForDirection(direction);
  const normalized = name.trim();
  const exact = list.find((s) => s.name === normalized || s.shortName === normalized);
  if (exact) return exact.index;
  const fuzzy = list.find(
    (s) => normalized.includes(s.shortName) || s.name.includes(normalized)
  );
  return fuzzy ? fuzzy.index : -1;
}

export function getOutboundCanonicalIndex(name: string): number {
  return getStationIndexByName(name, 'outbound');
}

export function getShortStationName(name: string): string {
  const idx = getOutboundCanonicalIndex(name);
  return idx >= 0 ? STATIONS[idx].shortName : name;
}

export function inferDirectionFromStations(
  fromStation: string,
  toStation: string
): TripDirection {
  const fromIdx = getOutboundCanonicalIndex(fromStation);
  const toIdx = getOutboundCanonicalIndex(toStation);
  if (fromIdx >= 0 && toIdx >= 0 && fromIdx > toIdx) {
    return 'inbound';
  }
  if (fromIdx >= 13 && toIdx < 0) return 'inbound';
  return 'outbound';
}

/**
 * Exact company pricing rules (symmetric for outbound & inbound):
 * - Outbound:
 *   - From Samanoud (outboundIdx < 3): 400 EGP fixed.
 *   - From Mahalla (outboundIdx >= 3) to Sharm (17): 380 EGP (seats 6 & 9 = 400).
 *   - From Mahalla onwards to Tunnel..El-Tor (11..16): 360 EGP.
 * - Inbound:
 *   - To Samanoud (samanoud endpoint): 400 EGP fixed.
 *   - From Sharm (inboundIdx === 0) to Mahalla/Delta/Cairo: 380 EGP (seats 6 & 9 = 400).
 *   - From El-Tor..Tunnel (inboundIdx 1..5) to Mahalla/Delta/Cairo: 360 EGP.
 */
export function calculateSeatPrice(
  fromIndex: number,
  toIndex: number,
  seatNumber: number,
  direction: TripDirection = 'outbound'
): number {
  if (direction === 'inbound') {
    const stations = INBOUND_STATIONS;
    const fromSt = stations[fromIndex];
    const toSt = stations[toIndex];
    const fromOut = fromSt ? getOutboundCanonicalIndex(fromSt.name) : 17;
    const toOut = toSt ? getOutboundCanonicalIndex(toSt.name) : 0;

    if (toOut >= 0 && toOut < 3) {
      return 400;
    }
    if (fromOut === 17) {
      return SPECIAL_SHARM_SEATS.includes(seatNumber) ? 400 : 380;
    }
    return 360;
  }

  if (fromIndex < 3) {
    return 400;
  }
  if (toIndex === 17) {
    return SPECIAL_SHARM_SEATS.includes(seatNumber) ? 400 : 380;
  }
  if (toIndex >= 11 && toIndex <= 16) {
    return 360;
  }
  return 360;
}

export function getEffectiveSeatPrice(params: {
  fromIndex: number;
  toIndex: number;
  seatNumber: number;
  direction?: TripDirection;
  basePrice?: number | null;
  seatPrices?: Record<string, number>;
}): { price: number; source: 'seat_custom' | 'trip_base' | 'standard' } {
  const perSeat = params.seatPrices?.[String(params.seatNumber)];
  if (typeof perSeat === 'number' && !isNaN(perSeat) && perSeat > 0) {
    return { price: Math.round(perSeat), source: 'seat_custom' };
  }
  if (
    typeof params.basePrice === 'number' &&
    !isNaN(params.basePrice) &&
    params.basePrice > 0
  ) {
    return { price: Math.round(params.basePrice), source: 'trip_base' };
  }
  return {
    price: calculateSeatPrice(
      params.fromIndex,
      params.toIndex,
      params.seatNumber,
      params.direction ?? 'outbound'
    ),
    source: 'standard',
  };
}

export function getTodayISO(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export type TripTemporalStatus = 'passed' | 'en_route' | 'upcoming';

export const EN_ROUTE_WINDOW_MINUTES = 240; // 4 hours from departure (outbound)
export const INBOUND_EN_ROUTE_WINDOW_MINUTES = 300; // 5 hours from Sharm departure (inbound)

export function getEnRouteWindowMinutes(
  direction: TripDirection = 'outbound'
): number {
  return direction === 'inbound'
    ? INBOUND_EN_ROUTE_WINDOW_MINUTES
    : EN_ROUTE_WINDOW_MINUTES;
}

export function getTripMinutesFromMidnight(tripTime: string): number {
  const [hhRaw, mmRaw] = tripTime.split(':').map(Number);
  const hh = isNaN(hhRaw) ? 0 : hhRaw;
  const mm = isNaN(mmRaw) ? 0 : mmRaw;
  // Daily schedule runs morning (05:00+) through late-night / dawn (00:00..04:59)
  const adjustedHour = hh < 5 ? hh + 24 : hh;
  return adjustedHour * 60 + mm;
}

export function getTripStartDate(travelDate: string, tripTime: string): Date | null {
  const parts = travelDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  const [hhRaw, mmRaw] = tripTime.split(':').map(Number);
  const hh = isNaN(hhRaw) ? 0 : hhRaw;
  const mm = isNaN(mmRaw) ? 0 : mmRaw;
  const dayOffset = hh < 5 ? 1 : 0;
  return new Date(parts[0], parts[1] - 1, parts[2] + dayOffset, hh, mm, 0, 0);
}

export function getTripElapsedMinutes(
  travelDate: string,
  tripTime: string,
  now: Date = new Date()
): number {
  const start = getTripStartDate(travelDate, tripTime);
  if (!start) return 0;
  return Math.floor((now.getTime() - start.getTime()) / 60000);
}

export function formatArabicTripTimeLabel(
  time24: string,
  direction: TripDirection = 'outbound'
): string {
  const preset = getPresetTripsForDirection(direction).find((t) => t.time === time24);
  if (preset) return preset.label;

  const [hhRaw, mmRaw] = time24.split(':').map(Number);
  if (isNaN(hhRaw)) return time24;
  const mm = isNaN(mmRaw) ? 0 : mmRaw;
  const minSuffix = mm > 0 ? `:${String(mm).padStart(2, '0')}` : '';

  if (hhRaw === 0) return `12${minSuffix} منتصف الليل`;
  if (hhRaw >= 1 && hhRaw <= 4) return `${hhRaw}${minSuffix} فجراً`;
  if (hhRaw < 12) return `${hhRaw}${minSuffix} صباحاً`;
  if (hhRaw === 12) return `12${minSuffix} ظهراً`;
  const hour12 = hhRaw - 12;
  if (hhRaw >= 13 && hhRaw < 17) return `${hour12}${minSuffix} عصراً`;
  return `${hour12}${minSuffix} مساءً`;
}

export function getTripPeriod(time24: string): string {
  const [hhRaw] = time24.split(':').map(Number);
  if (isNaN(hhRaw)) return 'مخصص';
  if (hhRaw === 0) return 'ليلي';
  if (hhRaw < 5) return 'فجراً';
  if (hhRaw < 12) return 'صباحي';
  if (hhRaw === 12) return 'ظهيرة';
  if (hhRaw < 17) return 'عصراً';
  return 'مسائي';
}

export function getTripTemporalStatus(
  travelDate: string,
  tripTime: string,
  now: Date = new Date(),
  isEnded = false,
  direction: TripDirection = 'outbound'
): TripTemporalStatus {
  if (isEnded) return 'passed';

  const start = getTripStartDate(travelDate, tripTime);
  if (!start) return 'upcoming';

  const diffMinutes = (now.getTime() - start.getTime()) / 60000;
  if (diffMinutes < 0) {
    return 'upcoming';
  }
  if (diffMinutes < getEnRouteWindowMinutes(direction)) {
    return 'en_route';
  }
  return 'passed';
}

export function getFirstActiveTripTime(
  travelDate: string,
  now: Date = new Date(),
  direction: TripDirection = 'outbound'
): string {
  const list = getPresetTripsForDirection(direction);
  const activeTrip = list.find(
    (t) => getTripTemporalStatus(travelDate, t.time, now, false, direction) !== 'passed'
  );
  return activeTrip ? activeTrip.time : list[list.length - 1].time;
}

/**
 * Station-based time offset rules for Inbound trips from Sharm El-Sheikh:
 * - شرم الشيخ: +0h
 * - الطور: +1h
 * - أبو رديس: +2h
 * - أبو زنيمة: +3h
 * - رأس سدر / عيون موسى / النفق: +4h
 */
export const INBOUND_STATION_OFFSET_HOURS: Record<number, number> = {
  0: 0, // شرم الشيخ
  1: 1, // الطور
  2: 2, // أبو رديس
  3: 3, // أبو زنيمة
  4: 4, // رأس سدر
  5: 4, // عيون موسى
  6: 4, // نفق الشهيد أحمد حمدي
};

export function formatCompactArabicClock(totalMinutesFromMidnight: number): string {
  const wrapped = ((totalMinutesFromMidnight % (24 * 60)) + 24 * 60) % (24 * 60);
  const hh = Math.floor(wrapped / 60);
  const mm = wrapped % 60;
  const mmStr = String(mm).padStart(2, '0');

  if (hh === 0) return `12:${mmStr} ص`;
  if (hh < 12) return `${hh}:${mmStr} ص`;
  if (hh === 12) return `12:${mmStr} ظ`;
  return `${hh - 12}:${mmStr} م`;
}

export interface InboundStationTiming {
  offsetHours: number;
  timeLabel: string;
  actionLabel: string;
  fullLabel: string;
}

export function getInboundStationExpectedTime(
  tripTime: string,
  stationName: string
): InboundStationTiming | null {
  const idx = getStationIndexByName(stationName, 'inbound');
  if (idx < 0 || !(idx in INBOUND_STATION_OFFSET_HOURS)) return null;

  const [hhRaw, mmRaw] = tripTime.split(':').map(Number);
  if (isNaN(hhRaw)) return null;
  const baseMinutes = hhRaw * 60 + (isNaN(mmRaw) ? 0 : mmRaw);
  const offsetHours = INBOUND_STATION_OFFSET_HOURS[idx];
  const expectedMinutes = baseMinutes + offsetHours * 60;
  const timeLabel = formatCompactArabicClock(expectedMinutes);
  const shortName = INBOUND_STATIONS[idx].shortName;
  const verb = offsetHours === 0 ? 'قيام' : 'مرور';

  return {
    offsetHours,
    timeLabel,
    actionLabel: `${verb} ${timeLabel}`,
    fullLabel: `${verb} ${shortName} ${timeLabel}`,
  };
}

/**
 * Smart Origin / Terminal Rule:
 * - Outbound: Starts from Samanoud if >= 1 passenger boards at Samanoud; otherwise direct start from El-Mahalla.
 * - Inbound: Ends at Samanoud if >= 1 passenger drops off at Samanoud; otherwise ends at El-Mahalla.
 */
export function resolveTripOrigin(
  bookings: { from_station: string; to_station?: string; status: string }[],
  customRouteFrom?: string,
  direction: TripDirection = 'outbound',
  customRouteTo?: string
): { stationName: string; isDirectFromMahalla: boolean; badgeText: string } {
  const activePassengerBookings = bookings.filter(
    (b) => b.status !== 'cancelled' && b.status !== 'capacity_blocked'
  );

  if (direction === 'inbound') {
    const hasSamanoudDropoff = activePassengerBookings.some((b) => {
      const toStr = b.to_station || '';
      const outIdx = getOutboundCanonicalIndex(toStr);
      return outIdx === 0 || toStr.includes('سمنود');
    });

    if (hasSamanoudDropoff) {
      return {
        stationName: 'سمنود',
        isDirectFromMahalla: false,
        badgeText: 'نهاية العودة: محطة سمنود',
      };
    }

    if (customRouteTo) {
      const toOut = getOutboundCanonicalIndex(customRouteTo);
      if (toOut > 3) {
        return {
          stationName: customRouteTo,
          isDirectFromMahalla: false,
          badgeText: `نهاية العودة: ${customRouteTo}`,
        };
      }
    }

    return {
      stationName: 'المحلة الكبرى',
      isDirectFromMahalla: true,
      badgeText: 'انتهاء رحلة العودة في: المحلة الكبرى',
    };
  }

  const hasSamanoudBooking = activePassengerBookings.some((b) => {
    const idx = getOutboundCanonicalIndex(b.from_station);
    return idx === 0 || b.from_station.includes('سمنود');
  });

  if (hasSamanoudBooking) {
    return {
      stationName: 'سمنود',
      isDirectFromMahalla: false,
      badgeText: 'انطلاق من محطة سمنود',
    };
  }

  if (customRouteFrom) {
    const customIdx = getOutboundCanonicalIndex(customRouteFrom);
    if (customIdx > 3) {
      return {
        stationName: customRouteFrom,
        isDirectFromMahalla: false,
        badgeText: `انطلاق من: ${customRouteFrom}`,
      };
    }
  }

  return {
    stationName: 'المحلة الكبرى',
    isDirectFromMahalla: true,
    badgeText: 'الانطلاق المباشر من: المحلة الكبرى',
  };
}

/**
 * Outbound passed boarding thresholds (indices in STATIONS 0..17).
 * Tunnel (11) & Sinai stations (12..17) remain open during the 4h en-route window.
 */
const OUTBOUND_PASSED_AFTER_MINUTES: Record<number, number> = {
  0: 0, // سمنود
  1: 18, // محلة أبو علي
  2: 25, // الزراعة
  3: 45, // المحلة الكبرى
  4: 75, // طنطا
  5: 95, // بركة السبع
  6: 110, // قويسنا
  7: 135, // بنها
  8: 165, // المرج
  9: 180, // السلام
  10: 205, // المركز الطبي العالمي
};

/**
 * Inbound passed boarding thresholds (indices in INBOUND_STATIONS 0..15).
 * Aligned with the +1h/stage schedule & 5-hour en-route window so admin can board
 * El-Tor, Abu Rudeis, Abu Zenima, Ras Sidr, and Oyoun Moussa passengers en-route.
 */
const INBOUND_PASSED_AFTER_MINUTES: Record<number, number> = {
  0: 0, // شرم الشيخ (+0h) — passed upon departure
  1: 80, // الطور (+1h + 20m buffer)
  2: 140, // أبو رديس (+2h + 20m buffer)
  3: 200, // أبو زنيمة (+3h + 20m buffer)
  4: 260, // رأس سدر (+4h + 20m buffer)
  5: 285, // عيون موسى (+4h + 45m buffer)
  6: 295, // نفق الشهيد أحمد حمدي
};

export function getPassedStationIndicesEnRoute(
  elapsedMinutes: number,
  isDirectFromMahalla: boolean,
  direction: TripDirection = 'outbound'
): Set<number> {
  const passed = new Set<number>();

  if (direction === 'inbound') {
    if (elapsedMinutes < 0) return passed;
    Object.entries(INBOUND_PASSED_AFTER_MINUTES).forEach(([idxStr, threshold]) => {
      if (elapsedMinutes >= threshold) {
        passed.add(Number(idxStr));
      }
    });
    return passed;
  }

  if (isDirectFromMahalla) {
    passed.add(0);
    passed.add(1);
    passed.add(2);
  }
  if (elapsedMinutes < 0) return passed;

  const effectiveElapsed = isDirectFromMahalla ? elapsedMinutes + 20 : elapsedMinutes;

  Object.entries(OUTBOUND_PASSED_AFTER_MINUTES).forEach(([idxStr, threshold]) => {
    const idx = Number(idxStr);
    if (effectiveElapsed >= threshold) {
      passed.add(idx);
    }
  });

  return passed;
}

export function formatArabicDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('ar-EG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatEGP(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} ج.م`;
}

export function sanitizeEgyptPhoneForWhatsApp(phone: string): string {
  let digits = phone.replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.startsWith('0020')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('200') && digits.length >= 13) {
    digits = `20${digits.slice(3)}`;
  }
  if (digits.startsWith('01') && digits.length === 11) {
    return `20${digits.slice(1)}`;
  }
  if (digits.startsWith('1') && digits.length === 10) {
    return `20${digits}`;
  }
  if (digits.startsWith('20')) {
    return digits;
  }
  return `20${digits.replace(/^0+/, '')}`;
}

export interface WhatsAppTicketParams {
  phone: string;
  passengerName: string;
  travelDate: string;
  tripTime: string;
  direction?: TripDirection;
  seatNumber: number;
  fromStation: string;
  toStation: string;
  totalPrice: number;
  paidAmount: number;
  remainingAmount: number;
}

export function getWhatsAppUrl(params: WhatsAppTicketParams): string {
  const intl = sanitizeEgyptPhoneForWhatsApp(params.phone);
  const direction = params.direction ?? 'outbound';
  const tripLabel = formatArabicTripTimeLabel(params.tripTime, direction);
  const dirLabel =
    direction === 'inbound'
      ? 'رحلة عودة (شرم الشيخ ← المحلة / سمنود)'
      : 'رحلة ذهاب (سمنود / المحلة ← شرم الشيخ)';

  const inboundPickupTiming =
    direction === 'inbound'
      ? getInboundStationExpectedTime(params.tripTime, params.fromStation)
      : null;
  const pickupLine = inboundPickupTiming
    ? `${params.fromStation} (${inboundPickupTiming.actionLabel})`
    : params.fromStation;

  const paymentLine =
    params.remainingAmount > 0
      ? `💵 المدفوع: ${params.paidAmount} ج.م\n⏳ المتبقي عند الصعود: ${params.remainingAmount} ج.م`
      : `✅ حالة السداد: مدفوعة بالكامل (${params.totalPrice} ج.م)`;

  const message = encodeURIComponent(
    `🚌 *تذكرة حجز — شركة أبو كريم باص*\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `🧭 نوع الرحلة: ${dirLabel}\n` +
      `👤 الراكب: ${params.passengerName}\n` +
      `💺 رقم المقعد: ${params.seatNumber}\n` +
      `📅 التاريخ: ${params.travelDate}\n` +
      `⏰ موعد التحرك (شرم/البداية): ${tripLabel} (${params.tripTime})\n` +
      `📍 الركوب: ${pickupLine}\n` +
      `🏁 النزول: ${params.toStation}\n` +
      `💰 إجمالي التذكرة: ${params.totalPrice} ج.م\n` +
      `${paymentLine}\n` +
      `━━━━━━━━━━━━━━━━━━\n` +
      `نتمنى لكم رحلة سعيدة وآمنة 🌟`
  );

  return `https://wa.me/${intl}?text=${message}`;
}
