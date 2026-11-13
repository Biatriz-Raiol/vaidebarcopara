import { AlertCircle, LifeBuoy, Loader2 } from "lucide-react";
import { useRouter } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { mensagemAmigavel } from "@/lib/format";

export function LoadingState({ texto = "Carregando..." }: { texto?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
      <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden="true" />
      <p className="text-sm font-medium">{texto}</p>
    </div>
  );
}

export function ErrorState({ erro, onRetry }: { erro?: unknown; onRetry?: () => void }) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 rounded-3xl bg-card p-8 text-center shadow-soft">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h2 className="text-lg font-semibold">Não foi possível carregar</h2>
      <p className="text-sm text-muted-foreground">
        {mensagemAmigavel(erro, "Tivemos um problema para buscar as informações.")}
      </p>
      {onRetry && (
        <Button onClick={onRetry} className="mt-2 rounded-full">
          Tentar novamente
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  titulo,
  texto,
  acao,
}: {
  titulo: string;
  texto: string;
  acao?: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 rounded-3xl bg-secondary p-8 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-card text-primary shadow-soft">
        <LifeBuoy className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="text-lg font-semibold">{titulo}</h2>
      <p className="text-sm text-muted-foreground">{texto}</p>
      {acao}
    </div>
  );
}

export function PageTitle({ titulo, subtitulo }: { titulo: string; subtitulo?: string }) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-bold md:text-3xl">{titulo}</h1>
      {subtitulo && <p className="mt-1 text-sm text-muted-foreground">{subtitulo}</p>}
    </div>
  );
}

export function RouteError({ error, reset }: { error: unknown; reset: () => void }) {
  const router = useRouter();
  return (
    <div className="py-6">
      <ErrorState
        erro={error}
        onRetry={() => {
          reset();
          router.invalidate();
        }}
      />
    </div>
  );
}
