import { Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { CalendarDays, Clock } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { EmptyState, PageTitle } from "@/components/app/States";
import { DemoNotice } from "@/components/app/DemoNotice";
import { supabase } from "@/integrations/supabase/client";
import { passagensQuery } from "@/lib/queries";
import { rotuloTrajeto, formatarData, formatarHora, formatarValor, mensagemAmigavel } from "@/lib/format";
import { PRAZO_CANCELAMENTO_HORAS, podeCancelarPassagem, prazoCancelamento, segundosRestantes } from "@/lib/transport";
import { PixPagamento } from "./PixPagamento";

type PagamentoAberto = { reservaId: string; payload: string; expiresAt: string; amount: number; isDemo: boolean };

export function PassagensScreen() {
  const { data: passagens } = useSuspenseQuery(passagensQuery);
  const queryClient = useQueryClient();
  const [pagamento, setPagamento] = useState<PagamentoAberto | null>(null);
  const [cancelando, setCancelando] = useState<{ id: string; valor: number } | null>(null);
  const [processando, setProcessando] = useState(false);
  async function cancelar(id: string, estorno = 0) {
    setProcessando(true);
    const { error } = await supabase.rpc("cancelar_reserva", { _reserva: id });
    setProcessando(false); setCancelando(null);
    if (error) { toast.error(mensagemAmigavel(error)); return; }
    toast.success(estorno > 0 ? `Passagem cancelada. Estorno de ${formatarValor(estorno)} registrado.` : "Passagem cancelada.");
    await Promise.all([queryClient.invalidateQueries({ queryKey: ["passagens"] }), queryClient.invalidateQueries({ queryKey: ["viagens"] })]);
  }
  return <>
    <PageTitle titulo="Minhas passagens" subtitulo="Suas reservas e bilhetes de embarque." />
    {passagens.some((p) => p.is_demo) && <DemoNotice />}
    {passagens.length === 0 ? <EmptyState titulo="Você ainda não tem passagens" texto="Escolha um destino e garanta seu lugar no próximo barco." acao={<Button asChild className="mt-2 rounded-full"><Link to="/destinos">Ver destinos</Link></Button>} /> :
      <ul className="grid gap-4 md:grid-cols-2">{passagens.map((p) => {
        const reserva = p.reserva;
        const viagem = reserva?.viagem;
        const rota = viagem?.rota;
        const pix = reserva?.pagamentos.find((payment) => payment.status === "pending");
        const pendente = reserva?.status === "pending";
        const expirado = pendente && segundosRestantes(reserva?.expires_at ?? null) === 0;
        const confirmada = reserva?.status === "confirmed" && p.status === "confirmed";
        const noPrazo = !!viagem && podeCancelarPassagem(viagem.departure_at);
        const limite = viagem ? prazoCancelamento(viagem.departure_at).toISOString() : null;
        const estornado = reserva?.pagamentos.some((x) => x.status === "refunded") ?? false;
        const status = expirado ? "Expirada" : p.status === "confirmed" ? "Confirmada" : p.status === "pending" ? "Aguardando Pix" : "Cancelada";
        return <li key={p.id} className="overflow-hidden rounded-3xl bg-card shadow-soft">
          <div className="flex items-center justify-between gap-3 bg-ocean px-5 py-3 text-primary-foreground"><span className="min-w-0 break-words text-lg font-bold">{rota?.destino?.name ?? "Destino"}</span><span className="shrink-0 text-xs font-semibold">{status}</span></div>
          <div className="p-5">{p.is_demo && <DemoNotice compact />}
            <div className="mt-3 flex flex-wrap gap-4">
              <div className="min-w-0 flex-1 space-y-2 text-sm">
                <p className="font-semibold text-primary">{rotuloTrajeto(rota?.origem?.name ?? "Origem", rota?.destino?.name ?? "Destino")}</p>
                {viagem && <p className="flex flex-wrap gap-3 font-semibold"><span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4 text-primary" />{formatarData(viagem.departure_at)}</span><span className="inline-flex items-center gap-1"><Clock className="h-4 w-4 text-primary" />{formatarHora(viagem.departure_at)}</span></p>}
                <p className="break-words"><span className="text-muted-foreground">Passageiro: </span>{p.passenger_name}</p>
                <p><span className="text-muted-foreground">Tipo: </span>{p.tarifa?.passenger_label ?? p.passenger_category}</p>
                <p><span className="text-muted-foreground">Valor: </span><strong>{formatarValor(p.charged_amount)}</strong></p>
                {p.fare_source && <p className="break-words text-xs text-muted-foreground">Fonte da tarifa: {p.fare_source}{p.fare_valid_until && ` · ${formatarData(p.fare_valid_until)}`}</p>}
                {p.departure_source && <p className="break-words text-xs text-muted-foreground">Fonte do horário: {p.departure_source}{p.departure_valid_until && ` · ${formatarData(p.departure_valid_until)}`}</p>}
              </div>
              {p.status === "confirmed" && <div className="flex shrink-0 flex-col items-center gap-1.5"><div className="rounded-2xl border border-border bg-card p-2 text-primary-deep"><QRCodeSVG value={p.code} size={96} fgColor="currentColor" bgColor="transparent" /></div><span className="font-mono text-xs font-bold text-primary">{p.code}</span></div>}
            </div>
            {estornado && p.status === "cancelled" && <p className="mt-3 rounded-2xl bg-secondary px-4 py-2 text-sm font-semibold text-primary">Valor estornado: {formatarValor(Number(p.charged_amount))}</p>}
            {confirmada && reserva && viagem && limite && <div className="mt-4 space-y-2 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">{noPrazo ? `Você pode cancelar${Number(p.charged_amount) > 0 ? " com estorno" : ""} até ${formatarData(limite)} às ${formatarHora(limite)}.` : `Prazo de cancelamento encerrado (até ${PRAZO_CANCELAMENTO_HORAS} h antes da saída).`}</p>
              <Button variant="outline" className="w-full rounded-full" disabled={!noPrazo || processando} onClick={() => setCancelando({ id: reserva.id, valor: Number(p.charged_amount) })}>{Number(p.charged_amount) > 0 ? "Cancelar e estornar" : "Cancelar passagem"}</Button>
            </div>}
            {pendente && reserva && <div className="mt-4 flex gap-2">
              {!expirado && pix?.pix_payload && pix.expires_at && <Button className="flex-1 rounded-full" onClick={() => setPagamento({ reservaId: reserva.id, payload: pix.pix_payload ?? "", expiresAt: pix.expires_at ?? "", amount: pix.amount, isDemo: pix.is_demo })}>Continuar Pix</Button>}
              <Button variant="outline" className="rounded-full" onClick={() => void cancelar(reserva.id)}>Cancelar reserva</Button>
            </div>}
          </div>
        </li>;
      })}</ul>}
    <AlertDialog open={!!cancelando} onOpenChange={(open) => !open && !processando && setCancelando(null)}><AlertDialogContent className="rounded-3xl">
      <AlertDialogHeader><AlertDialogTitle>Cancelar esta passagem?</AlertDialogTitle>
        <AlertDialogDescription>{cancelando && cancelando.valor > 0 ? `O valor de ${formatarValor(cancelando.valor)} será estornado e a vaga volta a ficar disponível.` : "A vaga volta a ficar disponível. Esta ação não pode ser desfeita."}</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel className="rounded-full" disabled={processando}>Manter passagem</AlertDialogCancel>
        <AlertDialogAction className="rounded-full" disabled={processando} onClick={(e) => { e.preventDefault(); if (cancelando) void cancelar(cancelando.id, cancelando.valor); }}>Sim, cancelar</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
    <Dialog open={!!pagamento} onOpenChange={(open) => !open && setPagamento(null)}><DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-md"><DialogHeader><DialogTitle>Pagamento via Pix</DialogTitle><DialogDescription>Reserva de passagem</DialogDescription></DialogHeader>
      {pagamento && <PixPagamento {...pagamento} onConfirmado={() => setPagamento(null)} />}
    </DialogContent></Dialog>
  </>;
}
