import { describe, expect, it } from "vitest";
import { posicaoDesatualizada } from "./transport";

describe("posicaoDesatualizada", () => {
  const agora = Date.parse("2026-11-23T12:00:00Z");
  it("não marca com 2 minutos exatos", () => expect(posicaoDesatualizada("2026-11-23T11:58:00Z", agora)).toBe(false));
  it("marca com mais de 2 minutos", () => expect(posicaoDesatualizada("2026-11-23T11:57:59Z", agora)).toBe(true));
});
