import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EmptyState } from "@/components/app/States";
import { supabase } from "@/integrations/supabase/client";
import { formatarData, formatarHora, mensagemAmigavel } from "@/lib/format";
import { gestaoQuery } from "@/lib/queries";

const sel = "h-11 w-full rounded-xl border border-input bg-card px-3 text-sm";

export function GestaoScreen() {
  const qc = useQueryClient();
  const { data } = useQuery(gestaoQuery);
  const [nome, setNome] = useState(""); const [cap, setCap] = useState("40");
  const [rota, setRota] = useState(""); const [barco, setBarco] = useState(""); const [tarifa, setTarifa] = useState("");
  const [saida, setSaida] = useState(""); const [vagas, setVagas] = useState("40");
  if (!data) return null;
  if (!data.operadorId) return <EmptyState titulo="Acesso restrito" texto="Esta área é só para operadores." />;
  const op = data.operadorId; const demo = data.isDemo;
  const atualizar = () => qc.invalidateQueries({ queryKey: ["gestao"] });

  async function addBarco(e: FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("vessels").insert({ operator_id: op, name: nome.trim(), capacity: Number(cap), is_demo: demo });
    if (error) { toast.error(mensagemAmigavel(error)); return; }
    setNome(""); toast.success("Embarcação cadastrada"); void atualizar();
  }
  async function addViagem(e: FormEvent) {
    e.preventDefault();
    const { error } = await supabase.from("trips").insert({ route_id: rota, vessel_id: barco, fare_id: tarifa, departure_at: new Date(`${saida}:00-03:00`).toISOString(), total_seats: Number(vagas), is_demo: demo, source: "Cadastro do operador" });
    if (error) { toast.error(mensagemAmigavel(error)); return; }
    toast.success("Partida cadastrada"); void atualizar();
  }
  async function remover(tabela: "vessels" | "trips", id: string) {
    const { error } = await supabase.from(tabela).delete().eq("id", id);
    if (error) { toast.error(mensagemAmigavel(error, "Não foi possível remover (pode ter reservas).")); return; }
    void atualizar();
  }
  const tarifasRota = data.tarifas.filter((f) => f.route_id === rota);

  return <div className="space-y-6">
    <h1 className="text-2xl font-bold">Gestão do operador</h1>
    <section className="space-y-3 rounded-3xl bg-card p-4 shadow-soft">
      <h2 className="font-bold">Embarcações</h2>
      <ul className="space-y-2">{data.barcos.map((b) => <li key={b.id} className="flex items-center justify-between rounded-2xl bg-secondary px-3 py-2 text-sm"><span>{b.name} · {b.capacity} lugares</span><Button size="sm" variant="ghost" onClick={() => void remover("vessels", b.id)}>Remover</Button></li>)}</ul>
      <form onSubmit={addBarco} className="grid gap-2 sm:grid-cols-[1fr_8rem_auto]">
        <div><Label htmlFor="bn">Nome</Label><Input id="bn" required value={nome} onChange={(e) => setNome(e.target.value)} className="h-11 rounded-xl" /></div>
        <div><Label htmlFor="bc">Capacidade</Label><Input id="bc" type="number" min={1} required value={cap} onChange={(e) => setCap(e.target.value)} className="h-11 rounded-xl" /></div>
        <Button type="submit" className="self-end rounded-full">Cadastrar</Button>
      </form>
    </section>
    <section className="space-y-3 rounded-3xl bg-card p-4 shadow-soft">
      <h2 className="font-bold">Nova partida</h2>
      <form onSubmit={addViagem} className="grid gap-2 sm:grid-cols-2">
        <div><Label htmlFor="r">Rota</Label><select id="r" required className={sel} value={rota} onChange={(e) => { setRota(e.target.value); setTarifa(""); }}><option value="">Escolha</option>{data.rotas.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>
        <div><Label htmlFor="v">Embarcação</Label><select id="v" required className={sel} value={barco} onChange={(e) => setBarco(e.target.value)}><option value="">Escolha</option>{data.barcos.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
        <div><Label htmlFor="t">Tarifa base</Label><select id="t" required className={sel} value={tarifa} onChange={(e) => setTarifa(e.target.value)}><option value="">Escolha</option>{tarifasRota.map((f) => <option key={f.id} value={f.id}>{f.passenger_label} · R$ {f.amount}</option>)}</select></div>
        <div><Label htmlFor="s">Saída (horário de Belém)</Label><Input id="s" type="datetime-local" required value={saida} onChange={(e) => setSaida(e.target.value)} className="h-11 rounded-xl" /></div>
        <div><Label htmlFor="q">Vagas</Label><Input id="q" type="number" min={1} required value={vagas} onChange={(e) => setVagas(e.target.value)} className="h-11 rounded-xl" /></div>
        <Button type="submit" className="self-end rounded-full">Cadastrar partida</Button>
      </form>
    </section>
    <section className="space-y-2 rounded-3xl bg-card p-4 shadow-soft">
      <h2 className="font-bold">Próximas partidas</h2>
      <ul className="space-y-2">{data.viagens.map((t) => <li key={t.id} className="flex items-center justify-between rounded-2xl bg-secondary px-3 py-2 text-sm"><span>{formatarData(t.departure_at)} {formatarHora(t.departure_at)} · {data.rotas.find((r) => r.id === t.route_id)?.name} · {t.total_seats} vagas</span><Button size="sm" variant="ghost" onClick={() => void remover("trips", t.id)}>Remover</Button></li>)}</ul>
    </section>
  </div>;
}
