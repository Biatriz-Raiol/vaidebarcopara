import { createFileRoute, useRouter } from "@tanstack/react-router";
import { ViagensScreen } from "@/components/screens/ViagensScreen";
import { ErrorState, LoadingState } from "@/components/app/States";
import { destinoQuery, viagensQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/destinos/$destinoId")({
  head: () => ({
    meta: [
      { title: "Viagens — Vai de Barco" },
      { name: "description", content: "Horários, preços e vagas das próximas viagens de barco saindo de Belém." },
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
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return <ErrorState erro={error} onRetry={() => { reset(); router.invalidate(); }} />;
  },
  component: ViagensPage,
});

function ViagensPage() {
  const { destinoId } = Route.useParams();
  return <ViagensScreen destinoId={destinoId} />;
}
