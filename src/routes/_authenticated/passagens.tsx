import { createFileRoute, useRouter } from "@tanstack/react-router";
import { PassagensScreen } from "@/components/screens/PassagensScreen";
import { ErrorState, LoadingState } from "@/components/app/States";
import { passagensQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/passagens")({
  head: () => ({
    meta: [
      { title: "Minhas passagens — Vai de Barco" },
      { name: "description", content: "Suas passagens de barco com QR Code para o embarque." },
      { property: "og:title", content: "Minhas passagens — Vai de Barco" },
      { property: "og:description", content: "Suas passagens de barco com QR Code para o embarque." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(passagensQuery),
  pendingComponent: () => <LoadingState texto="Carregando suas passagens..." />,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return <ErrorState erro={error} onRetry={() => { reset(); router.invalidate(); }} />;
  },
  component: PassagensScreen,
});
