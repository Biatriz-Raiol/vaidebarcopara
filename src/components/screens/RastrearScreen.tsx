import { useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, Loader2, Navigation, Satellite, Ship } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LoadingState, PageTitle } from "@/components/app/States";
import { supabase } from "@/integrations/supabase/client";
import { frotaQuery, gpsQuery, posicoesQuery, rotasQuery } from "@/lib/queries";
import { AmbienteSelector, DemoNotice } from "@/components/app/DemoNotice";
import { formatarData, formatarHora, mensagemAmigavel } from "@/lib/format";
import { posicaoDesatualizada } from "@/lib/transport";

const BoatMap = lazy(() => import("./BoatMap"));

export function RastrearScreen() {
  const queryClient = useQueryClient();
  const { data: frota } = useSuspenseQuery(frotaQuery);
  const { data: posicoes } = useSuspenseQuery(posicoesQuery);
  const { data: rotas } = useSuspenseQuery(rotasQuery);
  const [demo, setDemo] = useState(true);
  const [simulando, setSimulando] = useState(false);
  const [montado, setMontado] = useState(false);
  const { data: gps = [] } = useQuery({ ...gpsQuery, refetchInterval: 30_000 });
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    async function gerar() {
      await supabase.rpc("atualizar_gps_simulado");
      setAgora(Date.now());
      void queryClient.invalidateQueries({ queryKey: gpsQuery.queryKey });
    }
    void gerar();
    const id = setInterval(() => void gerar(), 30_000);
    return () => clearInterval(id);
  }, [queryClient]);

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
    const g = gps.find((p) => p.trip?.vessel_id === b.id && p.is_demo === demo);
    const antiga = posicoes.find((p) => p.vessel_id === b.id && p.is_demo === demo);
    const pos = g ? { lat: g.lat, lng: g.lng, atualizado_em: g.timestamp, is_demo: g.is_demo, source: g.source } : antiga;
    const rota = rotas.find((r) => r.id === (g?.trip?.route_id ?? antiga?.route_id) && r.is_demo === demo);
    return { id: b.id, nome: b.name, origem: rota?.origem ?? null, destino: rota?.destino ?? null, pos, gps: !!g };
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
      {demo && <p className="mb-3 flex items-center gap-2 rounded-2xl bg-accent-soft px-3 py-2 text-sm text-primary-deep"><Satellite className="h-4 w-4 text-accent" aria-hidden="true" />GPS simulado: as posições são geradas automaticamente ao longo do trajeto entre os portos.</p>}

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
              {b.pos && posicaoDesatualizada(b.pos.atualizado_em, agora) && <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-warning"><AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />Posição desatualizada · última às {formatarHora(b.pos.atualizado_em)} de {formatarData(b.pos.atualizado_em)}</p>}
              {b.gps && <p className="text-xs text-muted-foreground">GPS simulado</p>}
              {b.pos?.is_demo && <DemoNotice compact />}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
