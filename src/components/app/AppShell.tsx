import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, LogOut, MapPinned, Palmtree, Ticket } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { operadorQuery, perfilQuery } from "@/lib/queries";
import { Logo } from "./Logo";

const ABAS = [
  { to: "/destinos", label: "Destinos", icon: Palmtree },
  { to: "/passagens", label: "Minhas passagens", icon: Ticket },
  { to: "/rastrear", label: "Rastrear barco", icon: MapPinned },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: perfil } = useQuery(perfilQuery);
  const { data: ehOperador } = useQuery(operadorQuery);
  const primeiroNome = perfil?.nome?.trim().split(/\s+/)[0];

  async function sair() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-sky">
      <header className="waves sticky top-0 z-[1000] bg-ocean pb-6 text-primary-foreground shadow-soft">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 pt-3">
          <Link to="/destinos" aria-label="Vai de Barco — início">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Navegação principal">
            {ABAS.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-primary-foreground/80 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground"
                activeProps={{ className: "bg-primary-foreground/15 text-primary-foreground" }}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            {ehOperador && (
              <Link to="/gestao" className="flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold text-primary-foreground/90 hover:bg-primary-foreground/10">
                <Briefcase className="h-4 w-4" aria-hidden="true" />Gestão
              </Link>
            )}
            {primeiroNome && (
              <span className="hidden text-sm font-medium text-primary-foreground/90 sm:inline">
                Olá, {primeiroNome}
              </span>
            )}
            <Button variant="onDark" size="sm" onClick={sair} className="rounded-full">
              <LogOut aria-hidden="true" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-4 md:pb-12">{children}</main>

      <nav
        className="fixed inset-x-0 bottom-0 z-[1000] border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label="Navegação principal"
      >
        <ul className="grid grid-cols-3">
          {ABAS.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                className="flex flex-col items-center gap-1 px-2 py-2.5 text-[11px] font-semibold text-muted-foreground transition-colors"
                activeProps={{ className: "text-primary" }}
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={
                        isActive
                          ? "flex h-8 w-14 items-center justify-center rounded-full bg-accent-soft"
                          : "flex h-8 w-14 items-center justify-center rounded-full"
                      }
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    {label}
                  </>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
