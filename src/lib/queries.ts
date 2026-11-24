import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { viagemSchema } from "./transport";

function destinoView(p: { id: string; name: string; description: string; information: string; image_url: string | null; is_demo: boolean }) {
  return { id: p.id, nome: p.name, descricao: p.description, informacoes: p.information, image_url: p.image_url, is_demo: p.is_demo };
}

export const destinosQuery = queryOptions({
  queryKey: ["destinos"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("ports")
      .select("id, name, description, information, image_url, is_demo")
      .eq("is_destination", true)
      .eq("active", true)
      .order("name");
    if (error) throw error;
    return data.map(destinoView);
  },
});

export const destinoQuery = (id: string) =>
  queryOptions({
    queryKey: ["destino", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ports")
        .select("id, name, description, information, image_url, is_demo")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data ? destinoView(data) : null;
    },
  });

export const viagensQuery = (destinoId: string, demo = true) =>
  queryOptions({
    queryKey: ["viagens", destinoId, demo],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("listar_viagens", { _destino: destinoId, _demo: demo });
      if (error) throw error;
      return viagemSchema.array().parse(data);
    },
    staleTime: 0,
    refetchInterval: 30_000,
  });

export const passagensQuery = queryOptions({
  queryKey: ["passagens"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("tickets")
      .select(
        "id, code, passenger_category, passenger_name, document, charged_amount, status, is_demo, created_at, fare_source, fare_valid_until, departure_source, departure_valid_until, tarifa:fares(passenger_label), reserva:bookings(id, status, expires_at, viagem:trips(departure_at, rota:routes(origem:ports!routes_origin_port_id_fkey(name), destino:ports!routes_destination_port_id_fkey(name))), pagamentos:payments(id, status, method, amount, is_demo, pix_payload, expires_at))",
      )
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const frotaQuery = queryOptions({
  queryKey: ["frota"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("vessels")
      .select("id, name, capacity, is_demo")
      .eq("active", true)
      .order("name");
    if (error) throw error;
    return data;
  },
});

export type Posicao = { embarcacao_id: string; vessel_id: string | null; route_id: string | null; lat: number; lng: number; atualizado_em: string; is_demo: boolean; source: string | null };

export const posicoesQuery = queryOptions({
  queryKey: ["posicoes"],
  queryFn: async (): Promise<Posicao[]> => {
    const { data, error } = await supabase
      .from("posicoes")
      .select("embarcacao_id, vessel_id, route_id, lat, lng, atualizado_em, is_demo, source");
    if (error) throw error;
    return data;
  },
});

export const rotasQuery = queryOptions({
  queryKey: ["rotas"],
  queryFn: async () => {
    const { data, error } = await supabase.from("routes").select(
      "id, is_demo, origem:ports!routes_origin_port_id_fkey(id, name, latitude, longitude), destino:ports!routes_destination_port_id_fkey(id, name, latitude, longitude)",
    ).eq("active", true);
    if (error) throw error;
    return data;
  },
});

export const perfilQuery = queryOptions({
  queryKey: ["perfil"],
  queryFn: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    const userId = data.user?.id;
    if (!userId) return null;
    const { data: perfil, error: erroPerfil } = await supabase
      .from("profiles")
      .select("nome")
      .eq("id", userId)
      .maybeSingle();
    if (erroPerfil) throw erroPerfil;
    return perfil;
  },
});

export const gestaoQuery = queryOptions({
  queryKey: ["gestao"],
  queryFn: async () => {
    const { data: auth } = await supabase.auth.getUser();
    const { data: papel } = await supabase.from("user_roles").select("operator_id").eq("user_id", auth.user?.id ?? "").eq("role", "operador").not("operator_id", "is", null).limit(1).maybeSingle();
    const operadorId = papel?.operator_id ?? null;
    if (!operadorId) return { operadorId: null, isDemo: true, barcos: [], rotas: [], tarifas: [], viagens: [] };
    const [op, barcos, rotas] = await Promise.all([
      supabase.from("operators").select("is_demo").eq("id", operadorId).single(),
      supabase.from("vessels").select("id, name, capacity").eq("operator_id", operadorId).order("name"),
      supabase.from("routes").select("id, name").eq("operator_id", operadorId).order("name"),
    ]);
    const rotaIds = (rotas.data ?? []).map((r) => r.id);
    const [tarifas, viagens] = await Promise.all([
      supabase.from("fares").select("id, route_id, passenger_label, amount").in("route_id", rotaIds).eq("active", true).order("amount", { ascending: false }),
      supabase.from("trips").select("id, route_id, departure_at, total_seats").in("route_id", rotaIds).gt("departure_at", new Date().toISOString()).order("departure_at").limit(50),
    ]);
    for (const r of [op, barcos, rotas, tarifas, viagens]) if (r.error) throw r.error;
    return { operadorId, isDemo: op.data?.is_demo ?? true, barcos: barcos.data ?? [], rotas: rotas.data ?? [], tarifas: tarifas.data ?? [], viagens: viagens.data ?? [] };
  },
});

export const operadorQuery = queryOptions({
  queryKey: ["papel-operador"],
  queryFn: async () => {
    const { data } = await supabase.from("user_roles").select("role").in("role", ["operador", "admin"]).limit(1);
    return (data?.length ?? 0) > 0;
  },
});

export const gpsQuery = queryOptions({
  queryKey: ["gps"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("vessel_positions")
      .select("trip_id, lat, lng, timestamp, source, is_demo, trip:trips(vessel_id, route_id)")
      .order("timestamp", { ascending: false })
      .limit(200);
    if (error) throw error;
    const porBarco = new Map<string, (typeof data)[number]>();
    for (const p of data) if (p.trip && !porBarco.has(p.trip.vessel_id)) porBarco.set(p.trip.vessel_id, p);
    return [...porBarco.values()];
  },
});
