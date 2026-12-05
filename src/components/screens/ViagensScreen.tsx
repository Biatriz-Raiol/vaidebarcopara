import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Clock, Info, Ship, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/app/States";
import { destinoQuery, viagensQuery } from "@/lib/queries";
import {
  diaCurto,
  diaDaSemana,
  formatarData,
  formatarHora,
  formatarValor,
  nomeCurto,
  rotuloTrajeto,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { AmbienteSelector, DemoNotice } from "@/components/app/DemoNotice";
import { DIAS_VISIVEIS, podeSimularCompra } from "@/lib/transport";
import { CompraDialog, type ViagemCompra } from "./CompraDialog";

type Sentido = "ida" | "volta";

export function ViagensScreen({ destinoId }: { destinoId: string }) {
  const [demo, setDemo] = useState(true);
  const { data: destino } = useSuspenseQuery(destinoQuery(destinoId));
  const { data: viagens } = useSuspenseQuery(viagensQuery(destinoId, demo));
  const [selecionada, setSelecionada] = useState<ViagemCompra | null>(null);
  const [sentido, setSentido] = useState<Sentido>("ida");
  const [diaEscolhido, setDiaEscolhido] = useState<string | null>(null);

  const sentidoAtivo: Sentido = sentido;

  // Sempre mostra uma semana (hoje + 6 dias), mesmo nos dias sem saídas.
  const semana = useMemo(() => {
    const agora = Date.now();
    return Array.from({ length: DIAS_VISIVEIS }, (_, i) => {
      const iso = new Date(agora + i * 86_400_000).toISOString();
      return { chave: formatarData(iso), iso, rotulo: i === 0 ? "Hoje" : i === 1 ? "Amanhã" : diaCurto(iso) };
    });
  }, []);

  const porDia = useMemo(() => {
    const grupos = new Map<string, typeof viagens>(semana.map((d) => [d.chave, []]));
    for (const v of viagens) {
      if ((v.sentido ?? "ida") !== sentidoAtivo) continue;
      grupos.get(formatarData(v.saida))?.push(v);
    }
    return semana.map((d) => ({ ...d, lista: grupos.get(d.chave) ?? [] }));
  }, [viagens, sentidoAtivo, semana]);

  const dia = porDia.find((d) => d.chave === diaEscolhido) ?? porDia.find((d) => d.lista.length > 0) ?? porDia[0];

  if (!destino) {
    return (
      <div className="space-y-4 py-6">
        <ErrorState erro="Destino não encontrado." />
        <div className="text-center">
          <Button asChild variant="link">
            <Link to="/destinos">Voltar aos destinos</Link>
          </Button>
        </div>
      </div>
    );
  }

  const trajetoDe = (st: Sentido) => {
    const v = viagens.find((x) => x.sentido === st);
    if (v) return { o: nomeCurto(v.origem), d: nomeCurto(v.destino) };
    return st === "ida" ? { o: "Belém", d: nomeCurto(destino.nome) } : { o: nomeCurto(destino.nome), d: "Belém" };
  };
  const trajeto = trajetoDe(sentidoAtivo);

  return (
    <>
      <Link
        to="/destinos"
        className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Destinos
      </Link>
      <h1 className="text-2xl font-bold md:text-3xl">{destino.nome}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {rotuloTrajeto(trajeto.o, trajeto.d)}
      </p>

      <aside className="mt-5 rounded-3xl border border-accent/30 bg-accent-soft p-5" aria-label="Informações importantes">
        <div className="flex items-center gap-2 text-primary-deep">
          <Info className="h-5 w-5 text-accent" aria-hidden="true" />
          <h2 className="text-base font-bold">Informações importantes</h2>
        </div>
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground">{destino.informacoes}</p>
      </aside>

      <h2 className="mb-3 mt-8 text-lg font-bold">Próximas viagens</h2>
      <AmbienteSelector demo={demo} onChange={(value) => { setDemo(value); setDiaEscolhido(null); }} />
      {demo && <DemoNotice />}

      <div className="mb-4 grid grid-cols-2 gap-1 rounded-full bg-secondary p-1" role="tablist" aria-label="Sentido">
          {(["ida", "volta"] as const).map((s) => (
            <Button variant="ghost"
              key={s}
              type="button"
              role="tab"
              aria-selected={sentidoAtivo === s}
              onClick={() => {
                setSentido(s);
                setDiaEscolhido(null);
              }}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition-colors",
                sentidoAtivo === s ? "bg-card text-primary shadow-soft" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span>{s === "ida" ? "Ida" : "Volta"}</span>
              <span className="hidden items-center gap-1 text-xs font-medium sm:inline-flex">
                · {trajetoDe(s).o}
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                {trajetoDe(s).d}
              </span>
            </Button>
          ))}
        </div>

      {(
        <>
          <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Dia da viagem">
            {porDia.map(({ chave: d, rotulo, lista }) => {
              const ativo = d === dia.chave;
              return (
                <Button variant="ghost"
                  key={d}
                  type="button"
                  role="tab"
                  aria-selected={ativo}
                  onClick={() => setDiaEscolhido(d)}
                  className={cn(
                    "flex min-w-[4.5rem] shrink-0 flex-col items-center rounded-2xl border-2 px-3 py-2 transition-colors",
                    ativo
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:border-accent/50",
                    lista.length === 0 && !ativo && "opacity-60",
                  )}
                >
                  <span className="text-xs font-medium">{rotulo}</span>
                  <span className="font-display text-base font-bold">{d}</span>
                </Button>
              );
            })}
          </div>

          <section aria-label={`Viagens de ${dia.chave}`}>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {diaDaSemana(dia.iso)} · {dia.chave} · {rotuloTrajeto(trajeto.o, trajeto.d)}
            </h3>
            {dia.lista.length === 0 && <EmptyState titulo="Sem saídas neste dia" texto="Escolha outra data da semana ou troque o sentido (Ida/Volta)." />}
            <ul className="grid gap-3 md:grid-cols-2">
              {dia.lista.map((v) => {
                const lotado = v.vagas <= 0;
                return (
                  <li key={v.id} className="rounded-3xl bg-card p-4 shadow-soft">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="flex items-center gap-1.5 font-display text-2xl font-bold">
                          <Clock className="h-5 w-5 text-primary" aria-hidden="true" />
                          {formatarHora(v.saida)}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                          <Ship className="h-3.5 w-3.5" aria-hidden="true" />
                          {v.embarcacao.nome} · {rotuloTrajeto(v.origem, v.destino)}
                        </p>
                      </div>
                      <span
                        className={
                          lotado
                            ? "inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground"
                            : "inline-flex items-center gap-1 rounded-full bg-success/10 px-3 py-1 text-xs font-semibold text-success"
                        }
                      >
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {lotado ? "Sem vagas" : `${v.vagas} ${v.vagas === 1 ? "vaga" : "vagas"}`}
                      </span>
                    </div>

                    {v.is_demo && <div className="mt-2"><DemoNotice compact /></div>}
                    <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
                      {v.tarifas.map((tarifa) => (
                        <div key={tarifa.id} className="rounded-2xl bg-secondary px-2 py-2">
                          <dt className="break-words text-[11px] font-medium text-muted-foreground">{tarifa.label}</dt>
                          <dd className="text-sm font-bold text-secondary-foreground">
                            {formatarValor(tarifa.amount)}
                          </dd>
                        </div>
                      ))}
                    </dl>
                    {!v.is_demo && <p className="mt-3 break-words text-xs text-muted-foreground">Fonte: {v.source} · válido até {v.valid_until ? formatarData(v.valid_until) : "—"}</p>}

                    <Button
                      className="mt-4 h-11 w-full rounded-full"
                      variant={lotado ? "secondary" : "default"}
                      disabled={!podeSimularCompra(v)}
                      onClick={() => setSelecionada(v)}
                    >
                      {lotado ? "Lotado" : !v.is_demo ? "Pagamento real indisponível" : v.tarifas.length === 0 ? "Sem tarifa válida" : "Comprar"}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}

      <CompraDialog
        viagem={selecionada}
        destinoId={destinoId}
        destinoNome={destino.nome}
        onClose={() => setSelecionada(null)}
      />
    </>
  );
}
