import { createFileRoute } from "@tanstack/react-router";
import { GestaoScreen } from "@/components/screens/GestaoScreen";
import { LoadingState, RouteError } from "@/components/app/States";
import { gestaoQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/gestao")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Gestão do operador — Vai de Barco" },
      { name: "description", content: "Cadastre embarcações e partidas da sua empresa." },
      { property: "og:title", content: "Gestão do operador — Vai de Barco" },
      { property: "og:description", content: "Cadastre embarcações e partidas da sua empresa." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(gestaoQuery),
  pendingComponent: () => <LoadingState texto="Carregando gestão..." />,
  errorComponent: RouteError,
  component: GestaoScreen,
});
