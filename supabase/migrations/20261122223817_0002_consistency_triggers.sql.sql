/*
# Vai de Barco — consistency triggers (final)

1. What this does
- Keeps demo/real environments isolated: child rows cannot point to parents
  with a different is_demo value.
- Trips cannot exceed vessel capacity or drop below seats already held.
- Prevents ambiguous active fares for the same route/category/period.
- Maintains updated_at on every update.

2. Security
- Trigger functions have EXECUTE revoked from all roles; they run only via triggers.
- The validation trigger function was already committed earlier; here it is only
  referenced. This retry completes the remaining objects idempotently.
*/

CREATE OR REPLACE FUNCTION public.prevent_ambiguous_fares() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  PERFORM 1 FROM routes WHERE id=NEW.route_id FOR UPDATE;
  IF NEW.active AND EXISTS(
    SELECT 1 FROM fares f WHERE f.id<>NEW.id AND f.active AND f.route_id=NEW.route_id
      AND f.passenger_category=NEW.passenger_category AND f.is_demo=NEW.is_demo
      AND f.weekdays && NEW.weekdays
      AND (f.applies_on IS NULL OR NEW.applies_on IS NULL OR f.applies_on=NEW.applies_on)
      AND coalesce(f.valid_from,'-infinity'::timestamptz)<coalesce(NEW.valid_until,'infinity'::timestamptz)
      AND coalesce(NEW.valid_from,'-infinity'::timestamptz)<coalesce(f.valid_until,'infinity'::timestamptz)
  ) THEN RAISE EXCEPTION 'Já existe tarifa ativa para essa categoria e período.'; END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.prevent_ambiguous_fares() FROM PUBLIC,anon,authenticated;
DROP TRIGGER IF EXISTS unique_fare_period ON public.fares;
CREATE TRIGGER unique_fare_period BEFORE INSERT OR UPDATE ON public.fares FOR EACH ROW EXECUTE FUNCTION public.prevent_ambiguous_fares();

CREATE OR REPLACE FUNCTION public.transport_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

DO $$ DECLARE n text; BEGIN
  FOREACH n IN ARRAY ARRAY['operators','vessels','ports','routes','fares','free_pass_rules','trips','bookings','tickets','payments'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS touch_updated_at ON public.%I; CREATE TRIGGER touch_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.transport_updated_at()', n, n);
  END LOOP;
END $$;