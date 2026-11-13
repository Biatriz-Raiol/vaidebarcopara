import { createFileRoute, useRouter } from "@tanstack/react-router";
import { DestinosScreen } from "@/components/screens/DestinosScreen";
import { ErrorState, LoadingState } from "@/components/app/States";
import { destinosQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/destinos/")({
  head: () => ({
    meta: [
      { title: "Destinos — Vai de Barco" },
      { name: "description", content: "Escolha seu destino: Ilha de Cotijuba ou Ilha do Combu, saindo de Belém." },
      { property: "og:title", content: "Destinos — Vai de Barco" },
      { property: "og:description", content: "Passagens de barco de Belém para Cotijuba e Combu." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(destinosQuery),
  pendingComponent: () => <LoadingState texto="Carregando destinos..." />,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return <ErrorState erro={error} onRetry={() => { reset(); router.invalidate(); }} />;
  },
  component: DestinosScreen,
});
