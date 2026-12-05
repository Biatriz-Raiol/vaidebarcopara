import { z } from "zod";

export const tarifaSchema = z.object({
  id: z.string(), category: z.string(), label: z.string(), amount: z.number(), currency: z.string(),
  source: z.string().nullable(), valid_until: z.string().nullable(),
  minimum_age: z.number().nullable(), maximum_age: z.number().nullable(),
  document_required: z.boolean(), rule_description: z.string().nullable(),
});
export const viagemSchema = z.object({
  id: z.string(), saida: z.string(), sentido: z.enum(["ida", "volta"]),
  origem: z.string(), destino: z.string(), vagas: z.number(), total_seats: z.number(),
  is_demo: z.boolean(), source: z.string().nullable(), valid_until: z.string().nullable(),
  embarcacao: z.object({ nome: z.string() }), tarifas: z.array(tarifaSchema),
});
export const reservaSchema = z.object({
  booking_id: z.string(), ticket_id: z.string(), code: z.string(), status: z.string(),
  amount: z.number(), pix_payload: z.string().nullable(), expires_at: z.string(), is_demo: z.boolean(),
});
export const confirmacaoSchema = z.object({ ticket_id: z.string(), code: z.string(), status: z.string() });
export type Tarifa = z.infer<typeof tarifaSchema>;
export type Viagem = z.infer<typeof viagemSchema>;
export type Reserva = z.infer<typeof reservaSchema>;

/** UX guard only; the database repeats these checks under a transaction lock. */
export function podeSimularCompra(viagem: Pick<Viagem, "is_demo" | "vagas" | "saida" | "valid_until" | "tarifas">, now = Date.now()) {
  return viagem.is_demo && viagem.vagas > 0 && Date.parse(viagem.saida) > now &&
    (viagem.valid_until === null || Date.parse(viagem.valid_until) > now) && viagem.tarifas.length > 0;
}

export function segundosRestantes(expiresAt: string | null, now = Date.now()): number {
  return expiresAt ? Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / 1000)) : 0;
}
/** Posição é considerada desatualizada após 2 minutos sem atualização. */
export function posicaoDesatualizada(timestamp: string, now = Date.now()): boolean {
  return now - Date.parse(timestamp) > 2 * 60_000;
}

/** Quantos dias (a partir de hoje) aparecem na escolha de data. */
export const DIAS_VISIVEIS = 7;
/** Cancelamento com estorno permitido até X horas antes da saída (1 dia). */
export const PRAZO_CANCELAMENTO_HORAS = 24;

export function prazoCancelamento(saida: string): Date {
  return new Date(Date.parse(saida) - PRAZO_CANCELAMENTO_HORAS * 3_600_000);
}
/** UX guard only; o banco repete essa regra em `cancelar_reserva`. */
export function podeEstornar(saida: string | null | undefined, now = Date.now()): boolean {
  if (!saida) return false;
  return prazoCancelamento(saida).getTime() >= now;
}
