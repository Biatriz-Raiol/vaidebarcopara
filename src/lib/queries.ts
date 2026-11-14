import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const destinosQuery = queryOptions({
  queryKey: ["destinos"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("destinos")
      .select("id, nome, descricao, informacoes")
      .order("nome");
    if (error) throw error;
    return data;
  },
});

export const destinoQuery = (id: string) =>
  queryOptions({
    queryKey: ["destino", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("destinos")
        .select("id, nome, descricao, informacoes")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const viagensQuery = (destinoId: string) =>
  queryOptions({
    queryKey: ["viagens", destinoId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("viagens")
        .select("id, saida, sentido, preco_adulto, preco_crianca, preco_idoso, vagas, embarcacao:embarcacoes(nome)")
        .eq("destino_id", destinoId)
        .gt("saida", new Date().toISOString())
        .order("saida");
      if (error) throw error;
      return data;
    },
  });

export const passagensQuery = queryOptions({
  queryKey: ["passagens"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("passagens")
      .select(
        "id, tipo, nome_passageiro, documento, valor, status, criado_em, viagem:viagens(saida, sentido, destino:destinos(nome))",
      )
      .order("criado_em", { ascending: false });
    if (error) throw error;
    return data;
  },
});

export const frotaQuery = queryOptions({
  queryKey: ["frota"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("embarcacoes")
      .select("id, nome, destino:destinos(nome, lat, lng)")
      .order("nome");
    if (error) throw error;
    return data;
  },
});

export type Posicao = { embarcacao_id: string; lat: number; lng: number; atualizado_em: string };

export const posicoesQuery = queryOptions({
  queryKey: ["posicoes"],
  queryFn: async (): Promise<Posicao[]> => {
    const { data, error } = await supabase
      .from("posicoes")
      .select("embarcacao_id, lat, lng, atualizado_em");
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
