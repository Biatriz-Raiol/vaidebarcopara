import { createFileRoute } from "@tanstack/react-router";
import { RastrearScreen } from "@/components/screens/RastrearScreen";
import { LoadingState, RouteError } from "@/components/app/States";
import { frotaQuery, posicoesQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/rastrear")({
  head: () => ({
    meta: [
      { title: "Rastrear barco — Vai de Barco" },
      { name: "description", content: "Acompanhe no mapa, em tempo real, a posição dos barcos para Cotijuba e Combu." },
      { property: "og:title", content: "Rastrear barco — Vai de Barco" },
      { property: "og:description", content: "Mapa em tempo real dos barcos saindo de Belém." },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(frotaQuery),
      context.queryClient.ensureQueryData(posicoesQuery),
    ]);
  },
  pendingComponent: () => <LoadingState texto="Carregando barcos..." />,
  errorComponent: RouteError,
  component: RastrearScreen,
});
