-- Shared Supabase schema & RPC for Abo Kareem Bus (public.bookings & public.trip_configs)
-- Run this in Supabase SQL Editor if any columns are not yet present.

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS booking_code TEXT,
  ADD COLUMN IF NOT EXISTS trip_time TEXT,
  ADD COLUMN IF NOT EXISTS direction TEXT DEFAULT 'outbound',
  ADD COLUMN IF NOT EXISTS vehicle_number INTEGER DEFAULT 1,
  ADD COLUMN IF NOT EXISTS origin_index INTEGER,
  ADD COLUMN IF NOT EXISTS origin_name TEXT,
  ADD COLUMN IF NOT EXISTS destination_index INTEGER,
  ADD COLUMN IF NOT EXISTS destination_name TEXT,
  ADD COLUMN IF NOT EXISTS passenger_phone TEXT,
  ADD COLUMN IF NOT EXISTS total_price NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paid_amount NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS remaining_amount NUMERIC DEFAULT 0,
  ADD COLUMN IF NOT EXISTS payment_option TEXT DEFAULT 'full',
  ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS booking_source TEXT DEFAULT 'customer_app',
  ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

ALTER TABLE public.trip_configs
  ADD COLUMN IF NOT EXISTS direction TEXT DEFAULT 'outbound',
  ADD COLUMN IF NOT EXISTS custom_stations JSONB,
  ADD COLUMN IF NOT EXISTS base_price NUMERIC,
  ADD COLUMN IF NOT EXISTS seat_prices JSONB;

CREATE INDEX IF NOT EXISTS idx_bookings_date_time_status
  ON public.bookings (travel_date, trip_time, payment_status);

CREATE INDEX IF NOT EXISTS idx_bookings_code
  ON public.bookings (booking_code);

CREATE INDEX IF NOT EXISTS idx_trip_configs_date_dir
  ON public.trip_configs (travel_date, trip_time, direction);

CREATE OR REPLACE FUNCTION public.cancel_expired_bookings()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE public.bookings
  SET payment_status = 'cancelled',
      expires_at = NULL
  WHERE payment_status = 'pending'
    AND expires_at IS NOT NULL
    AND expires_at <= NOW();
END;
$$;

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'bookings' AND policyname = 'Allow public read bookings'
  ) THEN
    CREATE POLICY "Allow public read bookings"
      ON public.bookings FOR SELECT TO anon USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'bookings' AND policyname = 'Allow public insert bookings'
  ) THEN
    CREATE POLICY "Allow public insert bookings"
      ON public.bookings FOR INSERT TO anon WITH CHECK (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'bookings' AND policyname = 'Allow public update bookings'
  ) THEN
    CREATE POLICY "Allow public update bookings"
      ON public.bookings FOR UPDATE TO anon USING (true) WITH CHECK (true);
  END IF;
END $$;
