/*
# Vai de Barco — demo seed data

1. What this does
- Seeds demonstration data (is_demo = true everywhere): one operator, three ports
  (Belém + Cotijuba + Combu), two vessels, four routes (ida/volta per island),
  fares, free-pass rules, trips for the next 7 days and vessel map positions.
- Fares: Cotijuba R$ 10 weekdays / R$ 15 weekend, Combu R$ 12 daily;
  children half price, seniors free (60+, document required).
- Demo trips keep source/valid_until NULL — no invented sources or validity dates.

2. Notes
- All ids are looked up by stable names, never hardcoded uuids.
- The operator insert runs first; a previous failed attempt did not commit anything
  (the whole migration rolls back on error).
*/

INSERT INTO public.operators(name, pix_simulation_key, pix_merchant_name, pix_merchant_city, is_demo)
VALUES ('Operação não verificada', 'simulacao@vaidebarco.app', 'VAI DE BARCO', 'BELEM', true);

INSERT INTO public.ports(name, is_destination, description, information, latitude, longitude, image_url, is_demo) VALUES
('Belém', false, 'Terminal hidroviário de Belém.', 'Embarque pelo terminal hidroviário. Chegue com 30 minutos de antecedência.', -1.4505, -48.5040, null, true),
('Ilha de Cotijuba', true, 'Praias de água doce, areia clara e passeios de bondinho. A maior ilha da região insular de Belém.', 'Crianças até 5 anos não pagam (é obrigatório apresentar documento com selo ou certidão de nascimento). Idosos com 60 anos ou mais têm gratuidade mediante apresentação de documento oficial com foto.', -1.2225, -48.6128, '/media/destino-cotijuba.jpg', true),
('Ilha do Combu', true, 'Floresta, igarapés e restaurantes à beira do rio Guamá, pertinho de Belém. Famosa pelo chocolate artesanal.', 'Crianças até 5 anos não pagam (é obrigatório apresentar documento com selo ou certidão de nascimento). Idosos com 60 anos ou mais têm gratuidade mediante apresentação de documento oficial com foto.', -1.4850, -48.4560, '/media/destino-combu.jpg', true);

INSERT INTO public.vessels(operator_id, name, capacity, is_demo)
SELECT o.id, v.name, v.capacity, true
FROM public.operators o
CROSS JOIN (VALUES ('Barco Cotijuba', 40), ('Barco Combu', 40)) AS v(name, capacity);

INSERT INTO public.routes(operator_id, origin_port_id, destination_port_id, name, is_demo)
SELECT o.id, origem.id, destino.id, origem.name || ' → ' || destino.name, true
FROM public.operators o
JOIN public.ports origem ON origem.name = 'Belém'
JOIN public.ports destino ON destino.name IN ('Ilha de Cotijuba', 'Ilha do Combu');

INSERT INTO public.fares(route_id, passenger_category, passenger_label, amount, weekdays, is_demo)
SELECT r.id, x.category, x.label, x.amount, x.dias, true
FROM public.routes r
JOIN public.ports dp ON dp.id = r.destination_port_id
CROSS JOIN (VALUES
  ('Ilha de Cotijuba','adulto','Adulto',10.00,ARRAY[1,2,3,4,5]),
  ('Ilha de Cotijuba','adulto','Adulto',15.00,ARRAY[0,6]),
  ('Ilha de Cotijuba','crianca','Criança',5.00,ARRAY[1,2,3,4,5]),
  ('Ilha de Cotijuba','crianca','Criança',7.50,ARRAY[0,6]),
  ('Ilha do Combu','adulto','Adulto',12.00,ARRAY[0,1,2,3,4,5,6]),
  ('Ilha do Combu','crianca','Criança',6.00,ARRAY[0,1,2,3,4,5,6])
) AS x(destino, category, label, amount, dias)
WHERE dp.name = x.destino;

INSERT INTO public.fares(route_id, passenger_category, passenger_label, amount, weekdays, document_required, is_demo)
SELECT r.id, 'idoso', 'Idoso', 0.00, ARRAY[0,1,2,3,4,5,6], true, true FROM public.routes r;

INSERT INTO public.free_pass_rules(route_id, passenger_category, minimum_age, maximum_age, document_required, description, is_demo)
SELECT r.id, 'idoso', 60, NULL, true, 'Gratuidade para idosos mediante documento oficial com foto (demonstração).', true FROM public.routes r;

INSERT INTO public.free_pass_rules(route_id, passenger_category, minimum_age, maximum_age, document_required, description, is_demo)
SELECT r.id, 'crianca', NULL, 5, true, 'Crianças até 5 anos não pagam, mediante documento com foto ou certidão de nascimento (demonstração).', true FROM public.routes r;

INSERT INTO public.trips(route_id, vessel_id, departure_at, total_seats, fare_id, is_demo)
SELECT r.id, v.id, dep.departure, v.capacity, f.id, true
FROM public.routes r
JOIN public.ports op ON op.id = r.origin_port_id
JOIN public.ports dp ON dp.id = r.destination_port_id
JOIN (VALUES ('Ilha de Cotijuba','Barco Cotijuba'),('Ilha do Combu','Barco Combu')) AS mv(destino, vessel)
  ON mv.destino = dp.name
JOIN public.vessels v ON v.name = mv.vessel
CROSS JOIN generate_series(0, 6) AS g(n)
CROSS JOIN LATERAL (
  SELECT unnest(CASE WHEN op.name = 'Belém' THEN ARRAY[time '08:00', time '14:00'] ELSE ARRAY[time '10:00', time '16:00'] END) AS hora
) AS h
CROSS JOIN LATERAL (
  SELECT (((now() AT TIME ZONE 'America/BELEM')::date + g.n)::timestamp + h.hora) AT TIME ZONE 'America/Belem' AS departure
) AS dep
JOIN LATERAL (
  SELECT f2.id FROM public.fares f2
  WHERE f2.route_id = r.id AND f2.passenger_category = 'adulto' AND f2.active AND f2.applies_on IS NULL
    AND extract(dow FROM dep.departure AT TIME ZONE 'America/Belem')::integer = ANY(f2.weekdays)
  LIMIT 1
) AS f ON true
WHERE dep.departure > now();

INSERT INTO public.posicoes(embarcacao_id, vessel_id, route_id, lat, lng, is_demo, source)
SELECT v.id, v.id, r.id, -1.4505, -48.5040, true, 'Posição inicial de demonstração'
FROM public.vessels v
JOIN (VALUES ('Barco Cotijuba','Ilha de Cotijuba'),('Barco Combu','Ilha do Combu')) AS mv(vessel, destino) ON mv.vessel = v.name
JOIN public.ports dp ON dp.name = mv.destino
JOIN public.routes r ON r.destination_port_id = dp.id
JOIN public.ports op ON op.id = r.origin_port_id AND op.name = 'Belém';