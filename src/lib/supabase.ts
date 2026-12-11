import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://hsrkdalemfgbwequjzcv.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_lGvDuVziBDI5TqulARnldA_IR6HZFO5';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
});

export type SupabasePaymentOption = 'full' | 'deposit';
export type SupabasePaymentStatus = 'pending' | 'paid' | 'cancelled';
export type SupabaseDirection = 'outbound' | 'inbound';

export interface SupabaseBookingRow {
  id?: string;
  booking_code: string;
  travel_date: string;
  trip_time: string;
  direction?: SupabaseDirection | string | null;
  vehicle_number?: number | null;
  origin_index: number;
  origin_name: string;
  destination_index: number;
  destination_name: string;
  seat_number: number;
  passenger_name: string;
  passenger_phone: string;
  total_price: number;
  paid_amount: number;
  remaining_amount: number;
  payment_option: SupabasePaymentOption;
  payment_status: SupabasePaymentStatus;
  booking_source: string;
  expires_at: string | null;
  created_at?: string;
}

export interface SupabaseTripConfigRow {
  id: string;
  travel_date: string;
  trip_time: string;
  direction?: string | null;
  vehicle_number?: number | null;
  vehicle_label?: string | null;
  capacity?: number | null;
  disabled_seats?: Array<number | string> | string | null;
  is_locked?: boolean | null;
  is_custom?: boolean | null;
  trip_label?: string | null;
  route_from?: string | null;
  route_to?: string | null;
  driver_name?: string | null;
  vehicle_plate?: string | null;
  custom_stations?: Array<string | number> | string | null;
  base_price?: number | string | null;
  seat_prices?: Record<string, number | string> | string | null;
  created_at?: string;
}
