import { createFileRoute } from "@tanstack/react-router";
import { PassagensScreen } from "@/components/screens/PassagensScreen";
import { LoadingState, RouteError } from "@/components/app/States";
import { passagensQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/passagens")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Minhas passagens — Vai de Barco" },
      { name: "description", content: "Suas passagens de barco com QR Code para o embarque." },
      { property: "og:title", content: "Minhas passagens — Vai de Barco" },
      { property: "og:description", content: "Suas passagens de barco com QR Code para o embarque." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(passagensQuery),
  pendingComponent: () => <LoadingState texto="Carregando suas passagens..." />,
  errorComponent: RouteError,
  component: PassagensScreen,
});
