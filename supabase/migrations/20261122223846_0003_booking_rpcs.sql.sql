/*
# Vai de Barco — booking RPCs (query + transactional reserve/cancel)

1. What this does (plain English)
- `transport_available_seats(trip)`: seats left = total minus active bookings
  (confirmed + pending not expired), so expired reservations free seats automatically.
- `listar_viagens(destino, demo)`: read model for the trips screen.
- `reservar_passagem(...)`: THE core of this change. In ONE transaction it locks the
  trip row (SELECT ... FOR UPDATE), validates schedule/fare/free-pass rules, checks
  available seats, and creates booking + ticket + simulated Pix payment. Two users
  racing for the last seat: the second blocks on the row lock, then gets
  'Não há mais vagas nesta viagem.' ("sem vagas").
- `confirmar_pix_simulado(reserva)`: confirms a demo booking's payment (demo only).
- `cancelar_reserva(reserva)`: cancels the user's pending booking under the same trip
  row lock, releasing the seats back.
- `simular_passo()`: moves demo vessels along routes for the map.

2. Security
- Mutating functions are SECURITY DEFINER with pinned search_path and verify auth.uid().
- EXECUTE revoked from PUBLIC/anon; granted only to authenticated.
- App roles have no table write grants anywhere.

3. Notes
- Pix is simulation-only; non-demo bookings are rejected until real payments exist.
- Tickets snapshot fare/departure source and valid_until at purchase time.
*/

CREATE OR REPLACE FUNCTION public.transport_available_seats(_trip uuid) RETURNS integer LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE seats integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Você precisa estar logado.'; END IF;
  SELECT greatest(0, t.total_seats - coalesce((
    SELECT sum(b.seat_count) FROM bookings b
    WHERE b.trip_id = t.id AND (b.status='confirmed' OR (b.status='pending' AND b.expires_at>now()))
  ),0))::integer INTO seats
  FROM trips t WHERE t.id = _trip;
  RETURN seats;
END $$;
REVOKE ALL ON FUNCTION public.transport_available_seats(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.transport_available_seats(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.transport_fare_applies(_fare public.fares, _trip public.trips) RETURNS boolean LANGUAGE sql STABLE SET search_path=public AS $$
SELECT _fare.active AND _fare.route_id=_trip.route_id AND _fare.is_demo=_trip.is_demo
  AND extract(dow FROM _trip.departure_at AT TIME ZONE 'America/Belem')::integer = ANY(_fare.weekdays)
  AND (_fare.applies_on IS NULL OR _fare.applies_on = (_trip.departure_at AT TIME ZONE 'America/Belem')::date)
  AND (_fare.valid_from IS NULL OR _fare.valid_from <= _trip.departure_at)
  AND (_fare.valid_until IS NULL OR (_fare.valid_until>now() AND _fare.valid_until>_trip.departure_at))
  AND (_fare.is_demo OR (nullif(trim(_fare.source),'') IS NOT NULL AND _fare.valid_until IS NOT NULL)) $$;
REVOKE ALL ON FUNCTION public.transport_fare_applies(public.fares,public.trips) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.transport_fare_applies(public.fares,public.trips) TO authenticated;

CREATE OR REPLACE FUNCTION public.listar_viagens(_destino uuid, _demo boolean) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$
SELECT coalesce(jsonb_agg(item ORDER BY departure_at),'[]'::jsonb) FROM (
  SELECT t.departure_at, jsonb_build_object(
    'id',t.id,'saida',t.departure_at,
    'sentido',CASE WHEN r.destination_port_id=_destino THEN 'ida' ELSE 'volta' END,
    'origem',o.name,'destino',d.name,
    'vagas',transport_available_seats(t.id),'total_seats',t.total_seats,
    'is_demo',t.is_demo,'source',t.source,'valid_until',t.valid_until,
    'embarcacao',jsonb_build_object('nome',v.name),
    'tarifas',(SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id',f.id,'category',f.passenger_category,'label',f.passenger_label,
        'amount',f.amount,'currency',f.currency,'source',f.source,'valid_until',f.valid_until,
        'minimum_age',coalesce(g.minimum_age,f.minimum_age),
        'maximum_age',coalesce(g.maximum_age,f.maximum_age),
        'document_required',coalesce(g.document_required,f.document_required),
        'rule_description',g.description) ORDER BY f.amount DESC,f.passenger_label),'[]'::jsonb)
      FROM fares f
      LEFT JOIN LATERAL(
        SELECT g.* FROM free_pass_rules g
        WHERE f.amount=0 AND g.active AND g.is_demo=t.is_demo AND (g.route_id=t.route_id OR g.route_id IS NULL)
          AND g.passenger_category=f.passenger_category
          AND (g.valid_from IS NULL OR g.valid_from<=t.departure_at)
          AND (g.valid_until IS NULL OR (g.valid_until>now() AND g.valid_until>t.departure_at))
          AND (g.is_demo OR (nullif(trim(g.source),'') IS NOT NULL AND g.valid_until IS NOT NULL))
        ORDER BY g.route_id NULLS LAST,g.id LIMIT 1) g ON true
      WHERE transport_fare_applies(f,t))
  ) item
  FROM trips t
  JOIN routes r ON r.id=t.route_id
  JOIN ports o ON o.id=r.origin_port_id
  JOIN ports d ON d.id=r.destination_port_id
  JOIN vessels v ON v.id=t.vessel_id
  JOIN operators op ON op.id=r.operator_id
  WHERE t.departure_at>now() AND t.status='scheduled' AND t.is_demo=_demo
    AND (r.origin_port_id=_destino OR r.destination_port_id=_destino)
    AND r.active AND o.active AND d.active AND v.active AND op.active
    AND (t.is_demo OR (nullif(trim(t.source),'') IS NOT NULL AND t.valid_until>now() AND t.valid_until>t.departure_at))
) q $$;
REVOKE ALL ON FUNCTION public.listar_viagens(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.listar_viagens(uuid,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.pix_field(_tag text,_value text) RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$
BEGIN
  IF _value IS NULL OR octet_length(_value)>99 THEN RAISE EXCEPTION 'Configuração de Pix inválida.'; END IF;
  RETURN _tag||lpad(octet_length(_value)::text,2,'0')||_value;
END $$;

CREATE OR REPLACE FUNCTION public.pix_demo_payload(_amount numeric,_reference text,_operator public.operators) RETURNS text LANGUAGE plpgsql IMMUTABLE SET search_path=public AS $$
DECLARE s text; crc integer:=65535; i integer; b integer; bytes bytea;
BEGIN
  IF NOT _operator.is_demo THEN RAISE EXCEPTION 'Pix simulado indisponível para dados reais.'; END IF;
  s := pix_field('00','01')
    || pix_field('26', pix_field('00','br.gov.bcb.pix')||pix_field('01',_operator.pix_simulation_key))
    || pix_field('52','0000')||pix_field('53','986')
    || pix_field('54',to_char(_amount,'FM9999999990.00'))
    || pix_field('58','BR')
    || pix_field('59',_operator.pix_merchant_name)
    || pix_field('60',_operator.pix_merchant_city)
    || pix_field('62',pix_field('05',substr(replace(_reference,'-',''),1,25)))
    || '6304';
  bytes := convert_to(s,'UTF8');
  FOR i IN 0..length(bytes)-1 LOOP
    crc := crc # (get_byte(bytes,i)<<8);
    FOR b IN 1..8 LOOP
      IF (crc & 32768)<>0 THEN crc:=(crc<<1) # 4129; ELSE crc:=crc<<1; END IF;
      crc := crc & 65535;
    END LOOP;
  END LOOP;
  RETURN s||upper(lpad(to_hex(crc),4,'0'));
END $$;
REVOKE ALL ON FUNCTION public.pix_field(text,text), public.pix_demo_payload(numeric,text,public.operators) FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.reservar_passagem(_viagem uuid,_tarifa uuid,_nome text,_documento text,_chave uuid,_nascimento date DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE
  t trips%ROWTYPE; f fares%ROWTYPE; g free_pass_rules%ROWTYPE; o operators%ROWTYPE;
  b bookings%ROWTYPE; p payments%ROWTYPE; k tickets%ROWTYPE;
  expiry timestamptz; age_years integer; route_row routes%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Você precisa estar logado para comprar uma passagem.'; END IF;
  IF _chave IS NULL THEN RAISE EXCEPTION 'Referência da reserva inválida.'; END IF;
  IF _nome IS NULL OR length(trim(_nome))<2 OR length(_nome)>120 THEN RAISE EXCEPTION 'Informe o nome do passageiro.'; END IF;
  IF _documento IS NULL OR length(trim(_documento))<3 OR length(_documento)>40 THEN RAISE EXCEPTION 'Informe um documento válido.'; END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(auth.uid()::text||_chave::text,0));
  SELECT * INTO b FROM bookings WHERE user_id=auth.uid() AND idempotency_key=_chave;
  IF FOUND THEN
    IF b.trip_id<>_viagem THEN RAISE EXCEPTION 'Referência já utilizada em outra viagem.'; END IF;
    SELECT * INTO p FROM payments WHERE booking_id=b.id ORDER BY created_at DESC LIMIT 1;
    SELECT * INTO k FROM tickets WHERE booking_id=b.id LIMIT 1;
    RETURN jsonb_build_object('booking_id',b.id,'ticket_id',k.id,'code',k.code,'status',b.status,'amount',b.total_amount,'pix_payload',p.pix_payload,'expires_at',b.expires_at,'is_demo',b.is_demo);
  END IF;

  SELECT * INTO t FROM trips WHERE id=_viagem FOR UPDATE;
  IF NOT FOUND OR t.status<>'scheduled' OR t.departure_at<=now() THEN RAISE EXCEPTION 'Esta viagem não está disponível. Escolha outro horário.'; END IF;
  IF NOT t.is_demo THEN RAISE EXCEPTION 'Pagamento real ainda não está disponível.'; END IF;

  SELECT * INTO route_row FROM routes WHERE id=t.route_id;
  SELECT op.* INTO o FROM operators op WHERE op.id=route_row.operator_id;
  IF NOT route_row.active OR NOT o.active OR NOT o.is_demo
     OR EXISTS(SELECT 1 FROM vessels WHERE id=t.vessel_id AND (NOT active OR is_demo<>t.is_demo))
     OR EXISTS(SELECT 1 FROM ports WHERE id IN (route_row.origin_port_id,route_row.destination_port_id) AND (NOT active OR is_demo<>t.is_demo))
  THEN RAISE EXCEPTION 'Rota ou embarcação indisponível.'; END IF;

  IF t.valid_until IS NOT NULL AND (t.valid_until<=now() OR t.valid_until<=t.departure_at) THEN RAISE EXCEPTION 'Horário vencido. Escolha outra viagem.'; END IF;

  SELECT * INTO f FROM fares WHERE id=_tarifa;
  IF NOT FOUND OR NOT transport_fare_applies(f,t) THEN RAISE EXCEPTION 'Tarifa inválida ou vencida para esta viagem.'; END IF;

  IF f.amount=0 THEN
    SELECT * INTO g FROM free_pass_rules
      WHERE active AND is_demo=t.is_demo AND (route_id=t.route_id OR route_id IS NULL)
        AND passenger_category=f.passenger_category
        AND (valid_from IS NULL OR valid_from<=t.departure_at)
        AND (valid_until IS NULL OR (valid_until>now() AND valid_until>t.departure_at))
      ORDER BY route_id NULLS LAST,id LIMIT 1;
    IF NOT FOUND THEN RAISE EXCEPTION 'Não há regra de gratuidade válida para esta tarifa.'; END IF;
  END IF;

  IF coalesce(g.minimum_age,f.minimum_age) IS NOT NULL OR coalesce(g.maximum_age,f.maximum_age) IS NOT NULL THEN
    IF _nascimento IS NULL OR _nascimento>(t.departure_at AT TIME ZONE 'America/Belem')::date THEN
      RAISE EXCEPTION 'Informe a data de nascimento para validar a regra.'; END IF;
    age_years := extract(year FROM age((t.departure_at AT TIME ZONE 'America/Belem')::date,_nascimento));
    IF age_years<coalesce(g.minimum_age,f.minimum_age,0) OR age_years>coalesce(g.maximum_age,f.maximum_age,2147483647) THEN
      RAISE EXCEPTION 'Passageiro não atende à idade exigida pela regra.'; END IF;
  END IF;

  IF transport_available_seats(t.id)<1 THEN RAISE EXCEPTION 'Não há mais vagas nesta viagem.'; END IF;

  expiry := least(now()+make_interval(secs=>o.pix_expiration_seconds), t.departure_at);
  INSERT INTO bookings(user_id,trip_id,total_amount,currency,status,expires_at,idempotency_key,is_demo)
    VALUES(auth.uid(),t.id,f.amount,f.currency,CASE WHEN f.amount=0 THEN 'confirmed' ELSE 'pending' END,expiry,_chave,t.is_demo)
    RETURNING * INTO b;
  INSERT INTO tickets(booking_id,fare_id,free_pass_rule_id,passenger_name,document,birth_date,passenger_category,charged_amount,currency,fare_source,fare_valid_until,departure_source,departure_valid_until,status,is_demo)
    VALUES(b.id,f.id,g.id,trim(_nome),trim(_documento),_nascimento,f.passenger_category,f.amount,f.currency,f.source,f.valid_until,t.source,t.valid_until,CASE WHEN f.amount=0 THEN 'confirmed' ELSE 'pending' END,t.is_demo)
    RETURNING * INTO k;
  INSERT INTO payments(booking_id,method,amount,currency,status,pix_payload,expires_at,paid_at,is_demo)
    VALUES(b.id,CASE WHEN f.amount=0 THEN 'free' ELSE 'pix' END,f.amount,f.currency,CASE WHEN f.amount=0 THEN 'paid' ELSE 'pending' END,CASE WHEN f.amount>0 THEN pix_demo_payload(f.amount,b.id::text,o) END,expiry,CASE WHEN f.amount=0 THEN now() END,true)
    RETURNING * INTO p;

  RETURN jsonb_build_object('booking_id',b.id,'ticket_id',k.id,'code',k.code,'status',b.status,'amount',b.total_amount,'pix_payload',p.pix_payload,'expires_at',b.expires_at,'is_demo',b.is_demo);
END $$;
REVOKE ALL ON FUNCTION public.reservar_passagem(uuid,uuid,text,text,uuid,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.reservar_passagem(uuid,uuid,text,text,uuid,date) TO authenticated;

CREATE OR REPLACE FUNCTION public.confirmar_pix_simulado(_reserva uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b bookings%ROWTYPE; p payments%ROWTYPE; t trips%ROWTYPE; k tickets%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Você precisa estar logado.'; END IF;
  SELECT * INTO b FROM bookings WHERE id=_reserva AND user_id=auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'Reserva não encontrada.'; END IF;
  SELECT * INTO t FROM trips WHERE id=b.trip_id FOR UPDATE;
  SELECT * INTO b FROM bookings WHERE id=_reserva FOR UPDATE;
  SELECT * INTO p FROM payments WHERE booking_id=b.id ORDER BY created_at DESC LIMIT 1 FOR UPDATE;
  IF NOT b.is_demo OR NOT t.is_demo OR NOT p.is_demo OR p.provider<>'simulated' THEN RAISE EXCEPTION 'Pix simulado indisponível para dados reais.'; END IF;
  IF b.status='confirmed' THEN
    SELECT * INTO k FROM tickets WHERE booking_id=b.id LIMIT 1;
    RETURN jsonb_build_object('ticket_id',k.id,'code',k.code,'status',b.status);
  END IF;
  IF b.status<>'pending' OR p.status<>'pending' OR b.expires_at<=now() OR p.expires_at<=now() OR t.departure_at<=now() OR t.status<>'scheduled' THEN
    RAISE EXCEPTION 'Reserva expirada ou cancelada. Gere uma nova reserva.'; END IF;
  IF t.valid_until IS NOT NULL AND t.valid_until<=now() THEN RAISE EXCEPTION 'Horário vencido.'; END IF;
  IF EXISTS(SELECT 1 FROM tickets k JOIN fares f ON f.id=k.fare_id WHERE k.booking_id=b.id AND NOT transport_fare_applies(f,t)) THEN
    RAISE EXCEPTION 'Tarifa vencida ou indisponível.'; END IF;
  UPDATE bookings SET status='confirmed' WHERE id=b.id;
  UPDATE payments SET status='paid',paid_at=now() WHERE id=p.id;
  UPDATE tickets SET status='confirmed' WHERE booking_id=b.id RETURNING * INTO k;
  RETURN jsonb_build_object('ticket_id',k.id,'code',k.code,'status','confirmed');
END $$;
REVOKE ALL ON FUNCTION public.confirmar_pix_simulado(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.confirmar_pix_simulado(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.cancelar_reserva(_reserva uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE tid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Você precisa estar logado.'; END IF;
  SELECT trip_id INTO tid FROM bookings WHERE id=_reserva AND user_id=auth.uid();
  IF tid IS NULL THEN RAISE EXCEPTION 'Reserva não encontrada.'; END IF;
  PERFORM 1 FROM trips WHERE id=tid FOR UPDATE;
  UPDATE bookings SET status='cancelled' WHERE id=_reserva AND user_id=auth.uid() AND status='pending';
  IF FOUND THEN
    UPDATE tickets SET status='cancelled' WHERE booking_id=_reserva;
    UPDATE payments SET status='cancelled' WHERE booking_id=_reserva AND status='pending';
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.cancelar_reserva(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.cancelar_reserva(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.comprar_passagem(_viagem uuid,_tipo text,_nome text,_documento text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  RAISE EXCEPTION 'Atualize a página para usar a reserva e o pagamento de demonstração.';
END $$;

CREATE OR REPLACE FUNCTION public.simular_passo() RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r record;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Você precisa estar logado.'; END IF;
  FOR r IN
    SELECT p.embarcacao_id,p.lat,p.lng,d.latitude dlat,d.longitude dlng,o.latitude olat,o.longitude olng
    FROM posicoes p
    JOIN vessels v ON v.id=p.vessel_id
    JOIN routes route ON route.id=p.route_id
    JOIN ports d ON d.id=route.destination_port_id
    JOIN ports o ON o.id=route.origin_port_id
    WHERE p.is_demo AND v.is_demo AND route.is_demo
  LOOP
    IF sqrt(power(r.dlat-r.lat,2)+power(r.dlng-r.lng,2))<0.005 THEN
      UPDATE posicoes SET lat=r.olat,lng=r.olng,atualizado_em=now(),source='Simulação de movimento' WHERE embarcacao_id=r.embarcacao_id AND is_demo;
    ELSE
      UPDATE posicoes SET lat=r.lat+(r.dlat-r.lat)*0.1,lng=r.lng+(r.dlng-r.lng)*0.1,atualizado_em=now(),source='Simulação de movimento' WHERE embarcacao_id=r.embarcacao_id AND is_demo;
    END IF;
  END LOOP;
END $$;
REVOKE ALL ON FUNCTION public.simular_passo() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.simular_passo() TO authenticated;