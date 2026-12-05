import { describe, expect, it } from "vitest";
import { podeEstornar, posicaoDesatualizada } from "./transport";

describe("posicaoDesatualizada", () => {
  const agora = Date.parse("2026-11-23T12:00:00Z");
  it("não marca com 2 minutos exatos", () => expect(posicaoDesatualizada("2026-11-23T11:58:00Z", agora)).toBe(false));
  it("marca com mais de 2 minutos", () => expect(posicaoDesatualizada("2026-11-23T11:57:59Z", agora)).toBe(true));
});

describe("podeEstornar (cancelamento com estorno até 1 dia antes)", () => {
  const agora = Date.parse("2026-12-10T12:00:00Z");
  it("permite com exatamente 24 h de antecedência", () => expect(podeEstornar("2026-12-11T12:00:00Z", agora)).toBe(true));
  it("permite com mais de 24 h", () => expect(podeEstornar("2026-12-15T09:00:00Z", agora)).toBe(true));
  it("recusa com menos de 24 h", () => expect(podeEstornar("2026-12-11T11:59:59Z", agora)).toBe(false));
  it("recusa depois da partida", () => expect(podeEstornar("2026-12-10T11:00:00Z", agora)).toBe(false));
  it("recusa sem data de partida", () => expect(podeEstornar(undefined, agora)).toBe(false));
});
