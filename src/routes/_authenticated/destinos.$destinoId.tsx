import { createFileRoute } from "@tanstack/react-router";
import { ViagensScreen } from "@/components/screens/ViagensScreen";
import { LoadingState, RouteError } from "@/components/app/States";
import { destinoQuery, viagensQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/destinos/$destinoId")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Viagens — Vai de Barco" },
      { name: "description", content: "Horários, tarifas e vagas de viagens de barco, com dados reais e de demonstração separados." },
      { property: "og:title", content: "Viagens — Vai de Barco" },
      { property: "og:description", content: "Confira horários e compre sua passagem de barco." },
    ],
  }),
  loader: async ({ context, params }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(destinoQuery(params.destinoId)),
      context.queryClient.ensureQueryData(viagensQuery(params.destinoId)),
    ]);
  },
  pendingComponent: () => <LoadingState texto="Carregando viagens..." />,
  errorComponent: RouteError,
  component: ViagensPage,
});

function ViagensPage() {
  const { destinoId } = Route.useParams();
  return <ViagensScreen destinoId={destinoId} />;
}
