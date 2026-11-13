import { describe, expect, it } from "vitest";
import { codigoCurto, rotuloTrajeto, formatarData, formatarHora, formatarValor, precoPorTipo } from "./format";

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
  it("preço conforme o tipo de passagem", () => {
    const v = { preco_adulto: 15, preco_crianca: 7.5, preco_idoso: 0 };
    expect(precoPorTipo(v, "adulto")).toBe(15);
    expect(precoPorTipo(v, "crianca")).toBe(7.5);
    expect(precoPorTipo(v, "idoso")).toBe(0);
  });
  it("trajeto: ida sai de Belém, volta sai da ilha", () => {
    expect(rotuloTrajeto("ida", "Ilha de Cotijuba")).toBe("Belém → Cotijuba");
    expect(rotuloTrajeto("volta", "Ilha de Cotijuba")).toBe("Cotijuba → Belém");
    expect(rotuloTrajeto("ida", "Ilha do Combu")).toBe("Belém → Combu");
  });
});
