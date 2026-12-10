import { supabase } from './supabase';
import {
  formatArabicTripTimeLabel,
  getEffectiveSeatPrice,
  getPresetTripsForDirection,
  getStationIndexByName,
  getTripMinutesFromMidnight,
  getTripTemporalStatus,
  inferDirectionFromStations,
} from './busConfig';
import type {
  BookingRecord,
  TripDirection,
  VehicleConfig,
} from './booking';

export interface CustomerTripOption {
  tripTime: string;
  label: string;
  direction: TripDirection;
  vehicleNumber: number;
  vehicleLabel: string;
  isLocked: boolean;
  isEnded: boolean;
  isPassed: boolean;
  isEnRoute: boolean;
  bookedSeats: number[];
  disabledSeats: number[];
  basePrice: number | null;
  seatPrices: Record<string, number>;
  routeFrom?: string;
  routeTo?: string;
  allowedBoardingStations?: string[] | null;
  allowedDropoffStations?: string[] | null;
}

export interface CreateCustomerBookingParams {
  travelDate: string;
  tripTime: string;
  direction: TripDirection;
  vehicleNumber: number;
  seatNumbers: number[];
  passengerName: string;
  phone: string;
  nationalId: string;
  fromStation: string;
  toStation: string;
  paymentMethod: 'pay_on_board' | 'vodafone_cash' | 'instapay';
  policeDiscount: boolean;
  basePrice?: number | null;
  seatPrices?: Record<string, number>;
}

export async function fetchCustomerTripsForDate(
  travelDate: string,
  direction: TripDirection
): Promise<CustomerTripOption[]> {
  const presets = getPresetTripsForDirection(direction);
  const now = new Date();

  const [bookingsRes, configsRes] = await Promise.all([
    supabase
      .from('bookings')
      .select('id, travel_date, trip_time, direction, vehicle_number, seat_number, status, payment_status, booking_source, passenger_name, from_station, to_station')
      .eq('travel_date', travelDate),
    supabase
      .from('trip_configs')
      .select('*')
      .eq('travel_date', travelDate),
  ]);

  const bookingsRows = (bookingsRes.data ?? []) as Record<string, unknown>[];
  const configRows = (configsRes.data ?? []) as Record<string, unknown>[];

  const configsByTime = new Map<string, VehicleConfig[]>();
  configRows.forEach((row) => {
    const rowDir = String(row.direction ?? '').toLowerCase();
    const inferredDir =
      rowDir === 'inbound' || rowDir === 'outbound'
        ? (rowDir as TripDirection)
        : inferDirectionFromStations(
            String(row.route_from ?? ''),
            String(row.route_to ?? '')
          );
    if (inferredDir !== direction) return;

    const tTime = String(row.trip_time ?? '').slice(0, 5);
    if (!tTime) return;

    const disabled = Array.isArray(row.disabled_seats)
      ? (row.disabled_seats as unknown[]).map(Number).filter((n) => !isNaN(n))
      : [];

    const cfg: VehicleConfig = {
      vehicleNumber: Number(row.vehicle_number ?? 1),
      direction,
      label: String(row.vehicle_label ?? 'السيارة الأساسية'),
      capacity: (Number(row.capacity ?? 15) as 15 | 14 | 13) || 15,
      disabledSeats: disabled,
      isLocked: Boolean(row.is_locked),
      isEnded: Boolean(row.is_ended),
      isCustom: Boolean(row.is_custom),
      tripLabel: row.trip_label ? String(row.trip_label) : undefined,
      routeFrom: row.route_from ? String(row.route_from) : undefined,
      routeTo: row.route_to ? String(row.route_to) : undefined,
      basePrice:
        row.base_price !== undefined && row.base_price !== null
          ? Number(row.base_price)
          : null,
      seatPrices:
        row.seat_prices && typeof row.seat_prices === 'object'
          ? (row.seat_prices as Record<string, number>)
          : {},
      allowedBoardingStations: Array.isArray(row.allowed_boarding_stations)
        ? (row.allowed_boarding_stations as unknown[]).map(String)
        : null,
      allowedDropoffStations: Array.isArray(row.allowed_dropoff_stations)
        ? (row.allowed_dropoff_stations as unknown[]).map(String)
        : null,
    };

    const existing = configsByTime.get(tTime) ?? [];
    existing.push(cfg);
    configsByTime.set(tTime, existing);
  });

  const timesSet = new Set<string>(presets.map((p) => p.time));
  configsByTime.forEach((_, t) => timesSet.add(t));

  const bookedByKey = new Map<string, Set<number>>();
  const blockedByKey = new Map<string, Set<number>>();

  bookingsRows.forEach((raw) => {
    const rawDir = String(raw.direction ?? '').toLowerCase();
    const rowDir: TripDirection =
      rawDir === 'inbound' || rawDir === 'outbound'
        ? (rawDir as TripDirection)
        : inferDirectionFromStations(
            String(raw.from_station ?? 'سمنود'),
            String(raw.to_station ?? 'شرم الشيخ')
          );
    if (rowDir !== direction) return;

    const statusStr = String(raw.payment_status ?? raw.status ?? '').toLowerCase();
    if (statusStr === 'cancelled' || statusStr === 'canceled' || statusStr === 'expired') {
      return;
    }

    const tTime = String(raw.trip_time ?? presets[0]?.time ?? '16:00').slice(0, 5);
    const vNum = Number(raw.vehicle_number ?? 1);
    const seat = Number(raw.seat_number ?? 0);
    if (!seat) return;

    const key = `${tTime}__${vNum}`;
    const isBlocked =
      String(raw.booking_source ?? '') === 'admin_capacity_block' ||
      statusStr === 'blocked' ||
      statusStr === 'capacity_blocked';

    if (isBlocked) {
      if (!blockedByKey.has(key)) blockedByKey.set(key, new Set());
      blockedByKey.get(key)!.add(seat);
    } else {
      if (!bookedByKey.has(key)) bookedByKey.set(key, new Set());
      bookedByKey.get(key)!.add(seat);
    }
  });

  const options: CustomerTripOption[] = [];

  Array.from(timesSet)
    .sort((a, b) => getTripMinutesFromMidnight(a) - getTripMinutesFromMidnight(b))
    .forEach((tTime) => {
      const vehicles = configsByTime.get(tTime) ?? [
        {
          vehicleNumber: 1,
          direction,
          label: 'السيارة الأساسية',
          capacity: 15,
          disabledSeats: [],
        },
      ];

      vehicles.forEach((v) => {
        const key = `${tTime}__${v.vehicleNumber}`;
        const bookedSet = bookedByKey.get(key) ?? new Set<number>();
        const blockedSet = new Set<number>([
          ...(v.disabledSeats ?? []),
          ...(blockedByKey.get(key) ?? []),
        ]);

        const temporal = getTripTemporalStatus(
          travelDate,
          tTime,
          now,
          Boolean(v.isEnded),
          direction
        );

        options.push({
          tripTime: tTime,
          label: v.tripLabel || formatArabicTripTimeLabel(tTime, direction),
          direction,
          vehicleNumber: v.vehicleNumber,
          vehicleLabel: v.label,
          isLocked: Boolean(v.isLocked),
          isEnded: Boolean(v.isEnded),
          isPassed: temporal === 'passed',
          isEnRoute: temporal === 'en_route',
          bookedSeats: Array.from(bookedSet),
          disabledSeats: Array.from(blockedSet),
          basePrice: v.basePrice ?? null,
          seatPrices: v.seatPrices ?? {},
          routeFrom: v.routeFrom,
          routeTo: v.routeTo,
          allowedBoardingStations: v.allowedBoardingStations ?? null,
          allowedDropoffStations: v.allowedDropoffStations ?? null,
        });
      });
    });

  return options;
}

export async function createCustomerBookings(
  params: CreateCustomerBookingParams
): Promise<BookingRecord[]> {
  const fromIdx = getStationIndexByName(params.fromStation, params.direction);
  const toIdx = getStationIndexByName(params.toStation, params.direction);

  const isOnBoard = params.paymentMethod === 'pay_on_board';
  const expiresAt = isOnBoard
    ? null
    : new Date(Date.now() + 15 * 60 * 1000).toISOString();

  const created: BookingRecord[] = [];

  for (const seatNumber of params.seatNumbers) {
    const base = getEffectiveSeatPrice({
      fromIndex: fromIdx >= 0 ? fromIdx : 0,
      toIndex: toIdx >= 0 ? toIdx : params.direction === 'inbound' ? 15 : 17,
      seatNumber,
      direction: params.direction,
      basePrice: params.basePrice,
      seatPrices: params.seatPrices,
    }).price;

    const totalPrice = params.policeDiscount ? Math.round(base * 0.8) : base;

    const payload = {
      travel_date: params.travelDate,
      trip_time: params.tripTime,
      direction: params.direction,
      vehicle_number: params.vehicleNumber,
      seat_number: seatNumber,
      passenger_name: params.passengerName.trim(),
      phone: params.phone.trim(),
      from_station: params.fromStation,
      to_station: params.toStation,
      total_price: totalPrice,
      paid_amount: 0,
      remaining_amount: totalPrice,
      status: isOnBoard ? 'confirmed' : 'pending_hold',
      payment_status: isOnBoard ? 'pay_on_board' : 'pending_hold',
      payment_method: params.paymentMethod,
      booking_source: 'customer_app',
      expires_at: expiresAt,
    };

    const { data, error } = await supabase
      .from('bookings')
      .insert(payload)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message || 'تعذر إتمام الحجز، ربما تم حجز المقعد للتو');
    }

    if (data) {
      created.push({
        id: String(data.id),
        created_at: String(data.created_at ?? new Date().toISOString()),
        travel_date: params.travelDate,
        trip_time: params.tripTime,
        direction: params.direction,
        vehicle_number: params.vehicleNumber,
        seat_number: seatNumber,
        passenger_name: params.passengerName.trim(),
        phone: params.phone.trim(),
        from_station: params.fromStation,
        to_station: params.toStation,
        total_price: totalPrice,
        paid_amount: 0,
        remaining_amount: totalPrice,
        status: isOnBoard ? 'pay_on_board' : 'pending_hold',
        raw_status: isOnBoard ? 'pay_on_board' : 'pending_hold',
        payment_method: params.paymentMethod,
        booking_source: 'customer_app',
        expires_at: expiresAt,
      });
    }
  }

  return created;
}
