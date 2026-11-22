import { createFileRoute, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { LoginScreen } from "@/components/screens/LoginScreen";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Entrar — Vai de Barco" },
      { name: "description", content: "Entre ou crie sua conta para comprar passagens de barco em Belém." },
      { property: "og:title", content: "Entrar — Vai de Barco" },
      { property: "og:description", content: "Entre ou crie sua conta para comprar passagens de barco." },
    ],
  }),
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/destinos" });
  },
  component: LoginScreen,
});
