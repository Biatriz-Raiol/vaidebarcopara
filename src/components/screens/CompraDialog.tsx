import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, CheckCircle2, Copy, Info, Loader2, QrCode, Timer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import {
  TIPOS,
  codigoCurto,
  formatarData,
  formatarHora,
  formatarValor,
  mensagemAmigavel,
  precoPorTipo,
  rotuloTipo,
  rotuloTrajeto,
  type TipoPassagem,
} from "@/lib/format";
import { gerarPixSimulado } from "@/lib/pix";
import { cn } from "@/lib/utils";

export type ViagemCompra = {
  id: string;
  saida: string;
  sentido?: string | null;
  preco_adulto: number;
  preco_crianca: number;
  preco_idoso: number;
  vagas: number;
};

type Etapa = "dados" | "pix" | "sucesso";
const VALIDADE_PIX = 10 * 60; // segundos

export function CompraDialog({
  viagem,
  destinoId,
  destinoNome,
  onClose,
}: {
  viagem: ViagemCompra | null;
  destinoId: string;
  destinoNome: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [etapa, setEtapa] = useState<Etapa>("dados");
  const [nome, setNome] = useState("");
  const [documento, setDocumento] = useState("");
  const [tipo, setTipo] = useState<TipoPassagem>("adulto");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pix, setPix] = useState("");
  const [restante, setRestante] = useState(VALIDADE_PIX);
  const [copiado, setCopiado] = useState(false);
  const [codigo, setCodigo] = useState("");

  useEffect(() => {
    if (viagem) {
      setErro(null);
      setTipo("adulto");
      setEtapa("dados");
    }
  }, [viagem]);

  useEffect(() => {
    if (etapa !== "pix") return;
    const t = setInterval(() => setRestante((r) => Math.max(0, r - 1)), 1000);
    return () => clearInterval(t);
  }, [etapa, pix]);

  const valor = viagem ? precoPorTipo(viagem, tipo) : 0;

  function gerarNovoPix() {
    if (!viagem) return;
    setPix(gerarPixSimulado(valor, `VDB${viagem.id.slice(0, 8)}${Date.now().toString(36)}`));
    setRestante(VALIDADE_PIX);
    setCopiado(false);
    setErro(null);
  }

  function irParaPagamento(e: FormEvent) {
    e.preventDefault();
    if (!viagem) return;
    setErro(null);
    if (nome.trim().length < 2) return setErro("Informe o nome do passageiro.");
    if (documento.trim().length < 3) return setErro("Informe um documento válido.");
    if (valor === 0) {
      void finalizar();
      return;
    }
    gerarNovoPix();
    setEtapa("pix");
  }

  async function finalizar() {
    if (!viagem) return;
    setErro(null);
    setEnviando(true);
    if (valor > 0) await new Promise((r) => setTimeout(r, 1500)); // simula a confirmação do banco
    const { data, error } = await supabase.rpc("comprar_passagem", {
      _viagem: viagem.id,
      _tipo: tipo,
      _nome: nome.trim(),
      _documento: documento.trim(),
    });
    setEnviando(false);
    await queryClient.invalidateQueries({ queryKey: ["viagens", destinoId] });
    if (error) {
      setErro(mensagemAmigavel(error, "Não foi possível concluir a compra. Tente novamente."));
      return;
    }
    queryClient.invalidateQueries({ queryKey: ["passagens"] });
    setCodigo(codigoCurto(String(data)));
    setEtapa("sucesso");
    toast.success("Passagem confirmada!");
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(pix);
      setCopiado(true);
      toast.success("Código Pix copiado");
    } catch {
      toast.error("Não foi possível copiar. Selecione o código e copie manualmente.");
    }
  }

  function fechar() {
    if (enviando) return;
    if (etapa === "sucesso") {
      setNome("");
      setDocumento("");
    }
    onClose();
  }

  const minutos = String(Math.floor(restante / 60)).padStart(2, "0");
  const segundos = String(restante % 60).padStart(2, "0");
  const expirado = restante === 0;

  return (
    <Dialog open={!!viagem} onOpenChange={(o) => !o && fechar()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {etapa === "dados" ? "Comprar passagem" : etapa === "pix" ? "Pagamento via Pix" : "Pagamento aprovado"}
          </DialogTitle>
          {viagem && (
            <DialogDescription>
              {rotuloTrajeto(viagem.sentido, destinoNome)} · {formatarData(viagem.saida)} às{" "}
              {formatarHora(viagem.saida)}
              {etapa === "dados" && ` · ${viagem.vagas} ${viagem.vagas === 1 ? "vaga" : "vagas"}`}
            </DialogDescription>
          )}
        </DialogHeader>

        {viagem && etapa === "dados" && (
          <form onSubmit={irParaPagamento} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="nome">Nome do passageiro</Label>
              <Input
                id="nome"
                autoComplete="name"
                maxLength={120}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                className="h-11 rounded-xl"
                placeholder="Nome completo"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="documento">Documento</Label>
              <Input
                id="documento"
                maxLength={40}
                value={documento}
                onChange={(e) => setDocumento(e.target.value)}
                className="h-11 rounded-xl"
                placeholder="RG, CPF ou certidão"
              />
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Tipo de passagem</legend>
              <div className="grid grid-cols-3 gap-2" role="radiogroup">
                {TIPOS.map((t) => {
                  const ativo = tipo === t.value;
                  return (
                    <button
                      type="button"
                      key={t.value}
                      role="radio"
                      aria-checked={ativo}
                      onClick={() => setTipo(t.value)}
                      className={cn(
                        "flex flex-col items-center gap-0.5 rounded-2xl border-2 px-2 py-3 text-center transition-colors",
                        ativo
                          ? "border-accent bg-accent-soft text-foreground"
                          : "border-border bg-card text-muted-foreground hover:border-accent/50",
                      )}
                    >
                      <span className="text-sm font-semibold">{t.label}</span>
                      <span className="text-xs">{formatarValor(precoPorTipo(viagem, t.value))}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="flex items-center justify-between rounded-2xl bg-secondary px-4 py-3">
              <span className="text-sm font-medium text-secondary-foreground">Valor</span>
              <span className="font-display text-2xl font-bold text-primary">{formatarValor(valor)}</span>
            </div>

            {erro && (
              <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {erro}
              </p>
            )}

            <DialogFooter className="gap-2 sm:gap-2">
              <Button type="button" variant="outline" className="rounded-full" onClick={fechar} disabled={enviando}>
                Cancelar
              </Button>
              <Button type="submit" className="rounded-full" disabled={enviando}>
                {enviando ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  valor > 0 && <QrCode aria-hidden="true" />
                )}
                {valor > 0 ? "Pagar com Pix" : "Confirmar passagem grátis"}
              </Button>
            </DialogFooter>
          </form>
        )}

        {viagem && etapa === "pix" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-secondary px-4 py-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  {rotuloTipo(tipo)} · {nome.trim()}
                </p>
                <p className="text-sm font-medium text-secondary-foreground">Total a pagar</p>
              </div>
              <span className="font-display text-2xl font-bold text-primary">{formatarValor(valor)}</span>
            </div>

            <div className="flex flex-col items-center gap-3 rounded-3xl border border-border p-4">
              <div className={cn("rounded-2xl bg-card p-3 text-primary-deep", expirado && "opacity-30")}>
                <QRCodeSVG value={pix} size={184} fgColor="currentColor" bgColor="transparent" />
              </div>
              <p
                className={cn(
                  "inline-flex items-center gap-1.5 text-sm font-semibold",
                  expirado ? "text-destructive" : "text-primary",
                )}
                aria-live="polite"
              >
                <Timer className="h-4 w-4" aria-hidden="true" />
                {expirado ? "Código expirado" : `Expira em ${minutos}:${segundos}`}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pix-copia">Pix copia e cola</Label>
              <div className="flex gap-2">
                <Input
                  id="pix-copia"
                  readOnly
                  value={pix}
                  onFocus={(e) => e.currentTarget.select()}
                  className="h-11 rounded-xl font-mono text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 shrink-0 rounded-xl"
                  onClick={copiar}
                  disabled={expirado}
                >
                  {copiado ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                  {copiado ? "Copiado" : "Copiar"}
                </Button>
              </div>
            </div>

            <ol className="list-inside list-decimal space-y-1 text-sm text-muted-foreground">
              <li>Abra o app do seu banco e escolha pagar com Pix.</li>
              <li>Leia o QR Code ou cole o código copiado.</li>
              <li>Confirme o pagamento. Sua passagem sai na hora.</li>
            </ol>

            {erro && (
              <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {erro}
              </p>
            )}

            <p className="flex items-start gap-2 rounded-xl bg-accent-soft px-3 py-2 text-xs text-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              Pagamento simulado: nenhum valor é cobrado. Use o botão abaixo para fingir que o Pix foi pago.
            </p>

            <div className="flex flex-col gap-2 sm:flex-row-reverse">
              {expirado ? (
                <Button type="button" className="h-11 flex-1 rounded-full" onClick={gerarNovoPix}>
                  Gerar novo código
                </Button>
              ) : (
                <Button type="button" className="h-11 flex-1 rounded-full" onClick={finalizar} disabled={enviando}>
                  {enviando && <Loader2 className="animate-spin" aria-hidden="true" />}
                  {enviando ? "Confirmando pagamento..." : "Simular pagamento"}
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                className="h-11 rounded-full"
                onClick={() => {
                  setErro(null);
                  setEtapa("dados");
                }}
                disabled={enviando}
              >
                <ArrowLeft aria-hidden="true" /> Voltar
              </Button>
            </div>
          </div>
        )}

        {viagem && etapa === "sucesso" && (
          <div className="flex flex-col items-center gap-4 py-2 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-success">
              <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
            </span>
            <div>
              <p className="text-lg font-bold">Passagem confirmada!</p>
              <p className="text-sm text-muted-foreground">
                {nome.trim()} · {rotuloTipo(tipo)} · {formatarValor(valor)}
              </p>
            </div>
            <div className="rounded-2xl bg-secondary px-5 py-3">
              <p className="text-xs text-muted-foreground">Código da passagem</p>
              <p className="font-mono text-xl font-bold tracking-widest text-primary">{codigo}</p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:flex-row-reverse">
              <Button asChild className="h-11 flex-1 rounded-full">
                <Link to="/passagens">Ver minhas passagens</Link>
              </Button>
              <Button type="button" variant="outline" className="h-11 rounded-full" onClick={fechar}>
                Fechar
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
