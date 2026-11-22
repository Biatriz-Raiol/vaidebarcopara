import { createFileRoute } from "@tanstack/react-router";
import { RastrearScreen } from "@/components/screens/RastrearScreen";
import { LoadingState, RouteError } from "@/components/app/States";
import { frotaQuery, posicoesQuery, rotasQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/rastrear")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Rastrear barco — Vai de Barco" },
      { name: "description", content: "Consulte posições recebidas e simulações identificadas das embarcações no Vai de Barco." },
      { property: "og:title", content: "Rastrear barco — Vai de Barco" },
      { property: "og:description", content: "Mapa das embarcações com posições reais e de demonstração separadas." },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(frotaQuery),
      context.queryClient.ensureQueryData(posicoesQuery),
      context.queryClient.ensureQueryData(rotasQuery),
    ]);
  },
  pendingComponent: () => <LoadingState texto="Carregando barcos..." />,
  errorComponent: RouteError,
  component: RastrearScreen,
});
