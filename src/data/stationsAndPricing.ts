import {
  Language,
  RouteDirectionMode,
  Station,
  StationId,
  Trip,
  TripDirection,
} from '../types/bus';

export const STATIONS: Station[] = [
  {
    id: 'samanoud',
    order: 0,
    nameAr: 'سمنود',
    nameEn: 'Samanoud',
    terminalAr: 'موقف سمنود الرئيسي - طريق المحلة',
    terminalEn: 'Samanoud Main Terminal - Mahalla Rd',
    region: 'delta',
    aliases: ['سمنود', 'السمنود', 'samanoud', 'samannoud'],
  },
  {
    id: 'mahalla_abu_ali',
    order: 1,
    nameAr: 'محلة أبو علي',
    nameEn: 'Mahalla Abu Ali',
    terminalAr: 'مدخل محلة أبو علي - الطريق السريع',
    terminalEn: 'Mahalla Abu Ali Highway Stop',
    region: 'delta',
    aliases: ['محلة أبو علي', 'محلة ابو علي', 'ابو علي', 'أبو علي', 'mahalla abu ali', 'abu ali'],
  },
  {
    id: 'al_ziraa',
    order: 2,
    nameAr: 'الزراعة',
    nameEn: 'Al-Ziraa',
    terminalAr: 'موقف الزراعة - المحلة الكبرى',
    terminalEn: 'Al-Ziraa Junction - El-Mahalla',
    region: 'delta',
    aliases: ['الزراعة', 'الزراعه', 'زراعة', 'al-ziraa', 'al ziraa', 'ziraa'],
  },
  {
    id: 'mahalla',
    order: 3,
    nameAr: 'المحلة الكبرى',
    nameEn: 'El-Mahalla El-Kubra',
    terminalAr: 'مجمع مواقف المحلة - الشون',
    terminalEn: 'El-Mahalla El-Kubra Terminal',
    region: 'delta',
    aliases: ['المحلة الكبرى', 'المحلة', 'المحله', 'المحله الكبري', 'mahalla', 'el-mahalla', 'el-mahalla el-kubra'],
  },
  {
    id: 'tanta',
    order: 4,
    nameAr: 'طنطا',
    nameEn: 'Tanta',
    terminalAr: 'موقف سبرباي / الاستاد - طنطا',
    terminalEn: 'Tanta Terminal - Seberbay / Stadium',
    region: 'delta',
    aliases: ['طنطا', 'طنتا', 'tanta'],
  },
  {
    id: 'berket_el_sabaa',
    order: 5,
    nameAr: 'بركة السبع',
    nameEn: 'Berket El-Sabaa',
    terminalAr: 'طريق مصر إسكندرية الزراعي - بركة السبع',
    terminalEn: 'Berket El-Sabaa Agricultural Rd',
    region: 'delta',
    aliases: ['بركة السبع', 'بركه السبع', 'بركة', 'berket el-sabaa', 'berket el sabaa', 'birket'],
  },
  {
    id: 'quesna',
    order: 6,
    nameAr: 'قويسنا',
    nameEn: 'Quesna',
    terminalAr: 'مدخل قويسنا - الطريق الزراعي',
    terminalEn: 'Quesna Highway Gate',
    region: 'delta',
    aliases: ['قويسنا', 'quesna', 'quweisna'],
  },
  {
    id: 'banha',
    order: 7,
    nameAr: 'بنها',
    nameEn: 'Banha',
    terminalAr: 'كمين بنها / الطريق الزراعي',
    terminalEn: 'Banha Agricultural Rd Gate',
    region: 'delta',
    aliases: ['بنها', 'banha', 'benha'],
  },
  {
    id: 'el_marg',
    order: 8,
    nameAr: 'المرج',
    nameEn: 'El-Marg',
    terminalAr: 'موقف المرج الجديد - أسفل الدائري',
    terminalEn: 'New El-Marg Hub - Ring Road',
    region: 'cairo',
    aliases: ['المرج', 'مرج', 'القاهرة', 'القاهره', 'الدائري', 'el-marg', 'el marg', 'marg'],
  },
  {
    id: 'el_salam',
    order: 9,
    nameAr: 'السلام',
    nameEn: 'El-Salam',
    terminalAr: 'موقف السلام النموذجي - طريق الإسماعيلية',
    terminalEn: 'El-Salam Central Hub - Ismailia Rd',
    region: 'cairo',
    aliases: ['السلام', 'موقف السلام', 'el-salam', 'el salam', 'salam'],
  },
  {
    id: 'imc',
    order: 10,
    nameAr: 'المركز الطبي العالمي',
    nameEn: 'International Medical Center',
    terminalAr: 'أمام المركز الطبي العالمي - طريق القاهرة الإسماعيلية',
    terminalEn: 'International Medical Center Gate',
    region: 'cairo',
    aliases: ['المركز الطبي العالمي', 'المركز الطبي', 'الطبي العالمي', 'international medical center', 'imc'],
  },
  {
    id: 'ahmed_hamdi_tunnel',
    order: 11,
    nameAr: 'نفق الشهيد أحمد حمدي',
    nameEn: 'Ahmed Hamdi Tunnel',
    terminalAr: 'نقطة عبور نفق الشهيد أحمد حمدي - السويس',
    terminalEn: 'Ahmed Hamdi Tunnel Crossing - Suez',
    region: 'sinai',
    aliases: ['نفق الشهيد أحمد حمدي', 'نفق احمد حمدي', 'نفق الشهيد', 'النفق', 'ahmed hamdi tunnel', 'ahmed hamdi', 'tunnel'],
  },
  {
    id: 'ayoun_moussa',
    order: 12,
    nameAr: 'عيون موسى',
    nameEn: 'Ayoun Moussa',
    terminalAr: 'محطة عيون موسى - الطريق الساحلي سيناء',
    terminalEn: 'Ayoun Moussa Sinai Coastal Stop',
    region: 'sinai',
    aliases: ['عيون موسى', 'عيون موسي', 'موسى', 'ayoun moussa', 'oyoun moussa', 'moussa'],
  },
  {
    id: 'ras_sedr',
    order: 13,
    nameAr: 'رأس سدر',
    nameEn: 'Ras Sedr',
    terminalAr: 'محطة رأس سدر - الطريق الساحلي',
    terminalEn: 'Ras Sedr Coastal Station',
    region: 'sinai',
    aliases: ['رأس سدر', 'راس سدر', 'سدر', 'ras sedr', 'ras sidr', 'sedr'],
  },
  {
    id: 'abu_zenima',
    order: 14,
    nameAr: 'أبو زنيمة',
    nameEn: 'Abu Zenima',
    terminalAr: 'محطة أبو زنيمة - جنوب سيناء',
    terminalEn: 'Abu Zenima Coastal Stop',
    region: 'sinai',
    aliases: ['أبو زنيمة', 'ابو زنيمة', 'ابو زنيمه', 'زنيمة', 'abu zenima', 'zenima'],
  },
  {
    id: 'abu_rudeis',
    order: 15,
    nameAr: 'أبو رديس',
    nameEn: 'Abu Rudeis',
    terminalAr: 'محطة أبو رديس - الطريق الساحلي',
    terminalEn: 'Abu Rudeis Station',
    region: 'sinai',
    aliases: ['أبو رديس', 'ابو رديس', 'رديس', 'abu rudeis', 'rudeis'],
  },
  {
    id: 'el_tor',
    order: 16,
    nameAr: 'الطور',
    nameEn: 'El-Tor',
    terminalAr: 'موقف طور سيناء الرئيسي',
    terminalEn: 'El-Tor Sinai Main Terminal',
    region: 'sinai',
    aliases: ['الطور', 'طور سيناء', 'طور سينا', 'el-tor', 'el tor', 'tor'],
  },
  {
    id: 'sharm_el_sheikh',
    order: 17,
    nameAr: 'شرم الشيخ',
    nameEn: 'Sharm El-Sheikh',
    terminalAr: 'موقف الرويسات / المطار - شرم الشيخ',
    terminalEn: 'Sharm El-Sheikh Terminal - El-Ruwaisat',
    region: 'sinai',
    aliases: ['شرم الشيخ', 'شرم', 'sharm el-sheikh', 'sharm el sheikh', 'sharm'],
  },
];

// Cumulative minutes from Samanoud (index 0) along all 18 stops
export const CUMULATIVE_MINS_FROM_SAMANOUD: Record<StationId, number> = {
  samanoud: 0,
  mahalla_abu_ali: 8,
  al_ziraa: 13,
  mahalla: 18,
  tanta: 42,
  berket_el_sabaa: 58,
  quesna: 70,
  banha: 85,
  el_marg: 120,
  el_salam: 132,
  imc: 152,
  ahmed_hamdi_tunnel: 220,
  ayoun_moussa: 240,
  ras_sedr: 275,
  abu_zenima: 325,
  abu_rudeis: 355,
  el_tor: 410,
  sharm_el_sheikh: 480,
};

// Official Northbound Return offsets from Sharm El-Sheikh (in minutes)
// Sharm (+0h), El-Tor (+1h), Abu Rudeis (+2h), Abu Zenima (+2:30h), Ras Sedr & Ayoun Moussa (+4h)
export const RETURN_OFFSET_MINS_FROM_SHARM: Record<StationId, number> = {
  sharm_el_sheikh: 0,
  el_tor: 60,
  abu_rudeis: 120,
  abu_zenima: 150,
  ras_sedr: 240,
  ayoun_moussa: 240,
  ahmed_hamdi_tunnel: 260,
  imc: 328,
  el_salam: 348,
  el_marg: 360,
  banha: 395,
  quesna: 410,
  berket_el_sabaa: 422,
  tanta: 438,
  mahalla: 462,
  al_ziraa: 467,
  mahalla_abu_ali: 472,
  samanoud: 480,
};

// Fallback short-hop scale for intermediate Delta/Cairo legs not involving Samanoud or Sinai
const SHORT_HOP_SCALE: Record<StationId, number> = {
  samanoud: 0,
  mahalla_abu_ali: 5,
  al_ziraa: 10,
  mahalla: 15,
  tanta: 35,
  berket_el_sabaa: 50,
  quesna: 60,
  banha: 70,
  el_marg: 105,
  el_salam: 115,
  imc: 135,
  ahmed_hamdi_tunnel: 220,
  ayoun_moussa: 240,
  ras_sedr: 280,
  abu_zenima: 320,
  abu_rudeis: 340,
  el_tor: 360,
  sharm_el_sheikh: 380,
};

export const PREMIUM_SHARM_SEATS = [6, 9] as const;

const SINAI_360_DESTINATIONS = new Set<StationId>([
  'ahmed_hamdi_tunnel',
  'ayoun_moussa',
  'ras_sedr',
  'abu_zenima',
  'abu_rudeis',
  'el_tor',
]);

export function getStationById(id: StationId): Station {
  return STATIONS.find((s) => s.id === id) ?? STATIONS[0];
}

export function resolveStationIdAny(token: string | number | undefined | null): StationId | null {
  if (token === undefined || token === null) return null;
  if (typeof token === 'number' || /^\d+$/.test(String(token).trim())) {
    const idx = Number(token);
    const byOrder = STATIONS.find((s) => s.order === idx);
    if (byOrder) return byOrder.id;
  }
  const clean = String(token).trim().toLowerCase();
  if (!clean) return null;
  const matched = STATIONS.find(
    (s) =>
      s.id.toLowerCase() === clean ||
      s.nameAr.toLowerCase() === clean ||
      s.nameEn.toLowerCase() === clean ||
      s.aliases.some((a) => a.toLowerCase() === clean)
  );
  return matched ? matched.id : null;
}

export function getDisabledSeatSet(
  capacity: number = 15,
  disabledSeats: number[] = []
): Set<number> {
  const safeCapacity = Math.max(1, Math.min(15, Number(capacity) || 15));
  const set = new Set<number>(
    disabledSeats.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 1 && n <= 15)
  );
  for (let s = 15; s >= 1 && 15 - set.size > safeCapacity; s--) {
    set.add(s);
  }
  return set;
}

/**
 * Exact Pricing Rules:
 * 1. From Samanoud to ALL destinations: Fixed 400 EGP for all seats.
 * 2. Starting from El-Mahalla El-Kubra (order >= 3) and subsequent stations onwards:
 *    - To Ahmed Hamdi Tunnel, Ayoun Moussa, Ras Sedr, Abu Zenima, Abu Rudeis, El-Tor: 360 EGP for all seats.
 *    - To Sharm El-Sheikh: 380 EGP for standard seats, 400 EGP for seats #6 and #9.
 * 3. Symmetric handling for northbound returns and short Delta/Cairo hops.
 */
export function getSeatFare(
  originId: StationId,
  destinationId: StationId,
  seatNumber?: number
): number {
  if (originId === destinationId) return 0;

  const originOrder = getStationById(originId).order;
  const destOrder = getStationById(destinationId).order;

  // Rule 1: From Samanoud to ALL destinations (and northbound back to Samanoud) -> 400 EGP
  if (originId === 'samanoud' || destinationId === 'samanoud') {
    return 400;
  }

  // Rule 2: Southbound from Mahalla Abu Ali / Al-Ziraa (before El-Mahalla) to Sinai
  if (originOrder < 3 && destOrder >= 11) {
    return 400;
  }

  // Rule 3: Starting from El-Mahalla El-Kubra (order >= 3) and subsequent stations onwards
  if (originOrder >= 3 && SINAI_360_DESTINATIONS.has(destinationId)) {
    return 360;
  }
  if (originOrder >= 3 && destinationId === 'sharm_el_sheikh') {
    if (seatNumber === 6 || seatNumber === 9) {
      return 400;
    }
    return 380;
  }

  // Northbound mirror from Sinai back to El-Mahalla El-Kubra onwards
  if (destOrder >= 3 && SINAI_360_DESTINATIONS.has(originId)) {
    return 360;
  }
  if (destOrder >= 3 && originId === 'sharm_el_sheikh') {
    if (seatNumber === 6 || seatNumber === 9) {
      return 400;
    }
    return 380;
  }

  // Fallback for intermediate Delta / Cairo segments (e.g. Tanta -> El-Marg)
  const diff = Math.abs(SHORT_HOP_SCALE[destinationId] - SHORT_HOP_SCALE[originId]);
  return 20 + Math.round(diff / 5) * 5;
}

export function getEffectiveSeatFare(
  originId: StationId,
  destinationId: StationId,
  seatNumber?: number,
  trip?: Pick<Trip, 'basePrice' | 'seatPrices'>
): number {
  if (originId === destinationId) return 0;
  if (seatNumber && trip?.seatPrices) {
    const customSeatPrice = trip.seatPrices[seatNumber];
    if (typeof customSeatPrice === 'number' && Number.isFinite(customSeatPrice) && customSeatPrice > 0) {
      return customSeatPrice;
    }
  }
  if (typeof trip?.basePrice === 'number' && Number.isFinite(trip.basePrice) && trip.basePrice > 0) {
    return trip.basePrice;
  }
  return getSeatFare(originId, destinationId, seatNumber);
}

export function getSegmentFare(
  originId: StationId,
  destinationId: StationId,
  trip?: Pick<Trip, 'basePrice' | 'seatPrices'>
): number {
  return getEffectiveSeatFare(originId, destinationId, undefined, trip);
}

export function hasSeatPriceDifference(
  originId: StationId,
  destinationId: StationId,
  trip?: Pick<Trip, 'basePrice' | 'seatPrices'>
): boolean {
  if (trip?.seatPrices && Object.keys(trip.seatPrices).length > 0) {
    const prices = new Set<number>();
    for (let s = 1; s <= 15; s++) {
      prices.add(getEffectiveSeatFare(originId, destinationId, s, trip));
    }
    return prices.size > 1;
  }
  if (typeof trip?.basePrice === 'number' && trip.basePrice > 0) {
    return false;
  }
  return getSeatFare(originId, destinationId, 6) !== getSeatFare(originId, destinationId, 1);
}

export function getTotalBookingFare(
  originId: StationId,
  destinationId: StationId,
  seatNumbers: number[],
  trip?: Pick<Trip, 'basePrice' | 'seatPrices'>
): {
  perSeatFares: Array<{ seat: number; fare: number }>;
  total: number;
  hasPremiumSeats: boolean;
} {
  const perSeatFares = seatNumbers.map((seat) => ({
    seat,
    fare: getEffectiveSeatFare(originId, destinationId, seat, trip),
  }));
  const total = perSeatFares.reduce((sum, item) => sum + item.fare, 0);
  const baseDefault = getEffectiveSeatFare(originId, destinationId, 1, trip);
  const hasPremiumSeats = perSeatFares.some((item) => item.fare > baseDefault);
  return { perSeatFares, total, hasPremiumSeats };
}

export function getStationOffsetMinutes(
  direction: TripDirection,
  stationId: StationId
): number {
  return direction === 'southbound'
    ? CUMULATIVE_MINS_FROM_SAMANOUD[stationId]
    : RETURN_OFFSET_MINS_FROM_SHARM[stationId];
}

export function getTravelDurationMinutes(originId: StationId, destinationId: StationId): number {
  const dir = getDirectionForRoute(originId, destinationId);
  if (dir === 'northbound') {
    const diff =
      RETURN_OFFSET_MINS_FROM_SHARM[destinationId] - RETURN_OFFSET_MINS_FROM_SHARM[originId];
    return diff > 0 ? diff : 20;
  }
  return Math.abs(
    CUMULATIVE_MINS_FROM_SAMANOUD[destinationId] - CUMULATIVE_MINS_FROM_SAMANOUD[originId]
  );
}

export function getDirectionForRoute(originId: StationId, destinationId: StationId): TripDirection {
  const originOrder = getStationById(originId).order;
  const destOrder = getStationById(destinationId).order;
  return destOrder >= originOrder ? 'southbound' : 'northbound';
}

export function toRouteDirectionMode(dir: TripDirection): RouteDirectionMode {
  return dir === 'northbound' ? 'inbound' : 'outbound';
}

export function toTripDirection(mode: RouteDirectionMode): TripDirection {
  return mode === 'inbound' ? 'northbound' : 'southbound';
}

export function addMinutesToTime(hhmm: string, minsToAdd: number): string {
  const [hStr, mStr] = hhmm.split(':');
  const total = Number(hStr) * 60 + Number(mStr) + minsToAdd;
  const wrapped = ((total % 1440) + 1440) % 1440;
  const hh = Math.floor(wrapped / 60)
    .toString()
    .padStart(2, '0');
  const mm = (wrapped % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export function getStationTimeForTrip(
  tripDepartureTime: string,
  direction: TripDirection,
  stationId: StationId
): string {
  const offset = getStationOffsetMinutes(direction, stationId);
  return addMinutesToTime(tripDepartureTime, offset);
}

export function formatTime12h(hhmm: string, lang: Language): string {
  const [hStr, mStr] = hhmm.split(':');
  const h24 = Number(hStr);
  if (h24 === 0 && mStr === '00') {
    return lang === 'ar' ? '12:00 منتصف الليل' : '12:00 AM';
  }
  const isPM = h24 >= 12;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  if (lang === 'ar') {
    if (h24 === 12) return `12:${mStr} ظهراً`;
    if (h24 >= 1 && h24 < 5) return `${h12}:${mStr} فجراً`;
    return `${h12}:${mStr} ${isPM ? 'م' : 'ص'}`;
  }
  return `${h12}:${mStr} ${isPM ? 'PM' : 'AM'}`;
}

export function formatStationPickupNotice(
  tripDepartureTime: string,
  direction: TripDirection,
  originId: StationId,
  lang: Language
): string {
  const station = getStationById(originId);
  const pickupTime = formatTime12h(
    getStationTimeForTrip(tripDepartureTime, direction, originId),
    lang
  );
  const baseTime = formatTime12h(tripDepartureTime, lang);
  const hubAr = direction === 'northbound' ? 'شرم الشيخ' : 'سمنود';
  const hubEn = direction === 'northbound' ? 'Sharm El-Sheikh' : 'Samanoud';

  if (lang === 'ar') {
    return `موعد التحرك من محطة ${station.nameAr}: ${pickupTime} (رحلة ${baseTime} ${hubAr})`;
  }
  return `Pickup from ${station.nameEn}: ${pickupTime} (${baseTime} ${hubEn} trip)`;
}

export function sortDepartureTimeValue(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  // Treat late-night departures (00:00..04:59, e.g. 00:00 and 02:00) as end-of-shift so schedules stay in official operational order
  if (h < 5) return (h + 24) * 60 + m;
  return h * 60 + m;
}

export function getTripStationDepartureTimestamp(
  tripDate: string,
  tripDepartureTime: string,
  direction: TripDirection,
  stationId: StationId
): Date {
  const [y, m, d] = tripDate.split('-').map(Number);
  const [baseH, baseM] = tripDepartureTime.split(':').map(Number);
  const offsetMins = getStationOffsetMinutes(direction, stationId);

  // Late-night departures (00:00 and 02:00) belong to the night tail of tripDate (24:00 and 26:00)
  const baseMinutesFromMidnight = baseH < 5 ? (baseH + 24) * 60 + baseM : baseH * 60 + baseM;
  const dateObj = new Date(y, m - 1, d, 0, 0, 0, 0);
  dateObj.setMinutes(baseMinutesFromMidnight + offsetMins);
  return dateObj;
}

export function getMsUntilDeparture(
  tripDate: string,
  tripDepartureTime: string,
  direction: TripDirection,
  stationId: StationId,
  nowMs: number = Date.now()
): number {
  const departDate = getTripStationDepartureTimestamp(
    tripDate,
    tripDepartureTime,
    direction,
    stationId
  );
  return departDate.getTime() - nowMs;
}

export function getMinutesUntilDeparture(
  tripDate: string,
  tripDepartureTime: string,
  direction: TripDirection,
  stationId: StationId,
  nowMs: number = Date.now()
): number {
  return Math.floor(
    getMsUntilDeparture(tripDate, tripDepartureTime, direction, stationId, nowMs) / 60000
  );
}

export function formatHoldCountdown(holdExpiresAt: string | undefined, nowMs: number): string | null {
  if (!holdExpiresAt) return null;
  const expMs = Date.parse(holdExpiresAt);
  if (Number.isNaN(expMs)) return null;
  const remainingMs = Math.max(0, expMs - nowMs);
  const totalSecs = Math.floor(remainingMs / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function doSegmentsOverlap(
  aStart: StationId,
  aEnd: StationId,
  bStart: StationId,
  bEnd: StationId
): boolean {
  const a1 = getStationById(aStart).order;
  const a2 = getStationById(aEnd).order;
  const b1 = getStationById(bStart).order;
  const b2 = getStationById(bEnd).order;
  const minA = Math.min(a1, a2);
  const maxA = Math.max(a1, a2);
  const minB = Math.min(b1, b2);
  const maxB = Math.max(b1, b2);
  return Math.max(minA, minB) < Math.min(maxA, maxB);
}

export const POPULAR_CORRIDORS: Array<{ origin: StationId; destination: StationId }> = [
  { origin: 'samanoud', destination: 'sharm_el_sheikh' },
  { origin: 'mahalla', destination: 'sharm_el_sheikh' },
  { origin: 'tanta', destination: 'ras_sedr' },
  { origin: 'el_marg', destination: 'sharm_el_sheikh' },
  { origin: 'banha', destination: 'ayoun_moussa' },
  { origin: 'sharm_el_sheikh', destination: 'tanta' },
];
