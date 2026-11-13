-- DESTINOS
CREATE TABLE public.destinos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  informacoes text NOT NULL DEFAULT '',
  lat double precision NOT NULL,
  lng double precision NOT NULL
);
GRANT SELECT ON public.destinos TO anon, authenticated;
GRANT ALL ON public.destinos TO service_role;
ALTER TABLE public.destinos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Destinos são públicos" ON public.destinos FOR SELECT TO anon, authenticated USING (true);

-- EMBARCACOES
CREATE TABLE public.embarcacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  capacidade integer NOT NULL CHECK (capacidade > 0),
  destino_id uuid NOT NULL REFERENCES public.destinos(id) ON DELETE CASCADE
);
GRANT SELECT ON public.embarcacoes TO anon, authenticated;
GRANT ALL ON public.embarcacoes TO service_role;
ALTER TABLE public.embarcacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Embarcações são públicas" ON public.embarcacoes FOR SELECT TO anon, authenticated USING (true);

-- VIAGENS
CREATE TABLE public.viagens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  destino_id uuid NOT NULL REFERENCES public.destinos(id) ON DELETE CASCADE,
  embarcacao_id uuid NOT NULL REFERENCES public.embarcacoes(id) ON DELETE CASCADE,
  saida timestamptz NOT NULL,
  preco_adulto numeric(10,2) NOT NULL CHECK (preco_adulto >= 0),
  preco_crianca numeric(10,2) NOT NULL CHECK (preco_crianca >= 0),
  preco_idoso numeric(10,2) NOT NULL CHECK (preco_idoso >= 0),
  vagas integer NOT NULL CHECK (vagas >= 0)
);
CREATE INDEX viagens_destino_saida_idx ON public.viagens (destino_id, saida);
GRANT SELECT ON public.viagens TO anon, authenticated;
GRANT ALL ON public.viagens TO service_role;
ALTER TABLE public.viagens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Viagens são públicas" ON public.viagens FOR SELECT TO anon, authenticated USING (true);

-- PASSAGENS
CREATE TABLE public.passagens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  viagem_id uuid NOT NULL REFERENCES public.viagens(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('adulto','crianca','idoso')),
  nome_passageiro text NOT NULL,
  documento text NOT NULL,
  valor numeric(10,2) NOT NULL CHECK (valor >= 0),
  status text NOT NULL DEFAULT 'confirmada',
  criado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX passagens_user_idx ON public.passagens (user_id, criado_em DESC);
GRANT SELECT ON public.passagens TO authenticated;
GRANT ALL ON public.passagens TO service_role;
ALTER TABLE public.passagens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Dono lê suas passagens" ON public.passagens FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- POSICOES
CREATE TABLE public.posicoes (
  embarcacao_id uuid PRIMARY KEY REFERENCES public.embarcacoes(id) ON DELETE CASCADE,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.posicoes TO anon, authenticated;
GRANT ALL ON public.posicoes TO service_role;
ALTER TABLE public.posicoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Posições são públicas" ON public.posicoes FOR SELECT TO anon, authenticated USING (true);
ALTER PUBLICATION supabase_realtime ADD TABLE public.posicoes;

-- FUNÇÃO: comprar_passagem
CREATE OR REPLACE FUNCTION public.comprar_passagem(
  _viagem uuid, _tipo text, _nome text, _documento text
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_viagem public.viagens%ROWTYPE;
  v_valor numeric(10,2);
  v_id uuid;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Você precisa estar logado para comprar uma passagem.';
  END IF;
  IF _tipo IS NULL OR _tipo NOT IN ('adulto','crianca','idoso') THEN
    RAISE EXCEPTION 'Tipo de passagem inválido.';
  END IF;
  IF _nome IS NULL OR length(trim(_nome)) < 2 OR length(_nome) > 120 THEN
    RAISE EXCEPTION 'Informe o nome do passageiro.';
  END IF;
  IF _documento IS NULL OR length(trim(_documento)) < 3 OR length(_documento) > 40 THEN
    RAISE EXCEPTION 'Informe um documento válido.';
  END IF;

  SELECT * INTO v_viagem FROM public.viagens WHERE id = _viagem FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Viagem não encontrada.';
  END IF;
  IF v_viagem.saida <= now() THEN
    RAISE EXCEPTION 'Esta viagem já saiu. Escolha outro horário.';
  END IF;
  IF v_viagem.vagas <= 0 THEN
    RAISE EXCEPTION 'Não há mais vagas nesta viagem.';
  END IF;

  v_valor := CASE _tipo
    WHEN 'adulto' THEN v_viagem.preco_adulto
    WHEN 'crianca' THEN v_viagem.preco_crianca
    ELSE v_viagem.preco_idoso
  END;

  INSERT INTO public.passagens (user_id, viagem_id, tipo, nome_passageiro, documento, valor)
  VALUES (v_user, _viagem, _tipo, trim(_nome), trim(_documento), v_valor)
  RETURNING id INTO v_id;

  UPDATE public.viagens SET vagas = vagas - 1 WHERE id = _viagem;

  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.comprar_passagem(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.comprar_passagem(uuid, text, text, text) TO authenticated;

-- FUNÇÃO: simular_passo
CREATE OR REPLACE FUNCTION public.simular_passo()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r record;
  origem_lat constant double precision := -1.4505;
  origem_lng constant double precision := -48.5040;
BEGIN
  FOR r IN
    SELECT p.embarcacao_id, p.lat, p.lng, d.lat AS dlat, d.lng AS dlng
    FROM public.posicoes p
    JOIN public.embarcacoes e ON e.id = p.embarcacao_id
    JOIN public.destinos d ON d.id = e.destino_id
  LOOP
    IF sqrt(power(r.dlat - r.lat, 2) + power(r.dlng - r.lng, 2)) < 0.005 THEN
      UPDATE public.posicoes
        SET lat = origem_lat, lng = origem_lng, atualizado_em = now()
        WHERE embarcacao_id = r.embarcacao_id;
    ELSE
      UPDATE public.posicoes
        SET lat = r.lat + (r.dlat - r.lat) * 0.1,
            lng = r.lng + (r.dlng - r.lng) * 0.1,
            atualizado_em = now()
        WHERE embarcacao_id = r.embarcacao_id;
    END IF;
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.simular_passo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.simular_passo() TO authenticated;

-- DADOS INICIAIS
INSERT INTO public.destinos (id, nome, descricao, informacoes, lat, lng) VALUES
('11111111-1111-1111-1111-111111111111', 'Ilha de Cotijuba',
 'Praias de água doce, areia clara e passeios de bondinho. A maior ilha da região insular de Belém.',
 'Crianças até 5 anos não pagam (é obrigatório apresentar documento com foto ou certidão de nascimento). Idosos com 60 anos ou mais têm gratuidade mediante apresentação de documento oficial com foto.',
 -1.2225, -48.6128),
('22222222-2222-2222-2222-222222222222', 'Ilha do Combu',
 'Floresta, igarapés e restaurantes à beira do rio Guamá, pertinho de Belém. Famosa pelo chocolate artesanal.',
 'Crianças até 5 anos não pagam (é obrigatório apresentar documento com foto ou certidão de nascimento). Idosos com 60 anos ou mais têm gratuidade mediante apresentação de documento oficial com foto.',
 -1.4850, -48.4560);

INSERT INTO public.embarcacoes (id, nome, capacidade, destino_id) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Barco Cotijuba', 40, '11111111-1111-1111-1111-111111111111'),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Barco Combu', 40, '22222222-2222-2222-2222-222222222222');

INSERT INTO public.posicoes (embarcacao_id, lat, lng) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', -1.4505, -48.5040),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', -1.4505, -48.5040);

INSERT INTO public.viagens (destino_id, embarcacao_id, saida, preco_adulto, preco_crianca, preco_idoso, vagas)
SELECT b.destino_id, b.embarcacao_id,
       ((dia + hora) AT TIME ZONE 'America/Belem'),
       b.adulto, b.crianca, b.idoso, 40
FROM (VALUES
  ('11111111-1111-1111-1111-111111111111'::uuid, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, 15.00, 7.50, 0.00),
  ('22222222-2222-2222-2222-222222222222'::uuid, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid, 20.00, 10.00, 0.00)
) AS b(destino_id, embarcacao_id, adulto, crianca, idoso)
CROSS JOIN generate_series(0, 7) AS g(n)
CROSS JOIN LATERAL (SELECT ((now() AT TIME ZONE 'America/Belem')::date + g.n)::timestamp AS dia) d
CROSS JOIN (VALUES (time '08:00'), (time '10:00'), (time '14:00')) AS h(hora);