-- Catalog data is only shown inside the signed-in area of the app.
DROP POLICY IF EXISTS "Destinos são públicos" ON public.destinos;
DROP POLICY IF EXISTS "Embarcações são públicas" ON public.embarcacoes;
DROP POLICY IF EXISTS "Viagens são públicas" ON public.viagens;
DROP POLICY IF EXISTS "Posições são públicas" ON public.posicoes;

REVOKE ALL ON public.destinos FROM anon;
REVOKE ALL ON public.embarcacoes FROM anon;
REVOKE ALL ON public.viagens FROM anon;
REVOKE ALL ON public.posicoes FROM anon;

GRANT SELECT ON public.destinos TO authenticated;
GRANT SELECT ON public.embarcacoes TO authenticated;
GRANT SELECT ON public.viagens TO authenticated;
GRANT SELECT ON public.posicoes TO authenticated;

CREATE POLICY "Usuários logados leem destinos"
  ON public.destinos FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Usuários logados leem embarcações"
  ON public.embarcacoes FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Usuários logados leem posições"
  ON public.posicoes FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Trips: upcoming departures, plus past trips the user holds a ticket for.
CREATE POLICY "Usuários logados leem viagens futuras ou suas"
  ON public.viagens FOR SELECT TO authenticated
  USING (
    auth.uid() IS NOT NULL
    AND (
      saida > now()
      OR EXISTS (
        SELECT 1 FROM public.passagens p
        WHERE p.viagem_id = viagens.id AND p.user_id = auth.uid()
      )
    )
  );