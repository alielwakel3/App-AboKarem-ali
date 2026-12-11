import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Printer,
  Search,
  Ticket,
  Timer,
  XCircle,
} from 'lucide-react';
import { useBus } from '../context/BusContext';
import {
  formatHoldCountdown,
  formatTime12h,
  getDirectionForRoute,
  getStationById,
  getStationTimeForTrip,
  toRouteDirectionMode,
} from '../data/stationsAndPricing';
import { getPaymentLabel, getStatusLabel } from '../i18n/translations';
import { SupabasePaymentOption } from '../lib/supabase';
import { Booking, BookingStatus, PaymentMethod } from '../types/bus';
import { buildWhatsAppTicketUrl } from '../utils/whatsappTicket';
import { PaymobCheckoutModal, PaymobSessionData } from './PaymobCheckoutModal';
import { TicketConfirmationModal } from './TicketConfirmationModal';
import { WhatsAppIcon } from './WhatsAppIcon';

export const MyBookingsView: React.FC = () => {
  const {
    t,
    language,
    myBookings,
    trips,
    isSyncing,
    syncError,
    completePendingPayment,
    cancelBooking,
    lookupRemoteBookings,
    showToast,
  } = useBus();

  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Booking[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [payingBookingId, setPayingBookingId] = useState<string | null>(null);
  const [payOption, setPayOption] = useState<SupabasePaymentOption>('full');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('card');
  const [walletPhoneInput, setWalletPhoneInput] = useState('');
  const [pendingPayError, setPendingPayError] = useState<string | null>(null);
  const [paymobPendingState, setPaymobPendingState] = useState<{
    session: PaymobSessionData;
    bookingCode: string;
    option: SupabasePaymentOption;
    totalPrice: number;
    amountEgp: number;
    walletPhone?: string;
  } | null>(null);
  const [isProcessingId, setIsProcessingId] = useState<string | null>(null);
  const [activeTicket, setActiveTicket] = useState<Booking | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const displayedBookings = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return myBookings;
    if (searchResults !== null) {
      // Merge local myBookings matches with live remote lookup matches (deduped by referenceCode)
      const localMatches = myBookings.filter(
        (b) =>
          b.passengerPhone.toLowerCase().includes(q) ||
          b.referenceCode.toLowerCase().includes(q) ||
          b.passengerName.toLowerCase().includes(q)
      );
      const byCode = new Map<string, Booking>();
      [...searchResults, ...localMatches].forEach((b) => {
        byCode.set(b.referenceCode, b);
      });
      return Array.from(byCode.values());
    }
    return myBookings.filter(
      (b) =>
        b.passengerPhone.toLowerCase().includes(q) ||
        b.referenceCode.toLowerCase().includes(q) ||
        b.passengerName.toLowerCase().includes(q)
    );
  }, [myBookings, searchResults, query]);

  const hasPendingHolds = useMemo(
    () => displayedBookings.some((b) => b.status === 'pending' && Boolean(b.holdExpiresAt)),
    [displayedBookings]
  );

  useEffect(() => {
    if (!hasPendingHolds) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [hasPendingHolds]);

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (!clean) {
      setSearchResults(null);
      return;
    }
    setIsSearching(true);
    try {
      const remote = await lookupRemoteBookings(clean);
      setSearchResults(remote);
    } finally {
      setIsSearching(false);
    }
  };

  const handleClearSearch = () => {
    setQuery('');
    setSearchResults(null);
  };

  const renderStatusBadge = (status: BookingStatus) => {
    const styles: Record<BookingStatus, string> = {
      confirmed: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      pending: 'bg-amber-50 border-amber-200 text-amber-800',
      cancelled: 'bg-red-50 border-red-200 text-red-700',
    };
    const Icon =
      status === 'confirmed'
        ? CheckCircle2
        : status === 'pending'
        ? Clock
        : XCircle;

    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold whitespace-nowrap ${styles[status]}`}
      >
        <Icon className="w-3.5 h-3.5 shrink-0" />
        <span>{getStatusLabel(status, language)}</span>
      </span>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950">{t.myBookingsTitle}</h1>
        <p className="text-sm text-zinc-600">{t.myBookingsSubtitle}</p>
      </div>

      {syncError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-bold flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{t.syncErrorBanner}</span>
        </div>
      )}

      {/* Lookup Bar */}
      <form
        onSubmit={handleLookupSubmit}
        className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              if (!val.trim()) setSearchResults(null);
            }}
            placeholder={t.lookupPlaceholder}
            className="w-full min-h-[44px] ps-10 pe-3.5 py-2 rounded-xl border border-zinc-300 bg-zinc-50 text-sm font-semibold text-zinc-900 focus:outline-none focus:border-zinc-950 focus:bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={isSearching}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-xs font-extrabold text-zinc-950 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isSearching ? (
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
          ) : (
            <Search className="w-4 h-4 shrink-0" />
          )}
          <span>{t.lookupSearchBtn}</span>
        </button>
        {(query || searchResults !== null) && (
          <button
            type="button"
            onClick={handleClearSearch}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-zinc-300 hover:bg-zinc-100 text-xs font-bold text-zinc-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.lookupShowAllBtn}
          </button>
        )}
      </form>

      {/* Bookings List */}
      {isSyncing && displayedBookings.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center space-y-2">
          <Loader2 className="w-8 h-8 text-yellow-500 mx-auto animate-spin" />
        </div>
      ) : displayedBookings.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center space-y-2">
          <Ticket className="w-9 h-9 text-zinc-400 mx-auto" />
          <p className="text-sm font-bold text-zinc-700">
            {query.trim() ? t.noBookingsFound : t.myBookingsEmptyHint}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {displayedBookings.map((booking) => {
            const trip = trips.find(
              (tr) =>
                tr.id === booking.tripId ||
                (tr.date === booking.travelDate &&
                  tr.departureTime === booking.tripTime &&
                  (!booking.direction ||
                    toRouteDirectionMode(tr.direction) === booking.direction) &&
                  (tr.vehicleNumber ?? 1) === (booking.vehicleNumber ?? 1))
            );
            const origin = getStationById(booking.originId);
            const dest = getStationById(booking.destinationId);
            const direction =
              trip?.direction ?? getDirectionForRoute(booking.originId, booking.destinationId);
            const baseTime = trip?.departureTime ?? booking.tripTime;
            const departTime = baseTime
              ? formatTime12h(
                  getStationTimeForTrip(baseTime, direction, booking.originId),
                  language
                )
              : '--:--';
            const countdown =
              booking.status === 'pending' && booking.holdExpiresAt
                ? formatHoldCountdown(booking.holdExpiresAt, nowMs)
                : null;
            const isBusy = isProcessingId === booking.referenceCode;
            const paid = booking.paidAmount ?? 0;
            const remaining =
              booking.remainingAmount ?? Math.max(0, booking.totalPrice - paid);

            return (
              <article
                key={booking.referenceCode}
                className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-zinc-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                      <span className="font-mono-num text-sm font-extrabold text-zinc-950">
                        {booking.referenceCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{trip?.date ?? booking.travelDate}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        {trip?.code ?? booking.tripScheduleCode ?? booking.tripTime}
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-extrabold text-zinc-950 mt-1">
                      {language === 'ar'
                        ? `${origin.nameAr} ← ${dest.nameAr}`
                        : `${origin.nameEn} → ${dest.nameEn}`}
                    </h2>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {countdown && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-100 border border-amber-300 text-amber-950 font-mono-num text-xs font-extrabold">
                        <Timer className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                        <span>{countdown}</span>
                      </span>
                    )}
                    {renderStatusBadge(booking.status)}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs sm:text-sm">
                  <div>
                    <span className="block text-xs text-zinc-500">{t.passengerNameLabel}</span>
                    <span className="font-bold text-zinc-900">{booking.passengerName}</span>
                  </div>
                  <div>
                    <span className="block text-xs text-zinc-500">{t.passengerPhoneLabel}</span>
                    <span className="font-mono-num font-bold text-zinc-900">
                      {booking.passengerPhone}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-zinc-500">
                      {t.departureAt} / {t.selectedSeatsLabel}
                    </span>
                    <span className="font-mono-num font-bold text-zinc-900">
                      {departTime} · {booking.seatNumbers.map((n) => `#${n}`).join(', ')}
                    </span>
                  </div>
                  <div>
                    <span className="block text-xs text-zinc-500">{t.totalPriceLabel}</span>
                    <span className="font-mono-num font-extrabold text-zinc-950">
                      {booking.totalPrice} {t.egp}
                    </span>
                    {paid > 0 && (
                      <span className="block font-mono-num text-[11px] font-bold text-emerald-700">
                        {t.paidAmountLabel}: {paid} {t.egp}
                      </span>
                    )}
                    {paid > 0 && remaining > 0 && (
                      <span className="block font-mono-num text-[11px] font-semibold text-zinc-600">
                        {t.remainingAmountLabel}: {remaining} {t.egp}
                      </span>
                    )}
                    <span className="block text-[11px] text-zinc-500">
                      {getPaymentLabel(booking.paymentMethod, language)}
                    </span>
                  </div>
                </div>

                {/* Inline Immediate Payment Panel for Pending 60-Min Hold */}
                {booking.status === 'pending' && payingBookingId === booking.referenceCode && (
                  <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-zinc-950">
                        {t.completePaymentNowBtn}
                      </span>
                      {countdown && (
                        <span className="font-mono-num text-xs font-bold text-amber-900">
                          {t.holdRemainingLabel}: {countdown}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <select
                        value={payOption}
                        onChange={(e) =>
                          setPayOption(e.target.value as SupabasePaymentOption)
                        }
                        className="min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-bold text-zinc-900"
                      >
                        <option value="deposit">
                          {t.paymentOptionDeposit50} ({booking.totalPrice / 2} {t.egp})
                        </option>
                        <option value="full">
                          {t.paymentOptionFull100} ({booking.totalPrice} {t.egp})
                        </option>
                      </select>
                      <select
                        value={payMethod === 'card' ? 'card' : 'vodafone_cash'}
                        onChange={(e) => {
                          setPayMethod(e.target.value as PaymentMethod);
                          setPendingPayError(null);
                        }}
                        className="min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-bold text-zinc-900"
                      >
                        <option value="card">{getPaymentLabel('card', language)}</option>
                        <option value="vodafone_cash">
                          {getPaymentLabel('vodafone_cash', language)}
                        </option>
                      </select>
                    </div>
                    {payMethod !== 'card' && (
                      <div>
                        <label
                          htmlFor={`wallet-phone-${booking.referenceCode}`}
                          className="block text-[11px] font-bold text-zinc-700 mb-1"
                        >
                          {t.paymobWalletPhoneLabel}
                        </label>
                        <input
                          id={`wallet-phone-${booking.referenceCode}`}
                          type="tel"
                          inputMode="tel"
                          value={walletPhoneInput}
                          onChange={(e) => {
                            setWalletPhoneInput(e.target.value);
                            setPendingPayError(null);
                          }}
                          placeholder="01012345678"
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-300 bg-white font-mono-num text-xs font-bold text-zinc-900"
                        />
                      </div>
                    )}
                    {pendingPayError && (
                      <p className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                        {pendingPayError}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          const isWallet = payMethod !== 'card';
                          const cleanWallet = (walletPhoneInput || booking.passengerPhone).replace(
                            /[\s\-]/g,
                            ''
                          );
                          if (isWallet && !/^01[0125]\d{8}$/.test(cleanWallet)) {
                            setPendingPayError(t.validationPhone);
                            return;
                          }
                          const dueEgp =
                            payOption === 'deposit' ? booking.totalPrice / 2 : booking.totalPrice;
                          setPendingPayError(null);
                          setIsProcessingId(booking.referenceCode);
                          try {
                            const res = await fetch('/api/paymob/create-session', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                amountEgp: dueEgp,
                                method: isWallet ? 'wallet' : 'card',
                                passengerName: booking.passengerName,
                                passengerPhone: booking.passengerPhone,
                                walletPhone: cleanWallet,
                                merchantOrderId: `${booking.referenceCode}-${Date.now()}`,
                                itemName: `Booking ${booking.referenceCode}`,
                              }),
                            });
                            const payload = (await res.json()) as PaymobSessionData & {
                              error?: string;
                            };
                            if (!res.ok || payload.error) {
                              setPendingPayError(
                                payload.error ||
                                  (language === 'ar'
                                    ? 'تعذر بدء جلسة الدفع مع Paymob.'
                                    : 'Failed to start Paymob session.')
                              );
                              return;
                            }
                            setPaymobPendingState({
                              session: payload,
                              bookingCode: booking.referenceCode,
                              option: payOption,
                              totalPrice: booking.totalPrice,
                              amountEgp: dueEgp,
                              walletPhone: isWallet ? cleanWallet : undefined,
                            });
                          } catch (err) {
                            setPendingPayError(
                              err instanceof Error
                                ? err.message
                                : language === 'ar'
                                ? 'تعذر الاتصال ببوابة الدفع Paymob.'
                                : 'Network error connecting to Paymob.'
                            );
                          } finally {
                            setIsProcessingId(null);
                          }
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-zinc-950 text-xs font-extrabold cursor-pointer"
                      >
                        {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>{t.paymobPayBtn}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setPayingBookingId(null);
                          setPendingPayError(null);
                        }}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-zinc-300 text-zinc-700 text-xs font-bold cursor-pointer"
                      >
                        {t.cancelAction}
                      </button>
                    </div>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveTicket(booking)}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-zinc-950 text-yellow-400 hover:bg-zinc-800 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{t.printTicket}</span>
                    </button>

                    {booking.status === 'confirmed' && (
                      <a
                        href={buildWhatsAppTicketUrl({ bookings: [booking], trip })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-zinc-950 text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{t.receiveTicketWhatsAppBtn}</span>
                      </a>
                    )}

                    {booking.status === 'pending' && payingBookingId !== booking.referenceCode && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayingBookingId(booking.referenceCode);
                          setPayOption('full');
                          setPayMethod('card');
                          setWalletPhoneInput(booking.passengerPhone || '');
                          setPendingPayError(null);
                        }}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-zinc-950 text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>{t.completePaymentNowBtn}</span>
                      </button>
                    )}

                    {booking.status !== 'cancelled' && (
                      <>
                        {confirmCancelId === booking.referenceCode ? (
                          <div className="inline-flex flex-wrap items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5 text-xs">
                            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                            <span className="font-semibold text-red-900">
                              {t.confirmCancelPrompt}
                            </span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setIsProcessingId(booking.referenceCode);
                                try {
                                  const ok = await cancelBooking(booking.referenceCode);
                                  if (ok) {
                                    setConfirmCancelId(null);
                                    if (searchResults !== null && query.trim()) {
                                      const updated = await lookupRemoteBookings(query.trim());
                                      setSearchResults(updated);
                                    }
                                    showToast(
                                      language === 'ar'
                                        ? 'تم إلغاء الحجز وتحرير المقاعد'
                                        : 'Booking cancelled and seats released'
                                    );
                                  }
                                } finally {
                                  setIsProcessingId(null);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                            >
                              {t.actionConfirm}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmCancelId(null)}
                              className="px-2.5 py-1 rounded-lg bg-white border border-zinc-300 text-zinc-800 font-bold hover:bg-zinc-100 cursor-pointer"
                            >
                              {t.cancelAction}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(booking.referenceCode)}
                            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{t.cancelBookingBtn}</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {paymobPendingState && (
        <PaymobCheckoutModal
          session={paymobPendingState.session}
          amountEgp={paymobPendingState.amountEgp}
          walletPhone={paymobPendingState.walletPhone}
          onPaymentVerified={async () => {
            const ok = await completePendingPayment(
              paymobPendingState.bookingCode,
              paymobPendingState.option,
              paymobPendingState.totalPrice
            );
            setPaymobPendingState(null);
            if (ok) {
              setPayingBookingId(null);
              if (searchResults !== null && query.trim()) {
                const updated = await lookupRemoteBookings(query.trim());
                setSearchResults(updated);
              }
              showToast(
                language === 'ar'
                  ? 'تم تأكيد الدفع وتثبيت المقعد بنجاح'
                  : 'Payment completed and seat confirmed'
              );
            }
          }}
          onCancel={() => {
            setPaymobPendingState(null);
            showToast(t.paymentCancelledToast);
          }}
        />
      )}

      {activeTicket && (
        <TicketConfirmationModal
          booking={activeTicket}
          trip={trips.find(
            (tr) =>
              tr.id === activeTicket.tripId ||
              (tr.date === activeTicket.travelDate &&
                tr.departureTime === activeTicket.tripTime &&
                (!activeTicket.direction ||
                  toRouteDirectionMode(tr.direction) === activeTicket.direction) &&
                (tr.vehicleNumber ?? 1) === (activeTicket.vehicleNumber ?? 1))
          )}
          onClose={() => setActiveTicket(null)}
        />
      )}
    </div>
  );
};
