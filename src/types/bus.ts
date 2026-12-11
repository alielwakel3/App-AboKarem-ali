export type Language = 'ar' | 'en';

export type StationId =
  | 'samanoud'
  | 'mahalla_abu_ali'
  | 'al_ziraa'
  | 'mahalla'
  | 'tanta'
  | 'berket_el_sabaa'
  | 'quesna'
  | 'banha'
  | 'el_marg'
  | 'el_salam'
  | 'imc'
  | 'ahmed_hamdi_tunnel'
  | 'ayoun_moussa'
  | 'ras_sedr'
  | 'abu_zenima'
  | 'abu_rudeis'
  | 'el_tor'
  | 'sharm_el_sheikh';

export type Region = 'delta' | 'cairo' | 'sinai';

export interface Station {
  id: StationId;
  order: number;
  nameAr: string;
  nameEn: string;
  terminalAr: string;
  terminalEn: string;
  region: Region;
  aliases: string[];
}

export type TripDirection = 'southbound' | 'northbound';
export type RouteDirectionMode = 'outbound' | 'inbound';
export type TripStatus = 'scheduled' | 'boarding' | 'departed';

export interface Trip {
  id: string;
  code: string;
  date: string; // YYYY-MM-DD
  departureTime: string; // HH:mm (24h)
  direction: TripDirection;
  vehicleNumber: number;
  vehicleLabel?: string;
  capacity: number;
  disabledSeats: number[];
  isLocked?: boolean;
  isCustom?: boolean;
  tripLabel?: string;
  routeFrom?: string;
  routeTo?: string;
  customStations?: StationId[];
  basePrice?: number;
  seatPrices?: Record<number, number>;
  driverNameAr: string;
  driverNameEn: string;
  driverPhone: string;
  vehiclePlate: string;
  vehicleModel: string;
  status: TripStatus;
}

export type BookingStatus = 'confirmed' | 'pending' | 'cancelled';
export type PaymentMethod = 'cash' | 'vodafone_cash' | 'instapay' | 'card';
export type PaymentTier = 'deposit_50' | 'full_100';
export type PaymentOption = 'full' | 'deposit';

export interface Booking {
  id: string;
  referenceCode: string; // booking_code
  tripId: string;
  tripScheduleCode?: string;
  tripTime: string; // HH:mm e.g. '09:00'
  direction?: RouteDirectionMode;
  vehicleNumber?: number;
  travelDate: string; // YYYY-MM-DD
  originId: StationId;
  originIndex: number;
  destinationId: StationId;
  destinationIndex: number;
  seatNumbers: number[]; // [seat_number]
  passengerName: string;
  passengerPhone: string;
  paymentMethod: PaymentMethod;
  paymentOption: PaymentOption;
  paymentTier?: PaymentTier;
  paidAmount: number;
  remainingAmount: number;
  holdExpiresAt?: string;
  pricePerSeat: number;
  totalPrice: number;
  status: BookingStatus;
  bookingSource?: string;
  notes?: string;
  createdAt: string;
}

export type AppView = 'book' | 'my_bookings';
export type BookingStep = 'home' | 'trips' | 'seats' | 'checkout';
export type TripType = 'one_way' | 'round_trip';

export interface ParsedVoiceBooking {
  rawText: string;
  originId?: StationId;
  destinationId?: StationId;
  seatCount?: number;
  passengerName?: string;
  passengerPhone?: string;
  dateOffsetDays?: number;
  matchedTokens: string[];
}
