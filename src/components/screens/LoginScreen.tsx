import { useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Loader2 } from "lucide-react";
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
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);

    if (modo === "cadastrar") {
      if (nome.trim().length < 3) {
        setErro("Informe seu nome completo.");
        return;
      }
      if (senha !== confirmarSenha) {
        setErro("As senhas não coincidem. Digite novamente.");
        return;
      }
    }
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
          options: {
            emailRedirectTo: window.location.origin,
            data: { nome: nome.trim() },
          },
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
            {modo === "cadastrar" && (
              <div className="space-y-2">
                <Label htmlFor="nome">Nome completo</Label>
                <Input
                  id="nome"
                  type="text"
                  autoComplete="name"
                  required
                  placeholder="Seu nome completo"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
            )}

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
              <div className="relative">
                <Input
                  id="senha"
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete={modo === "entrar" ? "current-password" : "new-password"}
                  required
                  minLength={6}
                  placeholder="Mínimo de 6 caracteres"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="h-11 rounded-xl pr-11"
                />
                <button
                  type="button"
                  onClick={() => setMostrarSenha((v) => !v)}
                  aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={mostrarSenha}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {mostrarSenha ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
                </button>
              </div>
            </div>

            {modo === "cadastrar" && (
              <div className="space-y-2">
                <Label htmlFor="confirmar-senha">Confirmar senha</Label>
                <Input
                  id="confirmar-senha"
                  type={mostrarSenha ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={6}
                  placeholder="Repita a senha"
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  className="h-11 rounded-xl"
                />
              </div>
            )}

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
