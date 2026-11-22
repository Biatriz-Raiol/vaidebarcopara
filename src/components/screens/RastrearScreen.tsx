import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Loader2, Navigation, Ship } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LoadingState, PageTitle } from "@/components/app/States";
import { supabase } from "@/integrations/supabase/client";
import { frotaQuery, posicoesQuery, rotasQuery } from "@/lib/queries";
import { AmbienteSelector, DemoNotice } from "@/components/app/DemoNotice";
import { formatarHora, mensagemAmigavel } from "@/lib/format";

const BoatMap = lazy(() => import("./BoatMap"));

export function RastrearScreen() {
  const queryClient = useQueryClient();
  const { data: frota } = useSuspenseQuery(frotaQuery);
  const { data: posicoes } = useSuspenseQuery(posicoesQuery);
  const { data: rotas } = useSuspenseQuery(rotasQuery);
  const [demo, setDemo] = useState(true);
  const [simulando, setSimulando] = useState(false);
  const [montado, setMontado] = useState(false);

  useEffect(() => setMontado(true), []);

  useEffect(() => {
    const channel = supabase
      .channel(`posicoes-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "posicoes" }, () => {
        void queryClient.invalidateQueries({ queryKey: posicoesQuery.queryKey });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  async function simular() {
    setSimulando(true);
    const { error } = await supabase.rpc("simular_passo");
    setSimulando(false);
    if (error) {
      toast.error(mensagemAmigavel(error, "Não foi possível simular o movimento."));
      return;
    }
    // Garante a atualização mesmo se o tempo real demorar
    queryClient.invalidateQueries({ queryKey: posicoesQuery.queryKey });
  }

  const barcos = frota.filter((b) => b.is_demo === demo).map((b) => {
    const pos = posicoes.find((p) => p.vessel_id === b.id && p.is_demo === demo);
    const rota = rotas.find((r) => r.id === pos?.route_id && r.is_demo === demo);
    return { id: b.id, nome: b.name, origem: rota?.origem ?? null, destino: rota?.destino ?? null, pos };
  });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageTitle titulo="Rastrear barco" subtitulo={demo ? "Posições simuladas das embarcações." : "Últimas posições recebidas das embarcações."} />
        {demo && <Button variant="accent" onClick={simular} disabled={simulando || barcos.length === 0} className="mb-5 rounded-full">
          {simulando ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Navigation aria-hidden="true" />}
          Simular movimento
        </Button>}
      </div>
      <AmbienteSelector demo={demo} onChange={setDemo} />
      {demo && <DemoNotice />}

      <div className="relative z-0 h-[55vh] min-h-[320px] overflow-hidden rounded-3xl bg-secondary shadow-soft">
        {montado ? (
          <Suspense fallback={<LoadingState texto="Carregando mapa..." />}>
            <BoatMap barcos={barcos} />
          </Suspense>
        ) : (
          <LoadingState texto="Carregando mapa..." />
        )}
      </div>

      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {barcos.map((b) => (
          <li key={b.id} className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-soft">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Ship className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold">{b.nome}</p>
              <p className="text-xs text-muted-foreground">
                {b.destino ? `Rumo a ${b.destino.name}` : "Posição indisponível"}
                {b.pos && ` · atualizado às ${formatarHora(b.pos.atualizado_em)}`}
              </p>
              {b.pos?.is_demo && <DemoNotice compact />}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
