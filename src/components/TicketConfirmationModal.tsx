import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Clock, Copy, Printer, Ticket, Timer, X } from 'lucide-react';
import { useBus } from '../context/BusContext';
import {
  formatHoldCountdown,
  formatStationPickupNotice,
  formatTime12h,
  getDirectionForRoute,
  getStationById,
  getStationTimeForTrip,
} from '../data/stationsAndPricing';
import { getPaymentLabel, getStatusLabel } from '../i18n/translations';
import { Booking, Trip } from '../types/bus';
import { buildWhatsAppTicketUrl } from '../utils/whatsappTicket';
import { WhatsAppIcon } from './WhatsAppIcon';

interface TicketConfirmationModalProps {
  booking: Booking;
  bookings?: Booking[];
  trip?: Trip;
  onClose: () => void;
  onViewMyBookings?: () => void;
  onBookReturnLeg?: () => void;
}

export const TicketConfirmationModal: React.FC<TicketConfirmationModalProps> = ({
  booking,
  bookings,
  trip,
  onClose,
  onViewMyBookings,
  onBookReturnLeg,
}) => {
  const { t, language } = useBus();
  const [copied, setCopied] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const items = bookings && bookings.length > 0 ? bookings : [booking];
  const primary = items[0];

  const isPendingHold = primary.status === 'pending' && Boolean(primary.holdExpiresAt);

  useEffect(() => {
    if (!isPendingHold) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isPendingHold]);

  const countdown = isPendingHold ? formatHoldCountdown(primary.holdExpiresAt, nowMs) : null;

  const origin = getStationById(primary.originId);
  const dest = getStationById(primary.destinationId);

  const direction = trip?.direction ?? getDirectionForRoute(primary.originId, primary.destinationId);
  const baseTripTime = trip?.departureTime ?? primary.tripTime;

  const departTime = baseTripTime
    ? formatTime12h(getStationTimeForTrip(baseTripTime, direction, primary.originId), language)
    : '--:--';
  const arriveTime = baseTripTime
    ? formatTime12h(getStationTimeForTrip(baseTripTime, direction, primary.destinationId), language)
    : '--:--';

  const allSeats = items.flatMap((b) => b.seatNumbers).sort((a, b) => a - b);
  const allCodes = items.map((b) => b.referenceCode);
  const displayCode = allCodes.join(' · ');
  const combinedTotal = items.reduce((sum, b) => sum + b.totalPrice, 0);
  const combinedPaid = items.reduce((sum, b) => sum + (b.paidAmount ?? 0), 0);
  const combinedRemaining = items.reduce(
    (sum, b) => sum + (b.remainingAmount ?? Math.max(0, b.totalPrice - (b.paidAmount ?? 0))),
    0
  );
  const whatsappUrl = buildWhatsAppTicketUrl({ bookings: items, trip });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(allCodes.join(', '));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-modal-title"
    >
      <div className="w-full max-w-lg bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-xl max-h-[92vh] overflow-y-auto">
        {/* Top Banner */}
        <div className="bg-zinc-950 text-white px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {isPendingHold ? (
              <Clock className="w-5 h-5 text-yellow-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-yellow-400 shrink-0" />
            )}
            <h2 id="ticket-modal-title" className="text-base font-bold">
              {isPendingHold ? getStatusLabel('pending', language) : t.ticketConfirmedTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeModal}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Boarding Pass Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {isPendingHold && countdown && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <Timer className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{t.holdRemainingLabel}</span>
              </div>
              <span className="font-mono-num text-base font-extrabold text-amber-950">
                {countdown}
              </span>
            </div>
          )}

          {/* Reference & Status */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-dashed border-zinc-300">
            <div className="min-w-0">
              <span className="block text-xs text-zinc-500">{t.ticketRefLabel}</span>
              <span className="font-mono-num text-xl sm:text-2xl font-extrabold text-zinc-950 tracking-wide break-all">
                {displayCode}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-zinc-300 hover:bg-zinc-100 text-xs font-bold text-zinc-800 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t.copied : t.copyCode}</span>
              </button>
              <span
                className={`px-2.5 py-1 rounded-md border text-xs font-bold ${
                  isPendingHold
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              >
                {getStatusLabel(primary.status, language)}
              </span>
            </div>
          </div>

          {/* Route Summary */}
          <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-3">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="block text-xs text-zinc-500">{t.originLabel}</span>
                <span className="block text-base font-bold text-zinc-950">
                  {language === 'ar' ? origin.nameAr : origin.nameEn}
                </span>
                <span className="font-mono-num text-xs font-semibold text-yellow-700">
                  {departTime}
                </span>
              </div>
              <div>
                <span className="block text-xs text-zinc-500">{t.destinationLabel}</span>
                <span className="block text-base font-bold text-zinc-950">
                  {language === 'ar' ? dest.nameAr : dest.nameEn}
                </span>
                <span className="font-mono-num text-xs font-semibold text-zinc-600">
                  {arriveTime}
                </span>
              </div>
            </div>
            {baseTripTime &&
              primary.originId !==
                (direction === 'northbound' ? 'sharm_el_sheikh' : 'samanoud') && (
                <p className="text-[11px] font-bold text-zinc-900 bg-yellow-50 border border-yellow-200 rounded-lg px-2.5 py-1.5">
                  {formatStationPickupNotice(baseTripTime, direction, primary.originId, language)}
                </p>
              )}
          </div>

          {/* Passenger & Vehicle Grid */}
          <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
            <div>
              <span className="block text-xs text-zinc-500">{t.passengerNameLabel}</span>
              <span className="font-bold text-zinc-900">{primary.passengerName}</span>
            </div>
            <div>
              <span className="block text-xs text-zinc-500">{t.passengerPhoneLabel}</span>
              <span className="font-mono-num font-bold text-zinc-900">{primary.passengerPhone}</span>
            </div>
            <div>
              <span className="block text-xs text-zinc-500">{t.selectedSeatsLabel}</span>
              <span className="font-mono-num font-extrabold text-zinc-950">
                {allSeats.map((n) => `#${n}`).join(' · ')}
              </span>
            </div>
            <div>
              <span className="block text-xs text-zinc-500">{t.dateLabel}</span>
              <span className="font-mono-num font-bold text-zinc-900">
                {trip?.date ?? primary.travelDate} {trip ? `(${trip.code})` : ''}
              </span>
            </div>
            <div>
              <span className="block text-xs text-zinc-500">{t.paymentMethodLabel}</span>
              <span className="font-semibold text-zinc-800 text-xs">
                {getPaymentLabel(primary.paymentMethod, language)}
              </span>
            </div>
            <div>
              <span className="block text-xs text-zinc-500">{t.totalPriceLabel}</span>
              <span className="font-mono-num text-lg font-extrabold text-zinc-950">
                {combinedTotal} {t.egp}
              </span>
              {combinedPaid > 0 && (
                <span className="block font-mono-num text-[11px] font-bold text-emerald-700">
                  {t.paidAmountLabel}: {combinedPaid} {t.egp}
                </span>
              )}
              {combinedRemaining > 0 && combinedPaid > 0 && (
                <span className="block font-mono-num text-[11px] font-semibold text-zinc-600">
                  {t.remainingAmountLabel}: {combinedRemaining} {t.egp}
                </span>
              )}
            </div>
          </div>

          {trip && (
            <div className="pt-3 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600">
              <span>
                {t.driverLabel}:{' '}
                <strong className="text-zinc-900">
                  {language === 'ar' ? trip.driverNameAr : trip.driverNameEn}
                </strong>
              </span>
              <span className="font-mono-num">
                {t.plateLabel}: <strong className="text-zinc-900">{trip.vehiclePlate}</strong>
              </span>
            </div>
          )}

          {/* Modal Actions */}
          <div className="no-print pt-3 space-y-2.5">
            {primary.status === 'confirmed' && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] active:scale-[0.99] text-sm font-extrabold text-zinc-950 shadow-xs transition-all cursor-pointer"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>{t.receiveTicketWhatsAppBtn}</span>
              </a>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border border-zinc-300 hover:bg-zinc-100 text-xs font-bold text-zinc-800 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{t.printTicket}</span>
              </button>
              {onBookReturnLeg && (
                <button
                  type="button"
                  onClick={onBookReturnLeg}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-800 text-xs font-bold text-[#FACC15] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <span>{t.bookReturnLegBtn}</span>
                </button>
              )}
              {onViewMyBookings && (
                <button
                  type="button"
                  onClick={onViewMyBookings}
                  className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border border-zinc-900 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Ticket className="w-4 h-4" />
                  <span>{t.viewInMyBookings}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
