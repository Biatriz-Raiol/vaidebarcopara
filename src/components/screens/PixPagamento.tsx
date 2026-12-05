import { useQueryClient } from "@tanstack/react-query";
import { Check, Copy, Info, Loader2, Timer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { formatarValor, mensagemAmigavel } from "@/lib/format";
import { confirmacaoSchema, segundosRestantes } from "@/lib/transport";

export function PixPagamento({ reservaId, payload, expiresAt, amount, isDemo, onConfirmado, onRenovar }: {
  reservaId: string; payload: string; expiresAt: string; amount: number; isDemo: boolean;
  onConfirmado: (code: string) => void; onRenovar?: () => void;
}) {
  const queryClient = useQueryClient();
  const [restante, setRestante] = useState(() => segundosRestantes(expiresAt));
  const [copiado, setCopiado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => {
    setRestante(segundosRestantes(expiresAt));
    const timer = setInterval(() => setRestante(segundosRestantes(expiresAt)), 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  async function confirmar() {
    if (!isDemo || enviando) return;
    setEnviando(true); setErro(null);
    try {
      const { data, error } = await supabase.rpc("confirmar_pix_simulado", { _reserva: reservaId });
      if (error) throw error;
      const confirmacao = confirmacaoSchema.parse(data);
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["passagens"] }), queryClient.invalidateQueries({ queryKey: ["viagens"] })]);
      toast.success("Pagamento confirmado! Sua passagem está em Minhas passagens."); onConfirmado(confirmacao.code);
    } catch (error) { setErro(mensagemAmigavel(error, "Não foi possível confirmar o pagamento.")); }
    finally { setEnviando(false); }
  }

  async function copiar() {
    try { await navigator.clipboard.writeText(payload); setCopiado(true); }
    catch { toast.error("Selecione o código e copie manualmente."); }
  }

  return <div className="space-y-4">
    <aside role="status" className="flex gap-2 border-l-4 border-accent bg-accent-soft px-4 py-3 text-sm text-primary-deep">
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p><strong>Pix demonstrativo.</strong> Nenhum valor é cobrado. Toque em “Simular pagamento” para concluir a compra.</p>
    </aside>
    <div className="flex items-center justify-between bg-secondary px-4 py-3">
      <span className="text-sm">Total a pagar</span><strong className="text-2xl text-primary">{formatarValor(amount)}</strong>
    </div>
    <div className="flex flex-col items-center gap-3 py-3">
      <div className="bg-card p-3 text-primary-deep"><QRCodeSVG value={payload} size={184} fgColor="currentColor" bgColor="transparent" /></div>
      <p className="flex items-center gap-2 text-sm font-semibold text-primary"><Timer className="h-4 w-4" />
        {restante === 0 ? "Código expirado" : `Expira em ${String(Math.floor(restante / 60)).padStart(2, "0")}:${String(restante % 60).padStart(2, "0")}`}
      </p>
    </div>
    <div className="space-y-2"><Label htmlFor="pix-copia">Pix copia e cola</Label>
      <div className="flex gap-2"><Input id="pix-copia" readOnly value={payload} onFocus={(e) => e.currentTarget.select()} className="min-w-0 font-mono text-xs" />
        <Button variant="outline" onClick={copiar} disabled={restante === 0} title="Copiar código Pix">{copiado ? <Check /> : <Copy />}{copiado ? "Copiado" : "Copiar"}</Button>
      </div>
    </div>
    {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
    {restante === 0 ? onRenovar ? <Button className="h-11 w-full rounded-full" onClick={onRenovar}>Gerar novo código</Button> :
      <p className="text-sm text-muted-foreground">Reserva expirada. Escolha uma nova viagem.</p> :
      <Button className="h-11 w-full rounded-full" onClick={confirmar} disabled={enviando || !isDemo}>{enviando && <Loader2 className="animate-spin" />}{enviando ? "Confirmando pagamento..." : "Simular pagamento"}</Button>}
  </div>;
}