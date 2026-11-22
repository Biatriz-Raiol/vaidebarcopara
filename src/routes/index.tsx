import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Vai de Barco — Passagens para Cotijuba e Combu" },
      {
        name: "description",
        content: "Compre online passagens de barco saindo de Belém para a Ilha de Cotijuba e a Ilha do Combu.",
      },
      { property: "og:title", content: "Vai de Barco — Passagens para Cotijuba e Combu" },
      {
        property: "og:description",
        content: "Compre online passagens de barco saindo de Belém para Cotijuba e Combu.",
      },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/destinos" });
  },
});
