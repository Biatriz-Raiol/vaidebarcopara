import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Info, Loader2 } from "lucide-react";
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
  type TipoPassagem,
} from "@/lib/format";
import { cn } from "@/lib/utils";

export type ViagemCompra = {
  id: string;
  saida: string;
  preco_adulto: number;
  preco_crianca: number;
  preco_idoso: number;
  vagas: number;
};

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
  const [nome, setNome] = useState("");
  const [documento, setDocumento] = useState("");
  const [tipo, setTipo] = useState<TipoPassagem>("adulto");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (viagem) {
      setErro(null);
      setTipo("adulto");
    }
  }, [viagem]);

  async function confirmar(e: FormEvent) {
    e.preventDefault();
    if (!viagem) return;
    setErro(null);
    if (nome.trim().length < 2) return setErro("Informe o nome do passageiro.");
    if (documento.trim().length < 3) return setErro("Informe um documento válido.");
    setEnviando(true);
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
    toast.success("Passagem confirmada!", {
      description: `Código ${codigoCurto(String(data))} · ${nome.trim()}`,
      action: { label: "Ver", onClick: () => document.getElementById("link-minhas-passagens")?.click() },
    });
    setNome("");
    setDocumento("");
    onClose();
  }

  const valor = viagem ? precoPorTipo(viagem, tipo) : 0;

  return (
    <Dialog open={!!viagem} onOpenChange={(o) => !o && !enviando && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-md">
        <Link id="link-minhas-passagens" to="/passagens" className="hidden" tabIndex={-1} aria-hidden="true" />
        <DialogHeader>
          <DialogTitle>Comprar passagem</DialogTitle>
          {viagem && (
            <DialogDescription>
              {destinoNome} · {formatarData(viagem.saida)} às {formatarHora(viagem.saida)} · {viagem.vagas}{" "}
              {viagem.vagas === 1 ? "vaga" : "vagas"}
            </DialogDescription>
          )}
        </DialogHeader>

        {viagem && (
          <form onSubmit={confirmar} className="space-y-4" noValidate>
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

            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Pagamento simulado: a compra é confirmada na hora, sem cobrança real.
            </p>

            <DialogFooter className="gap-2 sm:gap-2">
              <Button type="button" variant="outline" className="rounded-full" onClick={onClose} disabled={enviando}>
                Cancelar
              </Button>
              <Button type="submit" className="rounded-full" disabled={enviando}>
                {enviando && <Loader2 className="animate-spin" aria-hidden="true" />}
                Confirmar compra
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
