import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, Clock } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageTitle } from "@/components/app/States";
import { passagensQuery } from "@/lib/queries";
import { codigoCurto, rotuloTrajeto, formatarData, formatarHora, formatarValor, rotuloTipo } from "@/lib/format";

export function PassagensScreen() {
  const { data: passagens } = useSuspenseQuery(passagensQuery);

  return (
    <>
      <PageTitle titulo="Minhas passagens" subtitulo="Apresente o QR Code no embarque." />
      {passagens.length === 0 ? (
        <EmptyState
          titulo="Você ainda não tem passagens"
          texto="Escolha um destino e garanta seu lugar no próximo barco."
          acao={
            <Button asChild className="mt-2 rounded-full">
              <Link to="/destinos">Ver destinos</Link>
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {passagens.map((p) => {
            const codigo = codigoCurto(p.id);
            const saida = p.viagem?.saida;
            return (
              <li key={p.id} className="overflow-hidden rounded-3xl bg-card shadow-soft">
                <div className="flex items-center justify-between bg-ocean px-5 py-3 text-primary-foreground">
                  <span className="font-display text-lg font-bold">{p.viagem?.destino?.nome ?? "Destino"}</span>
                  <span className="rounded-full bg-primary-foreground/15 px-3 py-0.5 text-xs font-semibold capitalize">
                    {p.status}
                  </span>
                </div>
                <div className="flex gap-4 p-5">
                  <div className="min-w-0 flex-1 space-y-2 text-sm">
                    <p className="font-semibold text-primary">
                      {rotuloTrajeto(p.viagem?.sentido, p.viagem?.destino?.nome ?? "Destino")}
                    </p>
                    {saida && (
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
                          {formatarData(saida)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                          {formatarHora(saida)}
                        </span>
                      </p>
                    )}
                    <p className="truncate">
                      <span className="text-muted-foreground">Passageiro: </span>
                      {p.nome_passageiro}
                    </p>
                    <p>
                      <span className="text-muted-foreground">Tipo: </span>
                      {rotuloTipo(p.tipo)}
                    </p>
                    <p>
                      <span className="text-muted-foreground">Valor: </span>
                      <strong>{formatarValor(Number(p.valor))}</strong>
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-center gap-1.5">
                    <div className="rounded-2xl border border-border bg-card p-2 text-primary-deep">
                      <QRCodeSVG value={codigo} size={96} fgColor="currentColor" bgColor="transparent" />
                    </div>
                    <span className="font-mono text-sm font-bold tracking-widest text-primary">{codigo}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
