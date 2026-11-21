import { describe, expect, it } from "vitest";
import { codigoCurto, rotuloTrajeto, formatarData, formatarHora, formatarValor } from "./format";

describe("formatação", () => {
  it("valor zero aparece como Grátis", () => {
    expect(formatarValor(0)).toBe("Grátis");
  });
  it("valores no formato R$ 15,00", () => {
    expect(formatarValor(15)).toBe("R$ 15,00");
    expect(formatarValor(7.5)).toBe("R$ 7,50");
  });
  it("data dd/mm e hora 24h no fuso de Belém", () => {
    // 17:00 UTC = 14:00 em Belém (UTC-3)
    expect(formatarData("2026-11-20T17:00:00Z")).toBe("20/11");
    expect(formatarHora("2026-11-20T17:00:00Z")).toBe("14:00");
  });
  it("código curto: 8 primeiros caracteres do id em maiúsculas", () => {
    expect(codigoCurto("ab12cd34-5678-90ef-aaaa-bbbbbbbbbbbb")).toBe("AB12CD34");
  });
  it("trajeto usa os dois portos fornecidos pelo cadastro", () => {
    expect(rotuloTrajeto("Belém", "Ilha de Cotijuba")).toBe("Belém → Cotijuba");
    expect(rotuloTrajeto("Ilha de Cotijuba", "Belém")).toBe("Cotijuba → Belém");
    expect(rotuloTrajeto("Porto A", "Porto B")).toBe("Porto A → Porto B");
  });
});
