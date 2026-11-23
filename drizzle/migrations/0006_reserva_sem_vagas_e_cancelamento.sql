DO $mig$ DECLARE d text; BEGIN
 d := pg_get_functiondef('public.reservar_passagem(uuid,uuid,text,text,uuid,date)'::regprocedure);
 EXECUTE replace(d, 'Não há mais vagas nesta viagem.', 'Sem vagas: esta viagem está lotada.');
 d := pg_get_functiondef('public.transport_validate()'::regprocedure);
 EXECUTE replace(d, 'Não há mais vagas nesta viagem.', 'Sem vagas: esta viagem está lotada.');
END $mig$;

CREATE OR REPLACE FUNCTION public.cancelar_reserva(_reserva uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $f$ DECLARE tid uuid; t trips%ROWTYPE; b bookings%ROWTYPE; BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Você precisa estar logado.'; END IF;
 SELECT trip_id INTO tid FROM bookings WHERE id=_reserva AND user_id=auth.uid();
 IF tid IS NULL THEN RAISE EXCEPTION 'Reserva não encontrada.'; END IF;
 SELECT * INTO t FROM trips WHERE id=tid FOR UPDATE;
 SELECT * INTO b FROM bookings WHERE id=_reserva FOR UPDATE;
 IF b.status='cancelled' THEN RETURN; END IF;
 IF b.status NOT IN ('pending','confirmed') THEN RAISE EXCEPTION 'Esta reserva não pode ser cancelada.'; END IF;
 IF b.status='confirmed' AND t.departure_at<=now() THEN RAISE EXCEPTION 'Não é possível cancelar após a partida.'; END IF;
 UPDATE bookings SET status='cancelled' WHERE id=b.id;
 UPDATE tickets SET status='cancelled' WHERE booking_id=b.id;
 UPDATE payments SET status=CASE WHEN status='paid' THEN 'refunded' ELSE 'cancelled' END WHERE booking_id=b.id AND status IN ('pending','paid');
END $f$;