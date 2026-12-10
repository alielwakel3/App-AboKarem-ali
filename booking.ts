export type TripDirection = 'outbound' | 'inbound';

export type NormalizedBookingStatus =
  | 'confirmed_paid'
  | 'deposit_paid'
  | 'pay_on_board'
  | 'pending_hold'
  | 'capacity_blocked'
  | 'cancelled';

export type PaymentPlan = 'cash_full' | 'vodafone_cash' | 'deposit' | 'pay_on_board';

export type SeatCapacityOption = 15 | 14 | 13;

export interface VehicleConfig {
  vehicleNumber: number;
  direction?: TripDirection;
  label: string;
  capacity: SeatCapacityOption;
  disabledSeats: number[];
  isLocked?: boolean;
  isEnded?: boolean;
  isCustom?: boolean;
  tripLabel?: string;
  routeFrom?: string;
  routeTo?: string;
  driverName?: string;
  vehiclePlate?: string;
  allowedBoardingStations?: string[] | null;
  allowedDropoffStations?: string[] | null;
  basePrice?: number | null;
  seatPrices?: Record<string, number>;
}

export interface TripOriginInfo {
  stationName: string;
  isDirectFromMahalla: boolean;
  badgeText: string;
}

export interface CreateCustomTripInput {
  travelDate: string;
  tripTime: string;
  direction: TripDirection;
  tripLabel: string;
  routeFrom: string;
  routeTo: string;
  capacity: SeatCapacityOption;
  driverName: string;
  vehiclePlate: string;
  allowedBoardingStations?: string[] | null;
  allowedDropoffStations?: string[] | null;
  basePrice?: number | null;
  seatPrices?: Record<string, number>;
}

export interface BookingRecord {
  id: string;
  created_at: string;
  travel_date: string;
  trip_time: string;
  direction: TripDirection;
  vehicle_number: number;
  seat_number: number;
  passenger_name: string;
  phone: string;
  from_station: string;
  to_station: string;
  total_price: number;
  paid_amount: number;
  remaining_amount: number;
  status: NormalizedBookingStatus;
  raw_status: string;
  payment_method: string;
  booking_source: 'admin_app' | 'customer_app' | 'admin_capacity_block' | string;
  expires_at: string | null;
}

export interface TripKPIs {
  bookedCount: number;
  availableCount: number;
  totalCapacity: number;
  totalCollected: number;
  totalRemaining: number;
  pendingHoldCount: number;
  confirmedCount: number;
}

export interface SchemaCompatibilityIssue {
  hasIssue: boolean;
  missingColumns: string[];
  message: string;
}

export interface RealtimeNotification {
  id: string;
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  passengerName: string;
  seatNumber: number;
  tripTime: string;
  travelDate: string;
  direction: TripDirection;
  source: string;
  timestamp: number;
}
