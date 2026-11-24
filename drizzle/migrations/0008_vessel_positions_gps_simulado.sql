CREATE TABLE public.vessel_positions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 trip_id uuid NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
 lat double precision NOT NULL,
 lng double precision NOT NULL,
 "timestamp" timestamptz NOT NULL DEFAULT now(),
 source text NOT NULL DEFAULT 'GPS simulado',
 is_demo boolean NOT NULL DEFAULT true
);
CREATE INDEX vessel_positions_trip_time ON public.vessel_positions(trip_id, "timestamp" DESC);
GRANT SELECT ON public.vessel_positions TO authenticated;
GRANT ALL ON public.vessel_positions TO service_role;
ALTER TABLE public.vessel_positions ENABLE ROW LEVEL SECURITY;
CREATE POLICY positions_read ON public.vessel_positions FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);

CREATE OR REPLACE FUNCTION public.atualizar_gps_simulado() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r record; f double precision; mlat double precision; mlng double precision; n integer:=0;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Você precisa estar logado.'; END IF;
 FOR r IN SELECT t.id, t.departure_at, o.latitude olat, o.longitude olng, d.latitude dlat, d.longitude dlng
   FROM trips t JOIN routes rt ON rt.id=t.route_id JOIN ports o ON o.id=rt.origin_port_id JOIN ports d ON d.id=rt.destination_port_id
   WHERE t.is_demo AND t.status='scheduled' AND t.departure_at<=now() AND t.departure_at>now()-interval '45 minutes'
     AND NOT EXISTS(SELECT 1 FROM vessel_positions p WHERE p.trip_id=t.id AND p."timestamp">now()-interval '25 seconds')
 LOOP
  f := least(1, extract(epoch FROM now()-r.departure_at)/2700.0);
  -- ponto de controle deslocado perpendicularmente: trajeto curvo pelo canal
  mlat := (r.olat+r.dlat)/2 + (r.dlng-r.olng)*0.25;
  mlng := (r.olng+r.dlng)/2 - (r.dlat-r.olat)*0.25;
  INSERT INTO vessel_positions(trip_id,lat,lng,source,is_demo) VALUES (r.id,
   power(1-f,2)*r.olat + 2*(1-f)*f*mlat + power(f,2)*r.dlat,
   power(1-f,2)*r.olng + 2*(1-f)*f*mlng + power(f,2)*r.dlng,
   'GPS simulado', true);
  n := n+1;
 END LOOP;
 RETURN n;
END $$;
GRANT EXECUTE ON FUNCTION public.atualizar_gps_simulado() TO authenticated;