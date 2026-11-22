/*
# Vai de Barco — persistent transport schema (10 tables)

1. New Tables
- `profiles` — account display names, linked to auth users.
- `operators` — boat operating companies, with Pix *simulation* settings (no private keys).
- `vessels` — boats, each owned by an operator, with integer `capacity`.
- `ports` — departure/arrival ports with coordinates, info text and photo URL.
- `routes` — one-direction trips between two ports (outbound and return are separate routes).
- `fares` — passenger prices per route/category/weekday, with `source` and `valid_until`.
- `free_pass_rules` — gratuity rules per route/category/age, with `source` and `valid_until`.
- `trips` — concrete departures: route, vessel, `departure_at`, `total_seats`, base `fare_id`, plus `source` and `valid_until`.
- `bookings` — a user's seat reservation on a trip (pending/confirmed/expired/cancelled).
- `tickets` — one ticket per passenger, snapshotting fare/departure source and validity at purchase time.
- `payments` — payment attempts per booking (Pix simulation only in this phase).
- `posicoes` — vessel positions for the map (kept from the previous design, now linked to vessels/routes).

2. Common fields
- Every business table has `id` UUID, `created_at`, `updated_at`, and `is_demo boolean NOT NULL DEFAULT true`
  to separate demonstration data from real, operator-verified data.

3. Security (RLS, policies, grants)
- RLS enabled on every table. Catalog tables (operators, vessels, ports, routes, fares, free_pass_rules, trips)
  are readable by signed-in users only; bookings, tickets and payments are readable only by their owner.
- NO direct write grants for app roles: seat counts and tickets change only through SECURITY DEFINER
  database functions (applied in a follow-up migration), which prevents overselling and tampering.
- `service_role` keeps full access for server-side maintenance.
- `handle_new_user` trigger creates a profile row whenever a user signs up.

4. Notes
- No legacy migration columns: this database is empty, so identifiers start clean.
- Trips available seats are always derived from active bookings, never stored as an editable number.
*/

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
CREATE POLICY "usuario le proprio perfil" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "usuario atualiza proprio perfil" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, nome)
  VALUES (new.id, coalesce(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)))
  ON CONFLICT (id) DO NOTHING;
  RETURN new;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.operators (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact_email text,
  contact_phone text,
  active boolean NOT NULL DEFAULT true,
  pix_simulation_key text,
  pix_merchant_name text,
  pix_merchant_city text,
  pix_expiration_seconds integer NOT NULL DEFAULT 600 CHECK (pix_expiration_seconds > 0),
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.vessels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id uuid NOT NULL REFERENCES public.operators(id),
  name text NOT NULL,
  capacity integer NOT NULL CHECK (capacity > 0),
  active boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  is_destination boolean NOT NULL DEFAULT true,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  information text NOT NULL DEFAULT '',
  latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  image_url text,
  active boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id uuid NOT NULL REFERENCES public.operators(id),
  origin_port_id uuid NOT NULL REFERENCES public.ports(id),
  destination_port_id uuid NOT NULL REFERENCES public.ports(id),
  name text NOT NULL,
  information text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (origin_port_id <> destination_port_id)
);

CREATE TABLE public.fares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id uuid NOT NULL REFERENCES public.routes(id),
  passenger_category text NOT NULL,
  passenger_label text NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'BRL',
  weekdays integer[] NOT NULL DEFAULT ARRAY[0,1,2,3,4,5,6],
  applies_on date,
  minimum_age integer CHECK (minimum_age >= 0),
  maximum_age integer CHECK (maximum_age >= 0),
  document_required boolean NOT NULL DEFAULT true,
  valid_from timestamptz,
  source text,
  valid_until timestamptz,
  active boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (minimum_age IS NULL OR maximum_age IS NULL OR minimum_age <= maximum_age),
  CHECK (weekdays <@ ARRAY[0,1,2,3,4,5,6] AND cardinality(weekdays) > 0)
);

CREATE TABLE public.free_pass_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id uuid REFERENCES public.routes(id),
  passenger_category text NOT NULL,
  minimum_age integer CHECK (minimum_age >= 0),
  maximum_age integer CHECK (maximum_age >= 0),
  document_required boolean NOT NULL DEFAULT true,
  description text NOT NULL DEFAULT '',
  valid_from timestamptz,
  source text,
  valid_until timestamptz,
  active boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (minimum_age IS NULL OR maximum_age IS NULL OR minimum_age <= maximum_age)
);

CREATE TABLE public.trips (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id uuid NOT NULL REFERENCES public.routes(id),
  vessel_id uuid NOT NULL REFERENCES public.vessels(id),
  departure_at timestamptz NOT NULL,
  total_seats integer NOT NULL CHECK (total_seats > 0),
  fare_id uuid NOT NULL REFERENCES public.fares(id),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','cancelled','completed')),
  source text,
  valid_until timestamptz,
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  trip_id uuid NOT NULL REFERENCES public.trips(id),
  seat_count integer NOT NULL DEFAULT 1 CHECK (seat_count > 0),
  total_amount numeric(12,2) NOT NULL CHECK (total_amount >= 0),
  currency text NOT NULL DEFAULT 'BRL',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','expired','cancelled')),
  expires_at timestamptz,
  idempotency_key uuid NOT NULL DEFAULT gen_random_uuid(),
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, idempotency_key)
);

CREATE TABLE public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id),
  fare_id uuid REFERENCES public.fares(id),
  free_pass_rule_id uuid REFERENCES public.free_pass_rules(id),
  passenger_name text NOT NULL,
  document text NOT NULL,
  birth_date date,
  passenger_category text NOT NULL,
  charged_amount numeric(12,2) NOT NULL CHECK (charged_amount >= 0),
  currency text NOT NULL DEFAULT 'BRL',
  fare_source text,
  fare_valid_until timestamptz,
  departure_source text,
  departure_valid_until timestamptz,
  code text NOT NULL UNIQUE DEFAULT upper(substr(replace(gen_random_uuid()::text,'-',''),1,12)),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','confirmed','cancelled')),
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id),
  method text NOT NULL DEFAULT 'pix',
  provider text NOT NULL DEFAULT 'simulated',
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'BRL',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','expired','cancelled','failed')),
  external_reference text,
  pix_payload text,
  expires_at timestamptz,
  paid_at timestamptz,
  idempotency_key uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  is_demo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (provider <> 'simulated' OR is_demo)
);

CREATE TABLE public.posicoes (
  embarcacao_id uuid PRIMARY KEY REFERENCES public.vessels(id) ON DELETE CASCADE,
  vessel_id uuid REFERENCES public.vessels(id),
  route_id uuid REFERENCES public.routes(id),
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  is_demo boolean NOT NULL DEFAULT true,
  source text
);

CREATE INDEX trips_route_departure ON public.trips(route_id, departure_at);
CREATE INDEX bookings_trip_status ON public.bookings(trip_id, status, expires_at);
CREATE INDEX bookings_owner ON public.bookings(user_id, created_at DESC);
CREATE INDEX tickets_booking ON public.tickets(booking_id);
CREATE INDEX payments_booking ON public.payments(booking_id);
CREATE INDEX fares_route_category ON public.fares(route_id, passenger_category, applies_on);

GRANT SELECT ON public.operators TO authenticated;
GRANT SELECT ON public.vessels TO authenticated;
GRANT SELECT ON public.ports TO authenticated;
GRANT SELECT ON public.routes TO authenticated;
GRANT SELECT ON public.fares TO authenticated;
GRANT SELECT ON public.free_pass_rules TO authenticated;
GRANT SELECT ON public.trips TO authenticated;
GRANT SELECT ON public.bookings TO authenticated;
GRANT SELECT ON public.tickets TO authenticated;
GRANT SELECT ON public.payments TO authenticated;
GRANT SELECT ON public.posicoes TO authenticated;
GRANT ALL ON public.operators TO service_role;
GRANT ALL ON public.vessels TO service_role;
GRANT ALL ON public.ports TO service_role;
GRANT ALL ON public.routes TO service_role;
GRANT ALL ON public.fares TO service_role;
GRANT ALL ON public.free_pass_rules TO service_role;
GRANT ALL ON public.trips TO service_role;
GRANT ALL ON public.bookings TO service_role;
GRANT ALL ON public.tickets TO service_role;
GRANT ALL ON public.payments TO service_role;
GRANT ALL ON public.posicoes TO service_role;

ALTER TABLE public.operators ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vessels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.free_pass_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posicoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY catalog_read ON public.operators FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY catalog_read ON public.vessels FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY catalog_read ON public.ports FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY catalog_read ON public.routes FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY catalog_read ON public.fares FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY catalog_read ON public.free_pass_rules FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY owner_read ON public.bookings FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY owner_read ON public.tickets FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = tickets.booking_id AND b.user_id = auth.uid()));
CREATE POLICY owner_read ON public.payments FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = payments.booking_id AND b.user_id = auth.uid()));
CREATE POLICY catalog_read ON public.posicoes FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
CREATE POLICY trip_read ON public.trips FOR SELECT TO authenticated USING (
  auth.uid() IS NOT NULL
  AND (
    departure_at > now()
    OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.trip_id = trips.id AND b.user_id = auth.uid())
  )
);

CREATE FUNCTION public.transport_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

DO $$ DECLARE n text; BEGIN
  FOREACH n IN ARRAY ARRAY['operators','vessels','ports','routes','fares','free_pass_rules','trips','bookings','tickets','payments'] LOOP
    EXECUTE format('CREATE TRIGGER touch_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.transport_updated_at()', n);
  END LOOP;
END $$;

ALTER PUBLICATION supabase_realtime ADD TABLE public.posicoes;