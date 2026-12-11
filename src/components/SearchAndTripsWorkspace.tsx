import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Bus,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  Search,
  Timer,
  Users,
  Wand2,
} from 'lucide-react';
import heroHiaceImg from '../assets/images/hero_hiace_transit_1794724741650.jpg';
import { useBus } from '../context/BusContext';
import { getLocalISODate } from '../data/seedTrips';
import {
  formatStationPickupNotice,
  formatTime12h,
  getDirectionForRoute,
  getDisabledSeatSet,
  getEffectiveSeatFare,
  getMsUntilDeparture,
  getSegmentFare,
  getStationById,
  getStationTimeForTrip,
  getTotalBookingFare,
  getTravelDurationMinutes,
  hasSeatPriceDifference,
  sortDepartureTimeValue,
  STATIONS,
  toTripDirection,
} from '../data/stationsAndPricing';
import { getPaymentLabel, getTripStatusLabel } from '../i18n/translations';
import {
  Booking,
  BookingStep,
  ParsedVoiceBooking,
  PaymentMethod,
  PaymentTier,
  RouteDirectionMode,
  StationId,
  Trip,
  TripType,
} from '../types/bus';
import { HiAceSeatMap } from './HiAceSeatMap';
import { LandingSections } from './LandingSections';
import { PaymobCheckoutModal, PaymobSessionData } from './PaymobCheckoutModal';
import { TicketConfirmationModal } from './TicketConfirmationModal';
import { VoiceTextAssistant } from './VoiceTextAssistant';

export const SearchAndTripsWorkspace: React.FC = () => {
  const {
    t,
    language,
    bookingStep,
    setBookingStep,
    trips,
    getTripsForDate,
    isSyncing,
    syncError,
    setSubscribedDateAndTime,
    getOccupiedSeatsForSegment,
    getDynamicTripOrigin,
    ensureTripsForDate,
    createBooking,
    setActiveView,
    showToast,
  } = useBus();

  const [tripType, setTripType] = useState<TripType>('one_way');
  const [directionMode, setDirectionMode] = useState<RouteDirectionMode>('outbound');
  const [originId, setOriginId] = useState<StationId>('samanoud');
  const [destinationId, setDestinationId] = useState<StationId>('sharm_el_sheikh');
  const [travelDate, setTravelDate] = useState<string>(getLocalISODate(0));
  const [returnDate, setReturnDate] = useState<string>(getLocalISODate(2));
  const [passengersCount, setPassengersCount] = useState<number>(1);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showVoiceHelper, setShowVoiceHelper] = useState<boolean>(false);

  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [expandedTripId, setExpandedTripId] = useState<string | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const TWO_HOURS_MS = 2 * 60 * 60 * 1000;

  // Live clock tick so time-based trip filtering & 2-hour immediate payment stay accurate
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Passenger form fields
  const [passengerName, setPassengerName] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [paymentTier, setPaymentTier] = useState<PaymentTier | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('card');
  const [walletPhone, setWalletPhone] = useState('');
  const [paymentOptionError, setPaymentOptionError] = useState<string | null>(null);
  const [paymobError, setPaymobError] = useState<string | null>(null);
  const [paymobSession, setPaymobSession] = useState<PaymobSessionData | null>(null);
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    phone?: string;
    seats?: string;
  }>({});

  const [confirmedModal, setConfirmedModal] = useState<{
    bookings: Booking[];
    tripId: string;
    wasRoundTripOutbound: boolean;
    savedReturnOrigin: StationId;
    savedReturnDestination: StationId;
    savedReturnDate: string;
  } | null>(null);

  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const isSameStation = originId === destinationId;
  const direction = toTripDirection(directionMode);

  const orderedStationsForDirection = useMemo(
    () => (directionMode === 'inbound' ? [...STATIONS].reverse() : STATIONS),
    [directionMode]
  );

  // Ensure scheduled & admin-configured trips load whenever travelDate changes
  useEffect(() => {
    const today = getLocalISODate(0);
    if (travelDate >= today) {
      ensureTripsForDate(travelDate);
    }
  }, [travelDate, ensureTripsForDate]);

  // Keep returnDate >= travelDate
  useEffect(() => {
    if (returnDate < travelDate) {
      setReturnDate(travelDate);
    }
  }, [travelDate, returnDate]);

  const matchingTrips = useMemo(() => {
    if (isSameStation) return [];
    const today = getLocalISODate(0);
    if (travelDate < today) return [];

    const candidateTrips = getTripsForDate(travelDate, direction);

    // Hide locked trips and any trip whose passing time at the customer's boarding station has already passed
    return candidateTrips
      .filter((trip) => {
        if (trip.isLocked || trip.status === 'departed') return false;
        const effectiveOrigin =
          trip.customStations &&
          trip.customStations.length >= 2 &&
          !trip.customStations.includes(originId)
            ? trip.customStations[0]
            : originId;
        const stationMsLeft = getMsUntilDeparture(
          trip.date,
          trip.departureTime,
          trip.direction,
          effectiveOrigin,
          nowMs
        );
        return stationMsLeft > 0;
      })
      .sort((a, b) => {
        const tDiff =
          sortDepartureTimeValue(a.departureTime) - sortDepartureTimeValue(b.departureTime);
        if (tDiff !== 0) return tDiff;
        return a.vehicleNumber - b.vehicleNumber;
      });
  }, [getTripsForDate, travelDate, direction, isSameStation, originId, nowMs]);

  const activeTrip = useMemo(() => {
    if (!matchingTrips.length) return undefined;
    const explicit = matchingTrips.find((tr) => tr.id === selectedTripId);
    return explicit ?? matchingTrips[0];
  }, [matchingTrips, selectedTripId]);

  const pricingTripContext =
    bookingStep === 'seats' || bookingStep === 'checkout' ? activeTrip : undefined;
  const segmentFare = getSegmentFare(originId, destinationId, pricingTripContext);
  const seatPriceDiffers = hasSeatPriceDifference(originId, destinationId, pricingTripContext);
  const fareSummary = useMemo(
    () => getTotalBookingFare(originId, destinationId, selectedSeats, pricingTripContext),
    [originId, destinationId, selectedSeats, pricingTripContext]
  );
  const durationMins = getTravelDurationMinutes(originId, destinationId);

  // Sync Supabase live queries & Realtime subscription to active travelDate + tripTime
  useEffect(() => {
    setSubscribedDateAndTime(travelDate, activeTrip?.departureTime ?? null);
  }, [travelDate, activeTrip?.departureTime, setSubscribedDateAndTime]);

  // Keep selectedSeats free of any seats disabled/booked via Realtime updates
  useEffect(() => {
    if (!activeTrip || selectedSeats.length === 0) return;
    const disabledSet = getDisabledSeatSet(activeTrip.capacity, activeTrip.disabledSeats);
    const filtered = selectedSeats.filter((s) => !disabledSet.has(s));
    if (filtered.length !== selectedSeats.length) {
      setSelectedSeats(filtered);
    }
  }, [activeTrip, selectedSeats]);

  // If current activeTrip departs or becomes locked while viewing/booking, reset cleanly
  useEffect(() => {
    if (expandedTripId && !matchingTrips.some((tr) => tr.id === expandedTripId)) {
      setExpandedTripId(null);
      setSelectedSeats([]);
    }
    if (selectedTripId && (!activeTrip || activeTrip.id !== selectedTripId)) {
      setSelectedTripId(activeTrip?.id ?? null);
      setSelectedSeats([]);
      if (bookingStep === 'seats' || bookingStep === 'checkout') {
        setBookingStep('trips');
      }
    }
  }, [activeTrip, expandedTripId, matchingTrips, selectedTripId, bookingStep, setBookingStep]);

  const activeMsUntilDeparture = useMemo(() => {
    if (!activeTrip) return 0;
    return getMsUntilDeparture(
      activeTrip.date,
      activeTrip.departureTime,
      activeTrip.direction,
      originId,
      nowMs
    );
  }, [activeTrip, originId, nowMs]);

  const isActiveTripDeparted = Boolean(
    activeTrip && (activeTrip.status === 'departed' || activeMsUntilDeparture <= 0)
  );
  const requiresImmediatePayment = Boolean(
    activeTrip && !isActiveTripDeparted && activeMsUntilDeparture <= TWO_HOURS_MS
  );

  useEffect(() => {
    if (paymentMethod === 'cash') {
      setPaymentMethod('vodafone_cash');
    }
  }, [paymentMethod]);

  const dueNowAmount = useMemo(() => {
    if (paymentTier === 'deposit_50') return fareSummary.total / 2;
    if (paymentTier === 'full_100') return fareSummary.total;
    return 0;
  }, [paymentTier, fareSummary.total]);

  const remainingAmount = useMemo(() => {
    if (!paymentTier) return fareSummary.total;
    return Math.max(0, fareSummary.total - dueNowAmount);
  }, [paymentTier, fareSummary.total, dueNowAmount]);

  const occupiedForActiveTrip = useMemo(() => {
    if (!activeTrip || isSameStation) return new Map<number, Booking>();
    return getOccupiedSeatsForSegment(activeTrip.id, originId, destinationId, activeTrip);
  }, [activeTrip, getOccupiedSeatsForSegment, originId, destinationId, isSameStation]);

  const scrollTopSmooth = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDirectionSwitch = (mode: RouteDirectionMode) => {
    setDirectionMode(mode);
    setSelectedTripId(null);
    setExpandedTripId(null);
    setSelectedSeats([]);
    setSearchError(null);
    const origOrder = getStationById(originId).order;
    const destOrder = getStationById(destinationId).order;
    if (mode === 'inbound' && origOrder <= destOrder) {
      if (originId !== destinationId) {
        setOriginId(destinationId);
        setDestinationId(originId);
      } else {
        setOriginId('sharm_el_sheikh');
        setDestinationId('samanoud');
      }
    } else if (mode === 'outbound' && origOrder >= destOrder) {
      if (originId !== destinationId) {
        setOriginId(destinationId);
        setDestinationId(originId);
      } else {
        setOriginId('samanoud');
        setDestinationId('sharm_el_sheikh');
      }
    }
  };

  const handleOriginChange = (newOrigin: StationId) => {
    const newOrder = getStationById(newOrigin).order;
    let nextDest = destinationId;
    const destOrder = getStationById(nextDest).order;

    if ((newOrigin === 'sharm_el_sheikh' || newOrigin === 'el_tor') && destOrder >= newOrder) {
      nextDest = 'samanoud';
      setDestinationId(nextDest);
    } else if (newOrigin === 'samanoud' && destOrder <= newOrder) {
      nextDest = 'sharm_el_sheikh';
      setDestinationId(nextDest);
    }

    const finalDestOrder = getStationById(nextDest).order;
    if (newOrder > finalDestOrder) {
      setDirectionMode('inbound');
    } else if (newOrder < finalDestOrder) {
      setDirectionMode('outbound');
    }
    setOriginId(newOrigin);
    setSelectedSeats([]);
    setSearchError(null);
  };

  const handleDestinationChange = (newDest: StationId) => {
    const origOrder = getStationById(originId).order;
    const newOrder = getStationById(newDest).order;
    if (newOrder > origOrder) {
      setDirectionMode('outbound');
    } else if (newOrder < origOrder) {
      setDirectionMode('inbound');
    }
    setDestinationId(newDest);
    setSelectedSeats([]);
    setSearchError(null);
  };

  const handleSwapStations = () => {
    const nextOrig = destinationId;
    const nextDest = originId;
    setOriginId(nextOrig);
    setDestinationId(nextDest);
    setDirectionMode(
      getDirectionForRoute(nextOrig, nextDest) === 'northbound' ? 'inbound' : 'outbound'
    );
    setSelectedSeats([]);
    setSelectedTripId(null);
    setExpandedTripId(null);
    setSearchError(null);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (originId === destinationId) {
      setSearchError(t.sameStationError);
      return;
    }
    setSearchError(null);
    setSelectedSeats([]);
    setSelectedTripId(null);
    setExpandedTripId(null);
    setBookingStep('trips');
    scrollTopSmooth();
  };

  const handleApplyPopular = (orig: StationId, dest: StationId) => {
    setOriginId(orig);
    setDestinationId(dest);
    setDirectionMode(getDirectionForRoute(orig, dest) === 'northbound' ? 'inbound' : 'outbound');
    setSearchError(null);
    setSelectedSeats([]);
    setSelectedTripId(null);
    setExpandedTripId(null);
    setBookingStep('trips');
    scrollTopSmooth();
  };

  const handleApplyVoiceParsed = (parsed: ParsedVoiceBooking) => {
    const nextOrig = parsed.originId ?? originId;
    const nextDest =
      parsed.destinationId && parsed.destinationId !== nextOrig
        ? parsed.destinationId
        : destinationId;
    if (parsed.originId) setOriginId(parsed.originId);
    if (parsed.destinationId && parsed.destinationId !== parsed.originId) {
      setDestinationId(parsed.destinationId);
    }
    setDirectionMode(
      getDirectionForRoute(nextOrig, nextDest) === 'northbound' ? 'inbound' : 'outbound'
    );
    if (parsed.seatCount) setPassengersCount(Math.min(15, Math.max(1, parsed.seatCount)));
    if (parsed.passengerName) setPassengerName(parsed.passengerName);
    if (parsed.passengerPhone) setPassengerPhone(parsed.passengerPhone);
    if (parsed.dateOffsetDays !== undefined) {
      setTravelDate(getLocalISODate(parsed.dateOffsetDays));
    }
    setSelectedSeats([]);
    setSearchError(null);
    showToast(
      language === 'ar'
        ? 'تم تعبئة بيانات الرحلة والراكب من التحليل المحلي'
        : 'Search and passenger fields filled from local parser'
    );
    setBookingStep('trips');
    scrollTopSmooth();
  };

  const applyCustomStationsForTrip = (trip: Trip) => {
    if (!trip.customStations || trip.customStations.length < 2) return;
    const allowed = trip.customStations;
    const hasOrigin = allowed.includes(originId);
    const hasDest = allowed.includes(destinationId);
    const origIdx = allowed.indexOf(originId);
    const destIdx = allowed.indexOf(destinationId);
    if (!hasOrigin || !hasDest || origIdx >= destIdx) {
      setOriginId(allowed[0]);
      setDestinationId(allowed[allowed.length - 1]);
    }
  };

  const handleToggleExpandTrip = (tripId: string) => {
    if (expandedTripId === tripId) {
      setExpandedTripId(null);
      return;
    }
    const target = matchingTrips.find((tr) => tr.id === tripId);
    if (target) {
      applyCustomStationsForTrip(target);
    }
    setExpandedTripId(tripId);
    setSelectedTripId(tripId);
    setSelectedSeats([]);
    setFormErrors({});
  };

  const handleProceedFromInlineSeats = (trip: Trip) => {
    if (selectedSeats.length === 0) return;
    applyCustomStationsForTrip(trip);
    setSelectedTripId(trip.id);
    setFormErrors({});
    setBookingStep('seats');
    scrollTopSmooth();
  };

  const handleToggleSeat = (seatNum: number, targetTrip?: Trip) => {
    const refTrip = targetTrip ?? activeTrip;
    if (refTrip) {
      const disabledSet = getDisabledSeatSet(refTrip.capacity, refTrip.disabledSeats);
      if (disabledSet.has(seatNum)) return;
    }
    setFormErrors((prev) => ({ ...prev, seats: undefined }));
    setSelectedSeats((prev) => {
      if (prev.includes(seatNum)) {
        return prev.filter((s) => s !== seatNum);
      }
      const next = [...prev, seatNum].sort((a, b) => a - b);
      if (next.length > passengersCount) {
        setPassengersCount(next.length);
      }
      return next;
    });
  };

  const handleProceedToCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTrip || isActiveTripDeparted) return;

    const errs: typeof formErrors = {};
    if (selectedSeats.length === 0) {
      errs.seats = t.validationSeats;
    }
    if (passengerName.trim().length < 2) {
      errs.name = t.validationName;
    }
    const cleanPhone = passengerPhone.replace(/[\s\-]/g, '');
    if (!/^01[0125]\d{8}$/.test(cleanPhone)) {
      errs.phone = t.validationPhone;
    }

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setFormErrors({});
    setPaymentOptionError(null);
    setPaymobError(null);
    setWalletPhone((prev) => prev || cleanPhone);
    setBookingStep('checkout');
    scrollTopSmooth();
  };

  const finalizeSupabaseBookingAfterPaymob = async () => {
    if (!activeTrip || !paymentTier) return;
    const cleanPhone = passengerPhone.replace(/[\s\-]/g, '');
    const effectiveMethod: PaymentMethod =
      paymentMethod === 'cash' ? 'card' : paymentMethod;

    const created = await createBooking({
      tripId: activeTrip.id,
      trip: activeTrip,
      travelDate: activeTrip.date,
      tripTime: activeTrip.departureTime,
      direction: activeTrip.direction,
      vehicleNumber: activeTrip.vehicleNumber,
      originId,
      destinationId,
      seatNumbers: selectedSeats,
      passengerName: passengerName.trim(),
      passengerPhone: cleanPhone,
      paymentMethod: effectiveMethod,
      paymentTier,
    });

    if (created && created.length > 0) {
      const isRoundOutbound = tripType === 'round_trip';
      setConfirmedModal({
        bookings: created,
        tripId: activeTrip.id,
        wasRoundTripOutbound: isRoundOutbound,
        savedReturnOrigin: destinationId,
        savedReturnDestination: originId,
        savedReturnDate: returnDate >= travelDate ? returnDate : travelDate,
      });
      setSelectedSeats([]);
      setPaymentTier(null);
      setPaymentOptionError(null);
      setPaymobSession(null);
      setPaymobError(null);
      if (!isRoundOutbound) {
        setPassengerName('');
        setPassengerPhone('');
        setWalletPhone('');
      }
      setNotes('');
      setFormErrors({});
    }
  };

  const handleSubmitFinalCheckout = async () => {
    if (!activeTrip || isActiveTripDeparted || isSubmitting) return;

    if (paymentTier !== 'deposit_50' && paymentTier !== 'full_100') {
      setPaymentOptionError(t.selectPaymentOptionRequired);
      return;
    }

    const cleanPhone = passengerPhone.replace(/[\s\-]/g, '');
    const isWallet = paymentMethod !== 'card';
    const cleanWallet = (walletPhone || cleanPhone).replace(/[\s\-]/g, '');
    if (isWallet && !/^01[0125]\d{8}$/.test(cleanWallet)) {
      setPaymobError(t.validationPhone);
      return;
    }

    // Re-check departure time at exact submit moment
    const liveMsLeft = getMsUntilDeparture(
      activeTrip.date,
      activeTrip.departureTime,
      activeTrip.direction,
      originId,
      Date.now()
    );
    if (liveMsLeft <= 0) {
      showToast(t.tripDepartedLabel);
      setBookingStep('trips');
      return;
    }

    // Verify seats are still free right before initiating Paymob payment
    const latestOccupied = getOccupiedSeatsForSegment(
      activeTrip.id,
      originId,
      destinationId,
      activeTrip
    );
    const conflict = selectedSeats.some((s) => latestOccupied.has(s));
    if (conflict) {
      setSelectedSeats([]);
      setBookingStep('seats');
      showToast(
        language === 'ar'
          ? 'تم حجز أحد المقاعد للتو. يرجى اختيار مقاعد متاحة.'
          : 'One of the selected seats was just taken. Please pick open seats.'
      );
      return;
    }

    setPaymobError(null);
    setIsSubmitting(true);
    try {
      const originLabel = language === 'ar' ? originStation.nameAr : originStation.nameEn;
      const destLabel = language === 'ar' ? destStation.nameAr : destStation.nameEn;
      const res = await fetch('/api/paymob/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountEgp: dueNowAmount,
          method: isWallet ? 'wallet' : 'card',
          passengerName: passengerName.trim(),
          passengerPhone: cleanPhone,
          walletPhone: cleanWallet,
          merchantOrderId: `AKB-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
          itemName: `${originLabel} -> ${destLabel} (${selectedSeats.map((s) => `#${s}`).join(',')})`,
        }),
      });

      const payload = (await res.json()) as PaymobSessionData & { error?: string };
      if (!res.ok || payload.error) {
        setPaymobError(
          payload.error ||
            (language === 'ar'
              ? 'تعذر بدء جلسة الدفع مع Paymob. يرجى التحقق والمحاولة مرة أخرى.'
              : 'Unable to initiate Paymob payment session. Please try again.')
        );
        return;
      }

      setPaymobSession(payload);
    } catch (err) {
      setPaymobError(
        err instanceof Error
          ? err.message
          : language === 'ar'
          ? 'تعذر الاتصال ببوابة الدفع Paymob.'
          : 'Network error connecting to Paymob gateway.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartReturnLeg = () => {
    if (!confirmedModal) return;
    const nextOrigin = confirmedModal.savedReturnOrigin;
    const nextDest = confirmedModal.savedReturnDestination;
    setOriginId(nextOrigin);
    setDestinationId(nextDest);
    setDirectionMode(
      getDirectionForRoute(nextOrigin, nextDest) === 'northbound' ? 'inbound' : 'outbound'
    );
    setTravelDate(confirmedModal.savedReturnDate);
    setTripType('one_way');
    setSelectedTripId(null);
    setSelectedSeats([]);
    setPaymentTier(null);
    setPaymentOptionError(null);
    setConfirmedModal(null);
    setBookingStep('trips');
    scrollTopSmooth();
  };

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} ${t.minsShort}`;
    if (m === 0) return `${h} ${t.hoursShort}`;
    return `${h}${t.hoursShort} ${m}${t.minsShort}`;
  };

  const formatAvailableSeatsCount = (count: number) => {
    if (count === 0) return t.fullBus;
    if (language === 'ar') {
      if (count === 1) return 'متاح مقعد واحد';
      if (count === 2) return 'متاح مقعدان';
      if (count <= 10) return `متاح ${count} مقاعد`;
      return `متاح ${count} مقعداً`;
    }
    return `${count} ${t.seatsLeft}`;
  };

  const getTripFareBadgeLabel = (
    trip: Trip,
    effectiveOrigin: StationId,
    effectiveDest: StationId
  ) => {
    const disabledSet = getDisabledSeatSet(trip.capacity, trip.disabledSeats);
    let minFare: number | null = null;
    let maxFare: number | null = null;
    for (let s = 1; s <= 15; s++) {
      if (disabledSet.has(s)) continue;
      const fare = getEffectiveSeatFare(effectiveOrigin, effectiveDest, s, trip);
      if (fare > 0) {
        minFare = minFare === null ? fare : Math.min(minFare, fare);
        maxFare = maxFare === null ? fare : Math.max(maxFare, fare);
      }
    }
    const baseFare = minFare ?? getSegmentFare(effectiveOrigin, effectiveDest, trip);
    if (minFare !== null && maxFare !== null && minFare < maxFare) {
      return `${t.startingFrom} ${baseFare} ${t.egp}`;
    }
    return `${baseFare} ${t.egp}`;
  };

  const originStation = getStationById(originId);
  const destStation = getStationById(destinationId);
  const BackArrow = language === 'ar' ? ArrowRight : ArrowLeft;
  const ForwardArrow = language === 'ar' ? ArrowLeft : ArrowRight;

  const flowSteps: Array<{ id: BookingStep; label: string }> = [
    { id: 'trips', label: t.flowStepTrips },
    { id: 'seats', label: t.flowStepSeats },
    { id: 'checkout', label: t.flowStepCheckout },
  ];

  const activeStepIndex = flowSteps.findIndex((s) => s.id === bookingStep);

  return (
    <div>
      {/* =====================================================================
          STEP 1: HERO BANNER + FLOATING SEARCH CARD + LANDING SECTIONS
          ===================================================================== */}
      {bookingStep === 'home' && (
        <div>
          {/* Hero Scenic Banner */}
          <section className="relative bg-zinc-950 text-white overflow-hidden">
            <div className="absolute inset-0">
              {heroImgFailed ? (
                <div className="w-full h-full bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900" />
              ) : (
                <img
                  src={heroHiaceImg}
                  alt={
                    language === 'ar'
                      ? 'سيارات تويوتا هايس تابعة لشركة أبو كريم باص'
                      : 'Abo Kareem Bus Toyota HiAce commuter fleet'
                  }
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover object-center"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/80 via-zinc-950/65 to-zinc-950/90" />
            </div>

            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-32 sm:pt-16 sm:pb-36 text-center space-y-4">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#FACC15]">
                <span>{t.brandName}</span>
                <span aria-hidden="true" className="text-zinc-500">·</span>
                <span className="text-zinc-200">{t.brandSub}</span>
              </div>

              <h1 className="mx-auto max-w-4xl text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-white [text-wrap:balance]">
                {t.heroTitle}
              </h1>

              <p className="mx-auto max-w-2xl text-sm sm:text-base text-zinc-200 leading-relaxed">
                {t.heroSubtitle}
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:text-sm font-bold text-zinc-200">
                <span className="text-[#FACC15]">{t.routeCoverage}</span>
                <span aria-hidden="true" className="text-zinc-500">·</span>
                <span>{t.fleetCapacity}</span>
                <span aria-hidden="true" className="text-zinc-500">·</span>
                <span>{t.dailyDeparturesStat}</span>
                <span aria-hidden="true" className="text-zinc-500">·</span>
                <span>{t.instantTicket}</span>
              </div>
            </div>
          </section>

          {/* Floating Search Card overlapping Hero Banner */}
          <div className="relative z-20 max-w-5xl mx-auto px-4 sm:px-6 -mt-20 sm:-mt-24">
            <form
              onSubmit={handleSearchSubmit}
              className="bg-white text-zinc-900 rounded-2xl border border-zinc-200 shadow-xl p-5 sm:p-7 space-y-5"
            >
              {/* Top Row: Trip Type Segmented Switch + Fare Preview */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-100">
                <div className="inline-flex items-center p-1 bg-zinc-100 rounded-xl gap-1">
                  <button
                    type="button"
                    onClick={() => setTripType('one_way')}
                    className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold whitespace-nowrap transition-colors cursor-pointer ${
                      tripType === 'one_way'
                        ? 'bg-zinc-950 text-[#FACC15]'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {t.tripTypeOneWay}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTripType('round_trip')}
                    className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold whitespace-nowrap transition-colors cursor-pointer ${
                      tripType === 'round_trip'
                        ? 'bg-zinc-950 text-[#FACC15]'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {t.tripTypeRoundTrip}
                  </button>
                </div>

                {!isSameStation && (
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-zinc-700">
                    <span>{t.ticketPriceLabel}:</span>
                    <span className="font-mono-num text-base font-extrabold text-zinc-950">
                      {segmentFare} {t.egp}
                    </span>
                    <span className="text-zinc-400">/ {t.perSeat}</span>
                  </div>
                )}
              </div>

              {/* Direction Selector (Outbound / Inbound) */}
              <div className="space-y-2 pb-4 border-b border-zinc-100">
                <span className="block text-xs font-bold text-zinc-600">
                  {t.directionSelectorLabel}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleDirectionSwitch('outbound')}
                    className={`min-h-[46px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-extrabold text-start transition-all cursor-pointer ${
                      directionMode === 'outbound'
                        ? 'bg-[#FACC15] border-[#EAB308] text-zinc-950 ring-2 ring-[#FACC15]/40'
                        : 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:border-zinc-500'
                    }`}
                  >
                    {t.directionOutboundBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDirectionSwitch('inbound')}
                    className={`min-h-[46px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-extrabold text-start transition-all cursor-pointer ${
                      directionMode === 'inbound'
                        ? 'bg-[#FACC15] border-[#EAB308] text-zinc-950 ring-2 ring-[#FACC15]/40'
                        : 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:border-zinc-500'
                    }`}
                  >
                    {t.directionInboundBtn}
                  </button>
                </div>
              </div>

              {/* Station Dropdowns Row */}
              <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-end">
                <div className="md:col-span-5">
                  <label
                    htmlFor="hero-origin-select"
                    className="block text-xs font-bold text-zinc-600 mb-1.5"
                  >
                    {t.originLabel}
                  </label>
                  <select
                    id="hero-origin-select"
                    value={originId}
                    onChange={(e) => handleOriginChange(e.target.value as StationId)}
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-zinc-300 bg-zinc-50 text-sm font-bold text-zinc-900 focus:outline-none focus:border-zinc-950 focus:bg-white"
                  >
                    {orderedStationsForDirection.map((st) => (
                      <option key={st.id} value={st.id}>
                        {language === 'ar' ? st.nameAr : st.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-1 flex justify-center">
                  <button
                    type="button"
                    onClick={handleSwapStations}
                    aria-label={t.swapStations}
                    title={t.swapStations}
                    className="min-h-[48px] w-full md:w-12 flex items-center justify-center rounded-xl border border-zinc-300 bg-zinc-100 hover:bg-[#FACC15] hover:border-[#EAB308] text-zinc-900 transition-colors cursor-pointer"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="md:col-span-5">
                  <label
                    htmlFor="hero-dest-select"
                    className="block text-xs font-bold text-zinc-600 mb-1.5"
                  >
                    {t.destinationLabel}
                  </label>
                  <select
                    id="hero-dest-select"
                    value={destinationId}
                    onChange={(e) => handleDestinationChange(e.target.value as StationId)}
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-zinc-300 bg-zinc-50 text-sm font-bold text-zinc-900 focus:outline-none focus:border-zinc-950 focus:bg-white"
                  >
                    {orderedStationsForDirection.map((st) => (
                      <option key={st.id} value={st.id}>
                        {language === 'ar' ? st.nameAr : st.nameEn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dates, Seats, Primary Search CTA Row */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className={tripType === 'round_trip' ? 'sm:col-span-3' : 'sm:col-span-5'}>
                  <label
                    htmlFor="hero-travel-date"
                    className="block text-xs font-bold text-zinc-600 mb-1.5"
                  >
                    {t.dateLabel}
                  </label>
                  <input
                    id="hero-travel-date"
                    type="date"
                    value={travelDate}
                    min={getLocalISODate(0)}
                    onChange={(e) => setTravelDate(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-zinc-300 bg-zinc-50 font-mono-num text-sm font-bold text-zinc-900 focus:outline-none focus:border-zinc-950 focus:bg-white"
                  />
                </div>

                {tripType === 'round_trip' && (
                  <div className="sm:col-span-3">
                    <label
                      htmlFor="hero-return-date"
                      className="block text-xs font-bold text-zinc-600 mb-1.5"
                    >
                      {t.returnDateLabel}
                    </label>
                    <input
                      id="hero-return-date"
                      type="date"
                      value={returnDate}
                      min={travelDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-zinc-300 bg-zinc-50 font-mono-num text-sm font-bold text-zinc-900 focus:outline-none focus:border-zinc-950 focus:bg-white"
                    />
                  </div>
                )}

                <div className={tripType === 'round_trip' ? 'sm:col-span-2' : 'sm:col-span-3'}>
                  <label
                    htmlFor="hero-seats-count"
                    className="block text-xs font-bold text-zinc-600 mb-1.5"
                  >
                    {t.passengersLabel}
                  </label>
                  <select
                    id="hero-seats-count"
                    value={passengersCount}
                    onChange={(e) => setPassengersCount(Number(e.target.value))}
                    className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-zinc-300 bg-zinc-50 font-mono-num text-sm font-bold text-zinc-900 focus:outline-none focus:border-zinc-950 focus:bg-white"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <button
                    type="submit"
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] active:scale-[0.98] text-zinc-950 font-extrabold text-sm sm:text-base whitespace-nowrap transition-all cursor-pointer shadow-xs"
                  >
                    <Search className="w-4 h-4 shrink-0" />
                    <span>{t.searchButton}</span>
                  </button>
                </div>
              </div>

              {searchError && (
                <p className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {searchError}
                </p>
              )}

              {/* Subtle Toggle for Local Voice / Text Assistant */}
              <div className="pt-2 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowVoiceHelper((v) => !v)}
                  className="inline-flex items-center gap-2 text-xs font-bold text-zinc-600 hover:text-zinc-950 transition-colors cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5 text-[#EAB308]" />
                  <span>{t.showVoiceHelperBtn}</span>
                  {showVoiceHelper ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
                {seatPriceDiffers && !isSameStation && (
                  <span className="text-xs font-bold text-amber-800">{t.premiumSeatsNote}</span>
                )}
              </div>

              {showVoiceHelper && (
                <div className="pt-2">
                  <VoiceTextAssistant onApplyParsed={handleApplyVoiceParsed} compact />
                </div>
              )}
            </form>
          </div>

          {/* Landing Page Content Sections */}
          <LandingSections
            originId={originId}
            destinationId={destinationId}
            onSelectPopularRoute={handleApplyPopular}
            onSelectStationOrigin={(stId) => {
              setOriginId(stId);
              setSearchError(null);
            }}
          />
        </div>
      )}

      {/* =====================================================================
          MULTI-STEP BOOKING WORKSPACE (STEPS 2, 3, 4)
          ===================================================================== */}
      {bookingStep !== 'home' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
          {/* Light-Mode Stepper Bar */}
          <div className="bg-white text-zinc-900 rounded-2xl p-4 sm:px-6 flex flex-wrap items-center justify-between gap-4 border border-zinc-200 shadow-xs">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {flowSteps.map((stepItem, idx) => {
                const isCurrent = stepItem.id === bookingStep;
                const isDone = idx < activeStepIndex;
                const canClick = isDone;

                return (
                  <React.Fragment key={stepItem.id}>
                    <button
                      type="button"
                      disabled={!canClick}
                      onClick={() => {
                        if (canClick) {
                          setBookingStep(stepItem.id);
                          scrollTopSmooth();
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold whitespace-nowrap transition-colors ${
                        isCurrent
                          ? 'bg-[#FACC15] text-zinc-950'
                          : isDone
                          ? 'text-zinc-900 hover:bg-yellow-50 cursor-pointer'
                          : 'text-zinc-400 cursor-default'
                      }`}
                    >
                      {stepItem.label}
                    </button>
                    {idx < flowSteps.length - 1 && (
                      <span aria-hidden="true" className="text-zinc-300 text-xs">
                        /
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setBookingStep('home');
                scrollTopSmooth();
              }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 text-xs font-bold text-zinc-800 whitespace-nowrap transition-colors cursor-pointer"
            >
              <BackArrow className="w-3.5 h-3.5 shrink-0" />
              <span>{t.backToSearchBtn}</span>
            </button>
          </div>

          {/* -----------------------------------------------------------------
              STEP 2: INLINE EXPANDABLE TRIP CARDS (ACCORDION)
              ----------------------------------------------------------------- */}
          {bookingStep === 'trips' && (
            <section className="max-w-4xl mx-auto space-y-6">
              {/* Route & Quick Date Bar */}
              <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-zinc-500">
                    <span>
                      {tripType === 'round_trip' ? t.outboundLegLabel : t.tripTypeOneWay}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{travelDate}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {matchingTrips.length} {t.tripsFoundSuffix}
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-950 mt-1">
                    {language === 'ar'
                      ? `${originStation.nameAr} ← ${destStation.nameAr}`
                      : `${originStation.nameEn} → ${destStation.nameEn}`}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDirectionSwitch('outbound')}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors ${
                      directionMode === 'outbound'
                        ? 'bg-[#FACC15] border-[#EAB308] text-zinc-950'
                        : 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    {language === 'ar' ? 'رحلات الذهاب (لشرم)' : 'Outbound (To Sharm)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDirectionSwitch('inbound')}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors ${
                      directionMode === 'inbound'
                        ? 'bg-[#FACC15] border-[#EAB308] text-zinc-950'
                        : 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    {language === 'ar' ? 'رحلات العودة (من شرم)' : 'Inbound (From Sharm)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTravelDate(getLocalISODate(0));
                      setSelectedSeats([]);
                      setSelectedTripId(null);
                      setExpandedTripId(null);
                    }}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                      travelDate === getLocalISODate(0)
                        ? 'bg-yellow-50 border-[#EAB308] text-zinc-950'
                        : 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    {t.showTodayTrips}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTravelDate(getLocalISODate(1));
                      setSelectedSeats([]);
                      setSelectedTripId(null);
                      setExpandedTripId(null);
                    }}
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                      travelDate === getLocalISODate(1)
                        ? 'bg-yellow-50 border-[#EAB308] text-zinc-950'
                        : 'bg-zinc-50 border-zinc-300 text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    {t.showTomorrowTrips}
                  </button>
                  <input
                    type="date"
                    value={travelDate}
                    min={getLocalISODate(0)}
                    onChange={(e) => {
                      setTravelDate(e.target.value);
                      setSelectedSeats([]);
                      setSelectedTripId(null);
                      setExpandedTripId(null);
                    }}
                    aria-label={t.dateLabel}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-zinc-300 bg-zinc-50 font-mono-num text-xs font-bold text-zinc-900"
                  />
                </div>
              </div>

              {syncError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-bold flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>{t.syncErrorBanner}</span>
                </div>
              )}

              {matchingTrips.length === 0 ? (
                <div className="bg-white border border-zinc-200 rounded-2xl shadow-xs p-10 text-center space-y-4">
                  <Bus className="w-10 h-10 text-zinc-400 mx-auto" />
                  <div>
                    <h2 className="text-base font-bold text-zinc-900">{t.noTripsTitle}</h2>
                    <p className="text-sm text-zinc-600 mt-1">
                      {travelDate === getLocalISODate(0) ? t.allTodayDepartedDesc : t.noTripsDesc}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {travelDate === getLocalISODate(0) ? (
                      <button
                        type="button"
                        onClick={() => {
                          setTravelDate(getLocalISODate(1));
                          setSelectedSeats([]);
                          setSelectedTripId(null);
                          setExpandedTripId(null);
                        }}
                        className="min-h-[42px] px-5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-zinc-950 text-sm font-extrabold transition-colors cursor-pointer"
                      >
                        {t.showTomorrowTrips}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setTravelDate(getLocalISODate(0));
                          setSelectedSeats([]);
                          setSelectedTripId(null);
                          setExpandedTripId(null);
                        }}
                        className="min-h-[42px] px-5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] text-zinc-950 text-sm font-extrabold transition-colors cursor-pointer"
                      >
                        {t.showTodayTrips}
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {matchingTrips.map((trip) => {
                    const effectiveOrigin =
                      trip.customStations &&
                      trip.customStations.length >= 2 &&
                      !trip.customStations.includes(originId)
                        ? trip.customStations[0]
                        : originId;
                    const effectiveDest =
                      trip.customStations &&
                      trip.customStations.length >= 2 &&
                      !trip.customStations.includes(destinationId)
                        ? trip.customStations[trip.customStations.length - 1]
                        : destinationId;

                    const effectiveOriginStation = getStationById(effectiveOrigin);
                    const effectiveDestStation = getStationById(effectiveDest);

                    const disabledSet = getDisabledSeatSet(trip.capacity, trip.disabledSeats);
                    const totalActiveSeats = 15 - disabledSet.size;
                    const occMap = getOccupiedSeatsForSegment(
                      trip.id,
                      effectiveOrigin,
                      effectiveDest,
                      trip
                    );
                    let bookedActiveCount = 0;
                    occMap.forEach((_b, seatNum) => {
                      if (!disabledSet.has(seatNum)) bookedActiveCount++;
                    });
                    const availableCount = Math.max(0, totalActiveSeats - bookedActiveCount);
                    const isLowSeats = availableCount > 0 && availableCount <= 4;

                    const fareBadgeText = getTripFareBadgeLabel(
                      trip,
                      effectiveOrigin,
                      effectiveDest
                    );
                    const departAt = getStationTimeForTrip(
                      trip.departureTime,
                      trip.direction,
                      effectiveOrigin
                    );
                    const arriveAt = getStationTimeForTrip(
                      trip.departureTime,
                      trip.direction,
                      effectiveDest
                    );
                    const tripDurationText = formatDuration(
                      getTravelDurationMinutes(effectiveOrigin, effectiveDest)
                    );
                    const msLeft = getMsUntilDeparture(
                      trip.date,
                      trip.departureTime,
                      trip.direction,
                      effectiveOrigin,
                      nowMs
                    );
                    const tripImmediateOnly = msLeft <= TWO_HOURS_MS;
                    const isExpanded = expandedTripId === trip.id;
                    const dynamicOriginId = getDynamicTripOrigin(trip);
                    const dynamicOriginStation = getStationById(dynamicOriginId);

                    const expandedFareSummary = isExpanded
                      ? getTotalBookingFare(effectiveOrigin, effectiveDest, selectedSeats, trip)
                      : null;

                    return (
                      <article
                        key={trip.id}
                        className={`bg-white rounded-2xl border shadow-sm transition-all duration-200 overflow-hidden ${
                          isExpanded
                            ? 'border-[#EAB308] ring-2 ring-[#FACC15]/35 shadow-md'
                            : 'border-zinc-200 hover:border-zinc-300 hover:shadow-md'
                        }`}
                      >
                        {/* Closed Card Header & Body */}
                        <div className="p-5 sm:p-6 space-y-4">
                          {/* Top Row: Trip Metadata & Golden Yellow Price Badge */}
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600">
                                <span className="font-mono-num font-extrabold text-zinc-950">
                                  {trip.code}
                                </span>
                                <span aria-hidden="true" className="text-zinc-300">
                                  ·
                                </span>
                                <span className="font-semibold">
                                  {getTripStatusLabel(trip.status, language)}
                                </span>
                                <span aria-hidden="true" className="text-zinc-300">
                                  ·
                                </span>
                                <span className="font-semibold text-zinc-700">
                                  {language === 'ar' ? trip.driverNameAr : trip.driverNameEn}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg border text-xs font-extrabold ${
                                    dynamicOriginId === 'mahalla'
                                      ? 'bg-orange-50 border-orange-300 text-orange-900'
                                      : 'bg-yellow-50 border-yellow-300 text-zinc-950'
                                  }`}
                                >
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  <span>
                                    {t.dynamicOriginPrefix}{' '}
                                    {language === 'ar'
                                      ? dynamicOriginStation.nameAr
                                      : dynamicOriginStation.nameEn}
                                  </span>
                                </span>
                                {trip.vehicleNumber > 1 && (
                                  <span className="px-2 py-0.5 rounded-md bg-yellow-100 border border-yellow-300 text-zinc-950 font-bold text-[11px]">
                                    {trip.vehicleLabel ||
                                      `${t.vehicleNumberBadge} ${trip.vehicleNumber}`}
                                  </span>
                                )}
                                {trip.isCustom && (
                                  <span className="px-2 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-950 font-bold text-[11px]">
                                    {trip.tripLabel || t.extraTripBadge}
                                  </span>
                                )}
                              </div>

                              {trip.customStations && trip.customStations.length >= 2 && (
                                <p className="text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 inline-block">
                                  {t.customStationsBadge}:{' '}
                                  {trip.customStations
                                    .map((stId) =>
                                      language === 'ar'
                                        ? getStationById(stId).nameAr
                                        : getStationById(stId).nameEn
                                    )
                                    .join(' ← ')}
                                </p>
                              )}
                            </div>

                            {/* Golden Yellow Price Badge */}
                            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FACC15] text-zinc-950 font-mono-num text-sm sm:text-base font-extrabold shrink-0 shadow-2xs">
                              <span>{fareBadgeText}</span>
                            </div>
                          </div>

                          {/* Middle Row: Clear Departure Time (Clock Icon) + Approximate Duration + Origin & Destination */}
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center py-4 border-y border-zinc-100">
                            <div className="sm:col-span-5 flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-yellow-50 border border-yellow-200 flex items-center justify-center shrink-0">
                                <Clock className="w-5 h-5 text-[#EAB308]" />
                              </div>
                              <div>
                                <div className="font-mono-num text-lg sm:text-xl font-extrabold text-zinc-950 leading-tight">
                                  {formatTime12h(departAt, language)}
                                </div>
                                <div className="text-xs sm:text-sm font-bold text-zinc-700 mt-0.5 flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 text-[#EAB308] shrink-0" />
                                  <span>
                                    {language === 'ar'
                                      ? effectiveOriginStation.nameAr
                                      : effectiveOriginStation.nameEn}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="sm:col-span-2 flex sm:flex-col items-center justify-center gap-1.5 text-center">
                              <span className="font-mono-num text-xs font-bold text-zinc-600 bg-zinc-100 px-2.5 py-1 rounded-lg whitespace-nowrap">
                                {tripDurationText}
                              </span>
                            </div>

                            <div className="sm:col-span-5 sm:text-end">
                              <div className="font-mono-num text-base sm:text-lg font-extrabold text-zinc-900 leading-tight">
                                {formatTime12h(arriveAt, language)}
                              </div>
                              <div className="text-xs sm:text-sm font-bold text-zinc-700 mt-0.5 sm:justify-end flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                                <span>
                                  {language === 'ar'
                                    ? effectiveDestStation.nameAr
                                    : effectiveDestStation.nameEn}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Dynamic Origin Notice when currently departing from El-Mahalla */}
                          {trip.direction === 'southbound' && dynamicOriginId === 'mahalla' && (
                            <p className="text-xs font-bold text-orange-900 bg-orange-50 border border-orange-200 rounded-xl px-3.5 py-2 leading-relaxed">
                              {t.dynamicOriginMahallaNote}
                            </p>
                          )}

                          {/* Smart Station Timing Callout for Intermediate Boarding Stops */}
                          {effectiveOrigin !==
                            (trip.direction === 'northbound' ? 'sharm_el_sheikh' : 'samanoud') && (
                            <p className="text-xs font-bold text-zinc-900 bg-yellow-50 border border-yellow-200 rounded-xl px-3.5 py-2 leading-relaxed">
                              {formatStationPickupNotice(
                                trip.departureTime,
                                trip.direction,
                                effectiveOrigin,
                                language
                              )}
                            </p>
                          )}

                          {/* Bottom Row: Available Seats Counter (Green or Orange) + Wide Golden Yellow Expand Button */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold ${
                                  availableCount === 0
                                    ? 'bg-red-50 border-red-200 text-red-700'
                                    : isLowSeats
                                    ? 'bg-orange-50 border-orange-200 text-orange-700'
                                    : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                }`}
                              >
                                <Users className="w-3.5 h-3.5 shrink-0" />
                                <span className="font-mono-num">
                                  {formatAvailableSeatsCount(availableCount)}
                                </span>
                              </span>

                              <span className="text-[11px] font-bold text-zinc-500">
                                {tripImmediateOnly ? t.immediatePayBadge : t.holdAllowedBadge}
                              </span>
                            </div>

                            <button
                              type="button"
                              disabled={availableCount === 0 && !isExpanded}
                              aria-expanded={isExpanded}
                              onClick={() => handleToggleExpandTrip(trip.id)}
                              className={`w-full sm:w-auto sm:min-w-[200px] min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-extrabold whitespace-nowrap transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                isExpanded
                                  ? 'bg-zinc-100 hover:bg-zinc-200 border border-zinc-300 text-zinc-900'
                                  : 'bg-[#FACC15] hover:bg-[#EAB308] text-zinc-950 shadow-xs'
                              }`}
                            >
                              <span>
                                {isExpanded ? t.closeSeatMapBtn : t.selectSeatsBtn}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 shrink-0" />
                              ) : (
                                <ChevronDown className="w-4 h-4 shrink-0" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Inline Expandable Seat Selection Area (Smooth Accordion) */}
                        <div
                          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                            isExpanded
                              ? 'grid-rows-[1fr] opacity-100'
                              : 'grid-rows-[0fr] opacity-0'
                          }`}
                        >
                          <div className="overflow-hidden">
                            {isExpanded && (
                              <div className="border-t border-zinc-200 bg-zinc-50/70 p-5 sm:p-6 space-y-5">
                                {/* Accordion Subheader */}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <h2 className="text-base sm:text-lg font-extrabold text-zinc-950">
                                      {t.seatMapTitle}
                                    </h2>
                                    <p className="text-xs text-zinc-600">{t.seatMapHint}</p>
                                  </div>
                                  <span className="font-mono-num text-xs font-bold text-zinc-700 bg-white border border-zinc-200 px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5">
                                    {isSyncing && (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EAB308]" />
                                    )}
                                    <span>{trip.vehiclePlate}</span>
                                  </span>
                                </div>

                                {tripImmediateOnly && (
                                  <div
                                    role="alert"
                                    className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5"
                                  >
                                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                    <p className="text-xs font-bold leading-relaxed">
                                      {t.immediatePaymentNotice}
                                    </p>
                                  </div>
                                )}

                                {trip.customStations && trip.customStations.length >= 2 && (
                                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-2.5">
                                    <p className="text-xs font-bold text-amber-950">
                                      {t.customStationChangeHint}
                                    </p>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                      <div>
                                        <label
                                          htmlFor={`inline-orig-${trip.id}`}
                                          className="block text-[11px] font-bold text-zinc-700 mb-1"
                                        >
                                          {t.originLabel}
                                        </label>
                                        <select
                                          id={`inline-orig-${trip.id}`}
                                          value={originId}
                                          onChange={(e) => {
                                            const nextOrig = e.target.value as StationId;
                                            setOriginId(nextOrig);
                                            const allowed = trip.customStations!;
                                            if (
                                              allowed.indexOf(nextOrig) >=
                                              allowed.indexOf(destinationId)
                                            ) {
                                              const nextIdx = Math.min(
                                                allowed.length - 1,
                                                allowed.indexOf(nextOrig) + 1
                                              );
                                              setDestinationId(allowed[nextIdx]);
                                            }
                                            setSelectedSeats([]);
                                          }}
                                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-bold text-zinc-900"
                                        >
                                          {trip.customStations.slice(0, -1).map((stId) => {
                                            const st = getStationById(stId);
                                            return (
                                              <option key={st.id} value={st.id}>
                                                {language === 'ar' ? st.nameAr : st.nameEn}
                                              </option>
                                            );
                                          })}
                                        </select>
                                      </div>
                                      <div>
                                        <label
                                          htmlFor={`inline-dest-${trip.id}`}
                                          className="block text-[11px] font-bold text-zinc-700 mb-1"
                                        >
                                          {t.destinationLabel}
                                        </label>
                                        <select
                                          id={`inline-dest-${trip.id}`}
                                          value={destinationId}
                                          onChange={(e) => {
                                            setDestinationId(e.target.value as StationId);
                                            setSelectedSeats([]);
                                          }}
                                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-bold text-zinc-900"
                                        >
                                          {trip.customStations
                                            .filter(
                                              (stId) =>
                                                trip.customStations!.indexOf(stId) >
                                                trip.customStations!.indexOf(originId)
                                            )
                                            .map((stId) => {
                                              const st = getStationById(stId);
                                              return (
                                                <option key={st.id} value={st.id}>
                                                  {language === 'ar' ? st.nameAr : st.nameEn}
                                                </option>
                                              );
                                            })}
                                        </select>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {/* Actual Toyota HiAce Cabin Seat Map (13 / 14 / 15 Seats) */}
                                <HiAceSeatMap
                                  embedded
                                  selectedSeats={selectedSeats}
                                  occupiedMap={occMap}
                                  onToggleSeat={(seatNum) => handleToggleSeat(seatNum, trip)}
                                  capacity={trip.capacity}
                                  disabledSeats={trip.disabledSeats}
                                  getSeatPrice={(seatNum) =>
                                    getEffectiveSeatFare(effectiveOrigin, effectiveDest, seatNum, trip)
                                  }
                                  maxSelectable={15}
                                />

                                {/* Inline Booking Summary Bar when >= 1 seat selected */}
                                {selectedSeats.length > 0 && expandedFareSummary && (
                                  <div className="bg-white border-2 border-[#FACC15] rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div className="space-y-2">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-xs font-bold text-zinc-600">
                                          {t.selectedSeatsLabel}:
                                        </span>
                                        {expandedFareSummary.perSeatFares.map(({ seat, fare }) => (
                                          <button
                                            key={seat}
                                            type="button"
                                            onClick={() => handleToggleSeat(seat, trip)}
                                            className="font-mono-num px-2.5 py-1 rounded-lg bg-yellow-100 hover:bg-yellow-200 border border-[#EAB308]/50 text-zinc-950 text-xs font-extrabold transition-colors cursor-pointer"
                                          >
                                            #{seat} ({fare} {t.egp}) ×
                                          </button>
                                        ))}
                                      </div>
                                      <div className="flex items-baseline gap-2">
                                        <span className="text-xs font-bold text-zinc-600">
                                          {t.totalPriceLabel}:
                                        </span>
                                        <span className="font-mono-num text-xl font-extrabold text-zinc-950">
                                          {expandedFareSummary.total} {t.egp}
                                        </span>
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => handleProceedFromInlineSeats(trip)}
                                      className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] active:scale-[0.98] text-zinc-950 text-sm font-extrabold whitespace-nowrap transition-all cursor-pointer shadow-xs"
                                    >
                                      <span>{t.proceedDetailsBtn}</span>
                                      <ForwardArrow className="w-4 h-4 shrink-0" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* -----------------------------------------------------------------
              STEP 3: 15-SEAT TOYOTA HIACE MAP & PASSENGER DETAILS
              ----------------------------------------------------------------- */}
          {bookingStep === 'seats' && activeTrip && (
            <section className="space-y-6">
              {/* Selected Trip Header & Custom Station Restrictions if configured */}
              <div className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 font-semibold">
                      <span className="font-mono-num font-extrabold text-zinc-950">
                        {activeTrip.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{activeTrip.date}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        {formatTime12h(
                          getStationTimeForTrip(
                            activeTrip.departureTime,
                            activeTrip.direction,
                            originId
                          ),
                          language
                        )}
                      </span>
                      {activeTrip.vehicleLabel && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-zinc-800 font-bold">
                            {activeTrip.vehicleLabel}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>
                        {language === 'ar' ? activeTrip.driverNameAr : activeTrip.driverNameEn}
                      </span>
                    </div>
                    <h1 className="text-xl font-extrabold text-zinc-950">
                      {language === 'ar'
                        ? `${originStation.nameAr} ← ${destStation.nameAr}`
                        : `${originStation.nameEn} → ${destStation.nameEn}`}
                    </h1>
                    {originId !==
                      (activeTrip.direction === 'northbound' ? 'sharm_el_sheikh' : 'samanoud') && (
                      <p className="text-xs font-bold text-zinc-950 bg-yellow-50 border border-yellow-200 rounded-lg px-2.5 py-1.5 inline-block mt-1">
                        {formatStationPickupNotice(
                          activeTrip.departureTime,
                          activeTrip.direction,
                          originId,
                          language
                        )}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setBookingStep('trips');
                      scrollTopSmooth();
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-zinc-300 hover:bg-zinc-100 text-xs font-bold text-zinc-800 whitespace-nowrap cursor-pointer"
                  >
                    <BackArrow className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.backToTripsBtn}</span>
                  </button>
                </div>

                {activeTrip.customStations && activeTrip.customStations.length >= 2 && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                    <p className="text-xs font-bold text-amber-950">{t.customStationChangeHint}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="restricted-origin-select"
                          className="block text-[11px] font-bold text-zinc-700 mb-1"
                        >
                          {t.originLabel}
                        </label>
                        <select
                          id="restricted-origin-select"
                          value={originId}
                          onChange={(e) => {
                            const nextOrig = e.target.value as StationId;
                            setOriginId(nextOrig);
                            const allowed = activeTrip.customStations!;
                            if (allowed.indexOf(nextOrig) >= allowed.indexOf(destinationId)) {
                              const nextIdx = Math.min(
                                allowed.length - 1,
                                allowed.indexOf(nextOrig) + 1
                              );
                              setDestinationId(allowed[nextIdx]);
                            }
                            setSelectedSeats([]);
                          }}
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-bold text-zinc-900"
                        >
                          {activeTrip.customStations.slice(0, -1).map((stId) => {
                            const st = getStationById(stId);
                            return (
                              <option key={st.id} value={st.id}>
                                {language === 'ar' ? st.nameAr : st.nameEn}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="restricted-dest-select"
                          className="block text-[11px] font-bold text-zinc-700 mb-1"
                        >
                          {t.destinationLabel}
                        </label>
                        <select
                          id="restricted-dest-select"
                          value={destinationId}
                          onChange={(e) => {
                            setDestinationId(e.target.value as StationId);
                            setSelectedSeats([]);
                          }}
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-xs font-bold text-zinc-900"
                        >
                          {activeTrip.customStations
                            .filter(
                              (stId) =>
                                activeTrip.customStations!.indexOf(stId) >
                                activeTrip.customStations!.indexOf(originId)
                            )
                            .map((stId) => {
                              const st = getStationById(stId);
                              return (
                                <option key={st.id} value={st.id}>
                                  {language === 'ar' ? st.nameAr : st.nameEn}
                                </option>
                              );
                            })}
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Toyota HiAce Seat Map (15 / 14 / 13 Seats + Custom Seat Prices) */}
                <div className="lg:col-span-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-extrabold text-zinc-950">{t.seatMapTitle}</h2>
                      <p className="text-xs text-zinc-600">
                        {t.seatMapHint.replace('{count}', String(passengersCount))}
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-zinc-700 bg-white border border-zinc-200 px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5">
                      {isSyncing && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EAB308]" />}
                      <span>{activeTrip.vehiclePlate}</span>
                    </span>
                  </div>

                  {syncError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-bold flex items-center gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{t.syncErrorBanner}</span>
                    </div>
                  )}

                  <HiAceSeatMap
                    selectedSeats={selectedSeats}
                    occupiedMap={occupiedForActiveTrip}
                    onToggleSeat={handleToggleSeat}
                    capacity={activeTrip.capacity}
                    disabledSeats={activeTrip.disabledSeats}
                    getSeatPrice={(seatNum) =>
                      getEffectiveSeatFare(originId, destinationId, seatNum, activeTrip)
                    }
                    maxSelectable={15}
                  />
                </div>

                {/* Passenger Details Form */}
                <div className="lg:col-span-6 bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6">
                  <h2 className="text-lg font-extrabold text-zinc-950 mb-4">
                    {t.bookingFormTitle}
                  </h2>

                  {/* Selected Seats Summary Box */}
                  <div className="mb-5 p-4 rounded-xl bg-zinc-50 border border-zinc-200">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-bold text-zinc-600">
                        {t.selectedSeatsLabel}
                      </span>
                      <span className="font-mono-num text-sm font-extrabold text-zinc-950">
                        {selectedSeats.length > 0
                          ? `${fareSummary.total} ${t.egp}`
                          : `${segmentFare} ${t.egp} / ${t.perSeat}`}
                      </span>
                    </div>
                    {seatPriceDiffers && (
                      <p className="text-[11px] font-bold text-amber-800 mb-2">
                        {t.premiumSeatsNote}
                      </p>
                    )}
                    {selectedSeats.length === 0 ? (
                      <p className="text-xs font-semibold text-zinc-500">{t.noSeatsSelected}</p>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        {fareSummary.perSeatFares.map(({ seat, fare }) => (
                          <button
                            key={seat}
                            type="button"
                            onClick={() => handleToggleSeat(seat)}
                            className="font-mono-num px-3 py-1 rounded-lg bg-[#FACC15] text-zinc-950 text-xs font-extrabold hover:bg-[#EAB308] transition-colors cursor-pointer"
                          >
                            #{seat} · {fare} {t.egp} ×
                          </button>
                        ))}
                      </div>
                    )}
                    {formErrors.seats && (
                      <p className="mt-2 text-xs font-bold text-red-600">{formErrors.seats}</p>
                    )}
                  </div>

                  {requiresImmediatePayment && (
                    <div
                      role="alert"
                      className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5"
                    >
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-xs sm:text-sm font-bold leading-relaxed">
                        {t.immediatePaymentNotice}
                      </p>
                    </div>
                  )}

                  <form onSubmit={handleProceedToCheckout} className="space-y-4">
                    <div>
                      <label
                        htmlFor="passenger-name"
                        className="block text-xs font-bold text-zinc-700 mb-1.5"
                      >
                        {t.passengerNameLabel}
                      </label>
                      <input
                        id="passenger-name"
                        type="text"
                        value={passengerName}
                        onChange={(e) => {
                          setPassengerName(e.target.value);
                          setFormErrors((p) => ({ ...p, name: undefined }));
                        }}
                        placeholder={t.passengerNamePlaceholder}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-zinc-300 bg-zinc-50 text-sm font-semibold text-zinc-900 focus:outline-none focus:border-zinc-950 focus:bg-white"
                      />
                      {formErrors.name && (
                        <p className="mt-1 text-xs font-bold text-red-600">{formErrors.name}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="passenger-phone"
                        className="block text-xs font-bold text-zinc-700 mb-1.5"
                      >
                        {t.passengerPhoneLabel}
                      </label>
                      <input
                        id="passenger-phone"
                        type="tel"
                        inputMode="tel"
                        value={passengerPhone}
                        onChange={(e) => {
                          setPassengerPhone(e.target.value);
                          setFormErrors((p) => ({ ...p, phone: undefined }));
                        }}
                        placeholder={t.passengerPhonePlaceholder}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-zinc-300 bg-zinc-50 font-mono-num text-sm font-bold text-zinc-900 focus:outline-none focus:border-zinc-950 focus:bg-white"
                      />
                      {formErrors.phone && (
                        <p className="mt-1 text-xs font-bold text-red-600">{formErrors.phone}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="booking-notes"
                        className="block text-xs font-bold text-zinc-700 mb-1.5"
                      >
                        {t.notesLabel}
                      </label>
                      <input
                        id="booking-notes"
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={t.notesPlaceholder}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-zinc-300 bg-zinc-50 text-sm text-zinc-900 focus:outline-none focus:border-zinc-950 focus:bg-white"
                      />
                    </div>

                    <div className="pt-4 border-t border-zinc-200 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <span className="block text-xs text-zinc-500">{t.totalPriceLabel}</span>
                        <span className="font-mono-num text-2xl font-extrabold text-zinc-950">
                          {fareSummary.total} {t.egp}
                        </span>
                      </div>

                      <button
                        type="submit"
                        disabled={isActiveTripDeparted}
                        className="min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] active:scale-[0.98] disabled:opacity-50 text-zinc-950 font-extrabold text-sm whitespace-nowrap transition-all cursor-pointer"
                      >
                        <span>{t.continueToCheckoutBtn}</span>
                        <ForwardArrow className="w-4 h-4 shrink-0" />
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </section>
          )}

          {/* -----------------------------------------------------------------
              STEP 4: CHECKOUT & PAYMENT SUMMARY PAGE
              ----------------------------------------------------------------- */}
          {bookingStep === 'checkout' && activeTrip && (
            <section className="max-w-4xl mx-auto space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-zinc-950">
                    {t.checkoutTitle}
                  </h1>
                  <p className="text-sm text-zinc-600 mt-1">{t.checkoutSubtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setBookingStep('seats');
                    scrollTopSmooth();
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-zinc-300 hover:bg-zinc-100 text-xs font-bold text-zinc-800 whitespace-nowrap cursor-pointer"
                >
                  <BackArrow className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.backToSeatsBtn}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Payment Options & Method */}
                <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-5">
                  {requiresImmediatePayment && (
                    <div
                      role="alert"
                      className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5"
                    >
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <p className="text-xs sm:text-sm font-bold leading-relaxed">
                        {t.immediatePaymentNotice}
                      </p>
                    </div>
                  )}

                  <div>
                    <span className="block text-xs font-bold text-zinc-700 mb-2.5">
                      {t.bookingModeLabel}
                    </span>
                    <div className="space-y-2.5">
                      {/* Mandatory Option 1: 50% Deposit Immediate Payment */}
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentTier('deposit_50');
                          setPaymentOptionError(null);
                        }}
                        className={`w-full text-start px-4 py-3.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          paymentTier === 'deposit_50'
                            ? 'bg-yellow-50 border-[#EAB308] text-zinc-950 ring-2 ring-[#FACC15]'
                            : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-zinc-400'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <CreditCard className="w-4 h-4 shrink-0" />
                          <span>{t.paymentOptionDeposit50}</span>
                        </span>
                        <span className="font-mono-num shrink-0">
                          {fareSummary.total / 2} {t.egp}
                        </span>
                      </button>

                      {/* Mandatory Option 2: 100% Full Payment */}
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentTier('full_100');
                          setPaymentOptionError(null);
                        }}
                        className={`w-full text-start px-4 py-3.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          paymentTier === 'full_100'
                            ? 'bg-yellow-50 border-[#EAB308] text-zinc-950 ring-2 ring-[#FACC15]'
                            : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-zinc-400'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{t.paymentOptionFull100}</span>
                        </span>
                        <span className="font-mono-num shrink-0">
                          {fareSummary.total} {t.egp}
                        </span>
                      </button>
                    </div>

                    {paymentOptionError && (
                      <p className="mt-2 text-xs font-bold text-red-600">{paymentOptionError}</p>
                    )}
                    {!paymentTier && !paymentOptionError && (
                      <p className="mt-2 text-xs font-semibold text-zinc-500">
                        {t.selectPaymentOptionRequired}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-payment-method"
                      className="block text-xs font-bold text-zinc-700 mb-1.5"
                    >
                      {t.paymentMethodLabel}
                    </label>
                    <select
                      id="checkout-payment-method"
                      value={paymentMethod === 'card' ? 'card' : 'vodafone_cash'}
                      onChange={(e) => {
                        setPaymentMethod(e.target.value as PaymentMethod);
                        setPaymobError(null);
                      }}
                      className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-zinc-300 bg-zinc-50 text-sm font-semibold text-zinc-900 focus:outline-none focus:border-zinc-950 focus:bg-white"
                    >
                      <option value="card">{getPaymentLabel('card', language)}</option>
                      <option value="vodafone_cash">
                        {getPaymentLabel('vodafone_cash', language)}
                      </option>
                    </select>
                  </div>

                  {paymentMethod !== 'card' && (
                    <div>
                      <label
                        htmlFor="paymob-wallet-phone"
                        className="block text-xs font-bold text-zinc-700 mb-1.5"
                      >
                        {t.paymobWalletPhoneLabel}
                      </label>
                      <input
                        id="paymob-wallet-phone"
                        type="tel"
                        inputMode="tel"
                        value={walletPhone}
                        onChange={(e) => {
                          setWalletPhone(e.target.value);
                          setPaymobError(null);
                        }}
                        placeholder="01012345678"
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-zinc-300 bg-zinc-50 font-mono-num text-sm font-bold text-zinc-900 focus:outline-none focus:border-zinc-950 focus:bg-white"
                      />
                      <p className="mt-1 text-[11px] text-zinc-500">{t.paymobWalletPhoneHint}</p>
                    </div>
                  )}

                  {paymobError && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700"
                    >
                      {paymobError}
                    </div>
                  )}

                  <div className="pt-2 flex flex-col gap-2.5">
                    <button
                      type="button"
                      disabled={isActiveTripDeparted || isSubmitting || !paymentTier}
                      onClick={handleSubmitFinalCheckout}
                      className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#FACC15] hover:bg-[#EAB308] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-zinc-950 font-extrabold text-sm sm:text-base transition-all cursor-pointer"
                    >
                      {isSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                      ) : (
                        <CreditCard className="w-4 h-4 shrink-0" />
                      )}
                      <span>{t.paymobPayBtn}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => {
                        setBookingStep('seats');
                        showToast(t.paymentCancelledToast);
                      }}
                      className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-zinc-300 hover:bg-zinc-100 text-xs font-bold text-zinc-700 cursor-pointer"
                    >
                      {t.paymentCancelAction}
                    </button>
                  </div>
                </div>

                {/* Right: Light-Mode Itinerary & Fare Breakdown Summary Card */}
                <aside className="lg:col-span-5 bg-white text-zinc-950 rounded-2xl p-5 sm:p-6 space-y-5 border-2 border-[#FACC15] shadow-sm">
                  <div className="pb-4 border-b border-zinc-200 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                      <span className="font-mono-num px-2.5 py-0.5 rounded-md bg-[#FACC15] text-zinc-950 font-extrabold">
                        {activeTrip.code}
                      </span>
                      <span className="font-mono-num font-bold text-zinc-700">
                        {activeTrip.date}
                      </span>
                    </div>
                    <h2 className="text-lg font-extrabold text-zinc-950 pt-1">
                      {language === 'ar'
                        ? `${originStation.nameAr} ← ${destStation.nameAr}`
                        : `${originStation.nameEn} → ${destStation.nameEn}`}
                    </h2>
                    <p className="text-xs font-bold text-zinc-600 font-mono-num">
                      {formatStationPickupNotice(
                        activeTrip.departureTime,
                        activeTrip.direction,
                        originId,
                        language
                      )}
                    </p>
                  </div>

                  <div className="space-y-3 text-xs sm:text-sm">
                    <div className="flex justify-between gap-3">
                      <span className="text-zinc-500 font-semibold">{t.passengerNameLabel}</span>
                      <span className="font-bold text-zinc-950">{passengerName}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-zinc-500 font-semibold">{t.passengerPhoneLabel}</span>
                      <span className="font-mono-num font-bold text-zinc-950">
                        {passengerPhone}
                      </span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-zinc-500 font-semibold">{t.selectedSeatsLabel}</span>
                      <span className="font-mono-num font-extrabold text-zinc-950 bg-yellow-100 px-2 py-0.5 rounded-md">
                        {selectedSeats.map((s) => `#${s}`).join(' · ')}
                      </span>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-200 space-y-2 text-xs">
                    {fareSummary.perSeatFares.map(({ seat, fare }) => (
                      <div key={seat} className="flex justify-between text-zinc-700">
                        <span className="font-mono-num font-semibold">
                          {t.seatNumberPrefix} #{seat}
                        </span>
                        <span className="font-mono-num font-bold text-zinc-950">
                          {fare} {t.egp}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-xl bg-yellow-50 border border-yellow-200 space-y-2">
                    <div className="flex items-baseline justify-between text-xs text-zinc-600">
                      <span className="font-semibold">{t.totalPriceLabel}</span>
                      <span className="font-mono-num text-sm font-bold text-zinc-950">
                        {fareSummary.total} {t.egp}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm font-extrabold text-zinc-900">{t.dueNowLabel}</span>
                      <span className="font-mono-num text-2xl font-extrabold text-zinc-950">
                        {dueNowAmount} {t.egp}
                      </span>
                    </div>
                    {remainingAmount > 0 && dueNowAmount > 0 && (
                      <div className="flex items-baseline justify-between text-xs text-zinc-600">
                        <span>{t.remainingAmountLabel}</span>
                        <span className="font-mono-num font-bold text-zinc-900">
                          {remainingAmount} {t.egp}
                        </span>
                      </div>
                    )}
                  </div>
                </aside>
              </div>
            </section>
          )}
        </div>
      )}

      {paymobSession && (
        <PaymobCheckoutModal
          session={paymobSession}
          amountEgp={dueNowAmount}
          walletPhone={paymentMethod !== 'card' ? walletPhone : undefined}
          onPaymentVerified={async () => {
            await finalizeSupabaseBookingAfterPaymob();
          }}
          onCancel={() => {
            setPaymobSession(null);
            showToast(t.paymentCancelledToast);
          }}
        />
      )}

      {confirmedModal && confirmedModal.bookings.length > 0 && (
        <TicketConfirmationModal
          booking={confirmedModal.bookings[0]}
          bookings={confirmedModal.bookings}
          trip={trips.find((tr) => tr.id === confirmedModal.tripId)}
          onClose={() => {
            setConfirmedModal(null);
            setBookingStep('home');
            scrollTopSmooth();
          }}
          onBookReturnLeg={
            confirmedModal.wasRoundTripOutbound ? handleStartReturnLeg : undefined
          }
          onViewMyBookings={() => {
            setConfirmedModal(null);
            setActiveView('my_bookings');
          }}
        />
      )}
    </div>
  );
};
