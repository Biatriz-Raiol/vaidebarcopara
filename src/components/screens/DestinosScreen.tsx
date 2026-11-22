import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Waves } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageTitle } from "@/components/app/States";
import { destinosQuery } from "@/lib/queries";
import { DemoNotice } from "@/components/app/DemoNotice";

export function DestinosScreen() {
  const { data: destinos } = useSuspenseQuery(destinosQuery);

  return (
    <>
      <PageTitle titulo="Para onde vamos hoje?" subtitulo="Escolha seu próximo destino." />
      {destinos.some((d) => d.is_demo) && <DemoNotice />}
      {destinos.length === 0 ? (
        <EmptyState titulo="Nenhum destino disponível" texto="Volte em breve para conferir novas rotas." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {destinos.map((d) => {
            const img = d.image_url;
            return (
              <article key={d.id} className="overflow-hidden rounded-3xl bg-card shadow-soft transition-shadow hover:shadow-lift">
                <div className="relative aspect-[16/9] bg-ocean">
                  {img ? (
                    <img src={img} alt={d.nome} width={1280} height={800} loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <Waves className="absolute inset-0 m-auto h-12 w-12 text-primary-foreground/60" aria-hidden="true" />
                  )}
                </div>
                <div className="space-y-3 p-5">
                  <h2 className="text-xl font-bold">{d.nome}</h2>
                  {d.is_demo && <DemoNotice compact />}
                  <p className="text-sm leading-relaxed text-muted-foreground">{d.descricao}</p>
                  <Button asChild size="lg" className="h-11 w-full rounded-full">
                    <Link to="/destinos/$destinoId" params={{ destinoId: d.id }}>
                      Ver viagens
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
