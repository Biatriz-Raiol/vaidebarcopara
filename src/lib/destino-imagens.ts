import cotijuba from "@/assets/destino-cotijuba.jpg";
import combu from "@/assets/destino-combu.jpg";

/** Foto ilustrativa por destino (apenas visual; os dados vêm do banco). */
export function imagemDoDestino(nome: string): string | null {
  const n = nome.toLowerCase();
  if (n.includes("cotijuba")) return cotijuba;
  if (n.includes("combu")) return combu;
  return null;
}
