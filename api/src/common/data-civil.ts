export const FORMATO_DATA = /^\d{4}-\d{2}-\d{2}$/;
const PRIMEIRA_DATA_ACEITA = '0001-01-01';

const formatadorDeBrasilia = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function hojeEmBrasilia(agora: Date = new Date()): string {
  const partes = Object.fromEntries(
    formatadorDeBrasilia
      .formatToParts(agora)
      .map(({ type, value }) => [type, value]),
  );
  return `${partes['year']}-${partes['month']}-${partes['day']}`;
}

export function ehDataReal(texto: string): boolean {
  if (!FORMATO_DATA.test(texto) || texto < PRIMEIRA_DATA_ACEITA) {
    return false;
  }
  const data = new Date(`${texto}T00:00:00.000Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().startsWith(texto);
}
