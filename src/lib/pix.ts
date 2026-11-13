/**
 * Gera um código Pix "copia e cola" no formato BR Code apenas para SIMULAÇÃO.
 * A chave é fictícia: nenhum pagamento real é feito.
 */
function campo(id: string, valor: string): string {
  return id + String(valor.length).padStart(2, "0") + valor;
}

function crc16(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
      crc &= 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function gerarPixSimulado(valor: number, referencia: string): string {
  const conta = campo("00", "br.gov.bcb.pix") + campo("01", "simulacao@vaidebarco.app");
  const ref = referencia.replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "VAIDEBARCO";
  const semCrc =
    campo("00", "01") +
    campo("26", conta) +
    campo("52", "0000") +
    campo("53", "986") +
    campo("54", valor.toFixed(2)) +
    campo("58", "BR") +
    campo("59", "VAI DE BARCO") +
    campo("60", "BELEM") +
    campo("62", campo("05", ref)) +
    "6304";
  return semCrc + crc16(semCrc);
}
