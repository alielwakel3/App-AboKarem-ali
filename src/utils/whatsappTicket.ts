import {
  formatStationPickupNotice,
  formatTime12h,
  getDirectionForRoute,
  getStationById,
  getStationTimeForTrip,
} from '../data/stationsAndPricing';
import { Booking, Trip } from '../types/bus';

/**
 * Cleans an Egyptian phone number and ensures it starts with Egypt's international code (20)
 * without '+' or leading zeros, suitable for https://wa.me/<number>.
 */
export function formatEgyptWhatsAppNumber(rawPhone: string): string {
  let digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('0020')) {
    digits = digits.slice(2);
  }

  if (digits.startsWith('20') && digits.length >= 12) {
    return digits;
  }

  if (digits.startsWith('0')) {
    return `20${digits.slice(1)}`;
  }

  if (digits.startsWith('1') && digits.length === 10) {
    return `20${digits}`;
  }

  return digits.startsWith('20') ? digits : `20${digits}`;
}

export function buildWhatsAppTicketMessage(params: {
  bookings: Booking[];
  trip?: Trip;
}): string {
  const { bookings, trip } = params;
  const primary = bookings[0];
  const origin = getStationById(primary.originId);
  const dest = getStationById(primary.destinationId);

  const direction =
    trip?.direction ?? getDirectionForRoute(primary.originId, primary.destinationId);
  const baseTripTime = trip?.departureTime ?? primary.tripTime;
  const isBaseOrigin =
    primary.originId === (direction === 'northbound' ? 'sharm_el_sheikh' : 'samanoud');
  const departLine = baseTripTime
    ? isBaseOrigin
      ? formatTime12h(getStationTimeForTrip(baseTripTime, direction, primary.originId), 'ar')
      : formatStationPickupNotice(baseTripTime, direction, primary.originId, 'ar')
    : '--:--';
  const travelDate = trip?.date ?? primary.travelDate;

  const allCodes = bookings.map((b) => b.referenceCode).join(' / ');
  const allSeats = bookings
    .flatMap((b) => b.seatNumbers)
    .sort((a, b) => a - b)
    .map((n) => `#${n}`)
    .join(' ، ');

  const totalPrice = bookings.reduce((sum, b) => sum + b.totalPrice, 0);
  const paidAmount = bookings.reduce((sum, b) => sum + (b.paidAmount ?? 0), 0);
  const remainingAmount = bookings.reduce(
    (sum, b) => sum + (b.remainingAmount ?? Math.max(0, b.totalPrice - (b.paidAmount ?? 0))),
    0
  );

  let paymentDetailsLine: string;
  if (paidAmount > 0 && remainingAmount <= 0) {
    paymentDetailsLine = `تم دفع 100% بالكامل (${paidAmount} ج.م) — لا يوجد مبلغ متبقي عند الصعود`;
  } else if (paidAmount > 0 && remainingAmount > 0) {
    paymentDetailsLine = `تم دفع 50% عربون (${paidAmount} ج.م) — المتبقي عند الصعود: ${remainingAmount} ج.م (من إجمالي ${totalPrice} ج.م)`;
  } else {
    paymentDetailsLine = `إجمالي التذكرة: ${totalPrice} ج.م`;
  }

  const lines = [
    '🚌 *أبو كريم للنقل والسياحة*',
    'تأكيد حجز تذكرة رحلة',
    '──────────────────',
    `👤 *اسم الراكب:* ${primary.passengerName}`,
    `🎫 *رقم التذكرة:* ${allCodes}`,
    `📍 *خط السير:* من ${origin.nameAr} إلى ${dest.nameAr}`,
    `📅 *تاريخ الرحلة:* ${travelDate}`,
    `⏰ *موعد القيام:* ${departLine}`,
    `💺 *المقاعد المحجوزة:* ${allSeats}`,
    `💳 *حالة الدفع:* ${paymentDetailsLine}`,
    '──────────────────',
    '⚠️ *تنبيه هام:* يرجى التواجد في نقطة التجمع قبل موعد التحرك بـ 15 دقيقة على الأقل، وإبراز هذه الرسالة للسائق عند الصعود.',
  ];

  return lines.join('\n');
}

export function buildWhatsAppTicketUrl(params: {
  bookings: Booking[];
  trip?: Trip;
}): string {
  const primary = params.bookings[0];
  const intlPhone = formatEgyptWhatsAppNumber(primary.passengerPhone);
  const text = buildWhatsAppTicketMessage(params);
  return `https://wa.me/${intlPhone}?text=${encodeURIComponent(text)}`;
}
