const TZ = "America/Belem";

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const dia = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: TZ });
const hora = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: TZ,
});
const semana = new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: TZ });
const semanaCurta = new Intl.DateTimeFormat("pt-BR", { weekday: "short", timeZone: TZ });

/** Valor zero aparece como "Grátis"; demais como "R$ 15,00". */
export function formatarValor(valor: number): string {
  if (Number(valor) === 0) return "Grátis";
  return brl.format(Number(valor)).replace(/\u00a0/g, " ");
}

/** Data no formato dd/mm (fuso de Belém). */
export function formatarData(iso: string): string {
  return dia.format(new Date(iso));
}

/** Horário 24h hh:mm (fuso de Belém). */
export function formatarHora(iso: string): string {
  return hora.format(new Date(iso));
}

export function diaDaSemana(iso: string): string {
  const s = semana.format(new Date(iso));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Dia da semana abreviado: "Sáb", "Seg"... (fuso de Belém). */
export function diaCurto(iso: string): string {
  const s = semanaCurta.format(new Date(iso)).replace(".", "");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "Ilha de Cotijuba" -> "Cotijuba". */
export function nomeCurto(destino: string): string {
  return destino.replace(/^Ilha d[aeo]s?\s+/i, "");
}

/** Port names are supplied by the persisted route, never assumed. */
export function rotuloTrajeto(origem: string, destino: string): string {
  return `${nomeCurto(origem)} → ${nomeCurto(destino)}`;
}

/** Código curto da passagem: 8 primeiros caracteres do id, em maiúsculas. */
export function codigoCurto(id: string): string {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

/** Traduz erros técnicos para mensagens amigáveis. */
export function mensagemAmigavel(erro: unknown, padrao = "Algo deu errado. Tente novamente."): string {
  const msg =
    erro && typeof erro === "object" && "message" in erro
      ? String((erro as { message: unknown }).message)
      : typeof erro === "string"
        ? erro
        : "";
  if (!msg) return padrao;
  if (/Invalid login credentials/i.test(msg)) return "E-mail ou senha incorretos.";
  if (/already registered|already been registered/i.test(msg))
    return "Este e-mail já está cadastrado. Tente entrar.";
  if (/Password should be at least/i.test(msg)) return "A senha precisa ter pelo menos 6 caracteres.";
  if (/pwned|leaked|weak/i.test(msg))
    return "Essa senha é fraca ou já apareceu em vazamentos. Escolha outra.";
  if (/valid email|invalid email|Unable to validate email/i.test(msg)) return "Informe um e-mail válido.";
  if (/Failed to fetch|NetworkError|network/i.test(msg))
    return "Sem conexão com a internet. Verifique e tente novamente.";
  if (/rate limit/i.test(msg)) return "Muitas tentativas seguidas. Aguarde um pouco.";
  if (/JWT|permission denied|not authorized/i.test(msg))
    return "Sua sessão expirou. Entre novamente.";
  // Mensagens já em português vindas do banco (ex.: "Não há mais vagas nesta viagem.")
  if (/[áàâãéêíóôõúç]|viagem|passagem|vagas|Informe|Você/i.test(msg)) return msg;
  return padrao;
}
