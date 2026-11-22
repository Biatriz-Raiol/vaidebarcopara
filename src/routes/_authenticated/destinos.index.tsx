import { createFileRoute } from "@tanstack/react-router";
import { DestinosScreen } from "@/components/screens/DestinosScreen";
import { LoadingState, RouteError } from "@/components/app/States";
import { destinosQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/destinos/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Destinos — Vai de Barco" },
      { name: "description", content: "Escolha seu destino e consulte as rotas disponíveis no Vai de Barco." },
      { property: "og:title", content: "Destinos — Vai de Barco" },
      { property: "og:description", content: "Destinos e rotas de barco no Vai de Barco." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(destinosQuery),
  pendingComponent: () => <LoadingState texto="Carregando destinos..." />,
  errorComponent: RouteError,
  component: DestinosScreen,
});
