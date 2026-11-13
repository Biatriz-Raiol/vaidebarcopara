import { useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Logo } from "@/components/app/Logo";
import { supabase } from "@/integrations/supabase/client";
import { mensagemAmigavel } from "@/lib/format";

type Modo = "entrar" | "cadastrar";

export function LoginScreen() {
  const navigate = useNavigate();
  const [modo, setModo] = useState<Modo>("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (senha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    setEnviando(true);
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
        if (error) throw error;
        navigate({ to: "/destinos", replace: true });
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) {
          toast.success("Conta criada! Boa viagem 🚤");
          navigate({ to: "/destinos", replace: true });
        } else {
          setErro("Conta criada. Faça login para continuar.");
          setModo("entrar");
        }
      }
    } catch (err) {
      setErro(mensagemAmigavel(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-sky">
      <div className="waves bg-ocean px-6 pb-16 pt-14 text-center text-primary-foreground">
        <Logo size="lg" className="justify-center" />
        <p className="mx-auto mt-4 max-w-xs text-sm text-primary-foreground/80">
          Passagens de barco saindo de Belém para Cotijuba e Combu, direto do seu celular.
        </p>
      </div>

      <div className="mx-auto -mt-6 w-full max-w-md flex-1 px-4 pb-10">
        <div className="relative rounded-3xl bg-card p-6 shadow-lift">
          <Tabs value={modo} onValueChange={(v) => { setModo(v as Modo); setErro(null); }}>
            <TabsList className="grid w-full grid-cols-2 rounded-full">
              <TabsTrigger value="entrar" className="rounded-full">Entrar</TabsTrigger>
              <TabsTrigger value="cadastrar" className="rounded-full">Criar conta</TabsTrigger>
            </TabsList>
          </Tabs>

          <form onSubmit={enviar} className="mt-6 space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                inputMode="email"
                required
                placeholder="voce@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="senha">Senha</Label>
              <Input
                id="senha"
                type="password"
                autoComplete={modo === "entrar" ? "current-password" : "new-password"}
                required
                minLength={6}
                placeholder="Mínimo de 6 caracteres"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="h-11 rounded-xl"
              />
            </div>

            {erro && (
              <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {erro}
              </p>
            )}

            <Button type="submit" size="lg" className="h-12 w-full rounded-full text-base" disabled={enviando}>
              {enviando && <Loader2 className="animate-spin" aria-hidden="true" />}
              {modo === "entrar" ? "Entrar" : "Criar conta"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
