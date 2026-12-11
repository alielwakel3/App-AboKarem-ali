import { STATIONS } from '../data/stationsAndPricing';
import { ParsedVoiceBooking, StationId } from '../types/bus';

const ARABIC_COUNT_WORDS: Array<{ pattern: RegExp; count: number }> = [
  { pattern: /(?:^|\s)(?:تذكرة واحدة|كرسي واحد|مقعد واحد|نفر واحد|شخص واحد|واحد)(?:\s|$)/i, count: 1 },
  { pattern: /(?:^|\s)(?:تذكرتين|كرسيين|مقعدين|اتنين|اثنين|نفرين|شخصين)(?:\s|$)/i, count: 2 },
  { pattern: /(?:^|\s)(?:تلات|ثلاث|ثلاثة|3\s*(?:كراسي|مقاعد|تذاكر|أفراد|اشخاص|seats?))(?:\s|$)/i, count: 3 },
  { pattern: /(?:^|\s)(?:اربع|أربع|أربعة|4\s*(?:كراسي|مقاعد|تذاكر|أفراد|اشخاص|seats?))(?:\s|$)/i, count: 4 },
  { pattern: /(?:^|\s)(?:خمس|خمسة|5\s*(?:كراسي|مقاعد|تذاكر|أفراد|اشخاص|seats?))(?:\s|$)/i, count: 5 },
  { pattern: /\b(\d+)\s*(?:seats?|tickets?|passengers?|كراسي|مقاعد|تذاكر|كرسي|مقعد|أفراد)\b/i, count: -1 },
];

function normalizeArabic(text: string): string {
  return text
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

export function parseBookingUtterance(input: string): ParsedVoiceBooking {
  const normalized = normalizeArabic(input).trim();
  const lower = normalized.toLowerCase();
  const matchedTokens: string[] = [];

  // 1. Extract Egyptian phone number (010/011/012/015 + 8 digits)
  let passengerPhone: string | undefined;
  const phoneMatch = normalized.replace(/[\s\-()]/g, '').match(/01[0125]\d{8}/);
  if (phoneMatch) {
    passengerPhone = phoneMatch[0];
    matchedTokens.push(passengerPhone);
  }

  // 2. Find station occurrences ordered by character position in the text
  const stationHits: Array<{ stationId: StationId; index: number; alias: string }> = [];
  for (const station of STATIONS) {
    for (const rawAlias of station.aliases) {
      const alias = normalizeArabic(rawAlias).toLowerCase();
      // Check common Arabic prepositions glued to station names: من / ل / الي / إلى
      const regex = new RegExp(`(?:^|\\s|من|ل|الي)(${alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?:$|\\s|[،,.])`, 'gi');
      let m: RegExpExecArray | null;
      while ((m = regex.exec(lower)) !== null) {
        stationHits.push({
          stationId: station.id,
          index: m.index,
          alias: rawAlias,
        });
        break;
      }
    }
  }

  // Deduplicate by stationId keeping earliest position
  const uniqueHits = new Map<StationId, { index: number; alias: string }>();
  stationHits
    .sort((a, b) => a.index - b.index)
    .forEach((hit) => {
      if (!uniqueHits.has(hit.stationId)) {
        uniqueHits.set(hit.stationId, { index: hit.index, alias: hit.alias });
      }
    });

  const orderedStations = Array.from(uniqueHits.entries()).sort((a, b) => a[1].index - b[1].index);
  const originId = orderedStations[0]?.[0];
  const destinationId = orderedStations[1]?.[0];
  if (orderedStations[0]) matchedTokens.push(orderedStations[0][1].alias);
  if (orderedStations[1]) matchedTokens.push(orderedStations[1][1].alias);

  // 3. Extract seat count
  let seatCount: number | undefined;
  for (const rule of ARABIC_COUNT_WORDS) {
    const m = lower.match(rule.pattern);
    if (m) {
      if (rule.count === -1 && m[1]) {
        const n = parseInt(m[1], 10);
        if (n >= 1 && n <= 15) seatCount = n;
      } else if (rule.count > 0) {
        seatCount = rule.count;
      }
      if (seatCount) {
        matchedTokens.push(m[0].trim());
        break;
      }
    }
  }

  // 4. Extract date offset (today / tomorrow / day after)
  let dateOffsetDays: number | undefined;
  if (/(?:بكره|بكرا|غدا|tomorrow)/i.test(lower)) {
    dateOffsetDays = 1;
    matchedTokens.push('tomorrow');
  } else if (/(?:بعد بكره|بعد غد|day after)/i.test(lower)) {
    dateOffsetDays = 2;
    matchedTokens.push('day_after');
  } else if (/(?:النهارده|اليوم|today)/i.test(lower)) {
    dateOffsetDays = 0;
    matchedTokens.push('today');
  }

  // 5. Extract passenger name after Arabic/English cues
  let passengerName: string | undefined;
  const namePatterns = [
    /(?:باسم|الاسم|اسم المسافر|للراكب)\s+([\u0600-\u06FFa-zA-Z\s]{2,40}?)(?=\s+(?:رقم|موبايل|تليفون|01\d|من|الي|إلى|بكره|اليوم|$))/i,
    /(?:name|passenger|for)\s*:?\s*([a-zA-Z\u0600-\u06FF\s]{2,40}?)(?=\s+(?:phone|01\d|from|to|tomorrow|today|$))/i,
  ];
  for (const np of namePatterns) {
    const m = input.match(np);
    if (m?.[1]) {
      const candidate = m[1].trim().replace(/[،,.]+$/, '');
      if (candidate.length >= 2) {
        passengerName = candidate;
        matchedTokens.push(candidate);
        break;
      }
    }
  }

  return {
    rawText: input,
    originId,
    destinationId,
    seatCount,
    passengerName,
    passengerPhone,
    dateOffsetDays,
    matchedTokens,
  };
}
