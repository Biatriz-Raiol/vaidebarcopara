import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Loader2, QrCode } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { formatarData, formatarHora, formatarValor, mensagemAmigavel, rotuloTrajeto } from "@/lib/format";
import { reservaSchema, type Reserva, type Viagem } from "@/lib/transport";
import { cn } from "@/lib/utils";
import { PixPagamento } from "./PixPagamento";

export type ViagemCompra = Viagem;

export function CompraDialog({ viagem, onClose }: {
  viagem: ViagemCompra | null; destinoId: string; destinoNome: string; onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [etapa, setEtapa] = useState<"dados" | "pix" | "sucesso">("dados");
  const [nome, setNome] = useState("");
  const [documento, setDocumento] = useState("");
  const [nascimento, setNascimento] = useState("");
  const [tarifaId, setTarifaId] = useState("");
  const [reserva, setReserva] = useState<Reserva | null>(null);
  const [chave, setChave] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  useEffect(() => {
    if (viagem) {
      setEtapa("dados"); setErro(null); setReserva(null); setChave(crypto.randomUUID());
      setTarifaId(viagem.tarifas[0]?.id ?? ""); setNascimento("");
    }
  }, [viagem]);
  const tarifa = viagem?.tarifas.find((f) => f.id === tarifaId);
  const valor = reserva?.amount ?? tarifa?.amount ?? 0;
  const precisaNascimento = tarifa && (tarifa.minimum_age !== null || tarifa.maximum_age !== null);

  async function reservar(novaChave = chave) {
    if (!viagem || !tarifa || enviando) return;
    setErro(null); setEnviando(true);
    try {
      const { data, error } = await supabase.rpc("reservar_passagem", {
        _viagem: viagem.id, _tarifa: tarifa.id, _nome: nome.trim(), _documento: documento.trim(), _chave: novaChave,
        ...(nascimento ? { _nascimento: nascimento } : {}),
      });
      if (error) throw error;
      const nova = reservaSchema.parse(data);
      setReserva(nova); setCodigo(nova.code); setEtapa(nova.status === "confirmed" ? "sucesso" : "pix");
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["viagens"] }), queryClient.invalidateQueries({ queryKey: ["passagens"] })]);
    } catch (error) { setErro(mensagemAmigavel(error, "Não foi possível reservar sua passagem.")); }
    finally { setEnviando(false); }
  }
  function enviar(e: FormEvent) {
    e.preventDefault(); setErro(null);
    if (nome.trim().length < 2) { setErro("Informe o nome do passageiro."); return; }
    if (documento.trim().length < 3) { setErro("Informe um documento válido."); return; }
    if (precisaNascimento && !nascimento) { setErro("Informe a data de nascimento para validar a regra."); return; }
    void reservar();
  }
  async function voltar() {
    if (reserva && reserva.status === "pending") {
      const { error } = await supabase.rpc("cancelar_reserva", { _reserva: reserva.booking_id });
      if (error) { setErro(mensagemAmigavel(error)); return; }
    }
    setReserva(null); setChave(crypto.randomUUID()); setEtapa("dados"); setErro(null);
    await queryClient.invalidateQueries({ queryKey: ["passagens"] });
    await queryClient.invalidateQueries({ queryKey: ["viagens"] });
  }
  async function renovar() {
    if (!reserva) return;
    const { error } = await supabase.rpc("cancelar_reserva", { _reserva: reserva.booking_id });
    if (error) { setErro(mensagemAmigavel(error)); return; }
    const novaChave = crypto.randomUUID(); setChave(novaChave); await reservar(novaChave);
  }

  return <Dialog open={!!viagem} onOpenChange={(open) => { if (!open && !enviando) onClose(); }}>
    <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-md">
      <DialogHeader><DialogTitle>{etapa === "dados" ? "Comprar passagem" : etapa === "pix" ? "Pagamento via Pix" : "Passagem confirmada"}</DialogTitle>
        <DialogDescription>{viagem && `${rotuloTrajeto(viagem.origem, viagem.destino)} · ${formatarData(viagem.saida)} às ${formatarHora(viagem.saida)}`}</DialogDescription>
      </DialogHeader>
      {viagem && etapa === "dados" && <form onSubmit={enviar} className="space-y-4">
        <div className="space-y-2"><Label htmlFor="nome">Nome do passageiro</Label><Input id="nome" autoComplete="name" required maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome completo" className="h-11 rounded-xl" /></div>
        <div className="space-y-2"><Label htmlFor="documento">Documento</Label><Input id="documento" required maxLength={40} value={documento} onChange={(e) => setDocumento(e.target.value)} placeholder="RG, CPF ou certidão" className="h-11 rounded-xl" /></div>
        <fieldset className="space-y-2"><legend className="text-sm font-medium">Tipo de passagem</legend>
          <div className="grid grid-cols-3 gap-2" role="radiogroup">
            {viagem.tarifas.map((f) => <Button key={f.id} type="button" variant="ghost" role="radio" aria-checked={tarifaId === f.id} onClick={() => setTarifaId(f.id)}
              className={cn("h-auto min-h-16 flex-col whitespace-normal rounded-2xl border-2 px-2 py-3 text-center", tarifaId === f.id ? "border-accent bg-accent-soft text-foreground" : "border-border bg-card text-muted-foreground")}>
              <span className="text-sm font-semibold">{f.label}</span><span className="text-xs">{formatarValor(f.amount)}</span>
            </Button>)}
          </div>
        </fieldset>
        {precisaNascimento && <div className="space-y-2"><Label htmlFor="nascimento">Data de nascimento</Label><Input id="nascimento" type="date" value={nascimento} onChange={(e) => setNascimento(e.target.value)} required className="h-11 rounded-xl" /></div>}
        {tarifa?.rule_description && <p className="text-xs text-muted-foreground">{tarifa.rule_description}{tarifa.minimum_age !== null && ` A partir de ${tarifa.minimum_age} anos.`}{tarifa.maximum_age !== null && ` Até ${tarifa.maximum_age} anos.`}</p>}
        {tarifa?.source && <p className="break-words text-xs text-muted-foreground">Fonte da tarifa: {tarifa.source}{tarifa.valid_until && ` · válida até ${formatarData(tarifa.valid_until)}`}</p>}
        <div className="flex items-center justify-between rounded-2xl bg-secondary px-4 py-3"><span className="text-sm">Valor</span><strong className="text-2xl text-primary">{formatarValor(valor)}</strong></div>
        <DialogFooter><Button type="button" variant="outline" className="rounded-full" onClick={onClose} disabled={enviando}>Cancelar</Button>
          <Button type="submit" className="rounded-full" disabled={enviando || !tarifa || !viagem.is_demo}>{enviando ? <Loader2 className="animate-spin" /> : valor > 0 && <QrCode />}{valor > 0 ? "Pagar com Pix" : "Confirmar passagem grátis"}</Button>
        </DialogFooter>
      </form>}
      {etapa === "pix" && reserva?.pix_payload && <>
        <PixPagamento reservaId={reserva.booking_id} payload={reserva.pix_payload} expiresAt={reserva.expires_at} amount={reserva.amount} isDemo={reserva.is_demo} onConfirmado={() => { onClose(); void navigate({ to: "/passagens" }); }} onRenovar={() => void renovar()} />
        <Button variant="ghost" onClick={() => void voltar()} disabled={enviando}>Cancelar compra e voltar</Button>
        <p className="text-center text-xs text-muted-foreground">Ao cancelar, a reserva é desfeita e a vaga volta para outros passageiros.</p>
      </>}
      {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
      {etapa === "sucesso" && <div className="flex flex-col items-center gap-4 py-2 text-center">
        <CheckCircle2 className="h-12 w-12 text-success" /><p className="text-lg font-bold">Passagem confirmada!</p>
        <p className="text-sm text-muted-foreground">{nome} · {tarifa?.label} · {formatarValor(valor)}</p>
        <div className="rounded-2xl bg-secondary px-5 py-3"><p className="text-xs text-muted-foreground">Código da passagem</p><p className="font-mono text-xl font-bold text-primary">{codigo}</p></div>
        <Button asChild className="h-11 w-full rounded-full"><Link to="/passagens">Ver minhas passagens</Link></Button><Button variant="outline" className="rounded-full" onClick={onClose}>Fechar</Button>
      </div>}
    </DialogContent>
  </Dialog>;
}
