import type { DiaSemana } from './tipos';

export const DIAS_SEMANA: readonly { dia: DiaSemana; nome: string; abrev: string }[] = [
  { dia: 'SEGUNDA', nome: 'Segunda-feira', abrev: 'Seg' },
  { dia: 'TERCA', nome: 'Terça-feira', abrev: 'Ter' },
  { dia: 'QUARTA', nome: 'Quarta-feira', abrev: 'Qua' },
  { dia: 'QUINTA', nome: 'Quinta-feira', abrev: 'Qui' },
  { dia: 'SEXTA', nome: 'Sexta-feira', abrev: 'Sex' },
  { dia: 'SABADO', nome: 'Sábado', abrev: 'Sáb' },
  { dia: 'DOMINGO', nome: 'Domingo', abrev: 'Dom' },
];

export const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export const HORA = /^([01]\d|2[0-3]):(00|15|30|45)$/;

export const SENHA_MINIMA = 8;
export const SENHA_MAXIMA = 64;
const SENHA_MAXIMA_EM_BYTES = 72;

export function senhaValida(senha: string): boolean {
  return (
    senha.length >= SENHA_MINIMA &&
    senha.length <= SENHA_MAXIMA &&
    new TextEncoder().encode(senha).length <= SENHA_MAXIMA_EM_BYTES
  );
}
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const HORARIOS_15_MIN: readonly string[] = Array.from({ length: 96 }, (_, i) => {
  const h = String(Math.floor(i / 4)).padStart(2, '0');
  const m = String((i % 4) * 15).padStart(2, '0');
  return `${h}:${m}`;
});

export function codigo3(codigo: number): string {
  return String(codigo).padStart(3, '0');
}

export function digitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

export function decimal(valor: number): string {
  return valor.toFixed(2).replace('.', ',');
}

export function paraNumero(texto: string): number | null {
  const t = texto.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Number(t);
}

export function comissaoValida(texto: string): number | null {
  const t = texto.trim().replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const v = Number(t);
  return v <= 100 ? v : null;
}

export function semAcento(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function mascaraTelefone(valor: string): string {
  const d = digitos(valor).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function mascaraCep(valor: string): string {
  const d = digitos(valor).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

export function mascaraHora(valor: string): string {
  const d = digitos(valor).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d;
}

export function mascaraData(valor: string): string {
  const d = digitos(valor).slice(0, 8);
  let r = d.slice(0, 2);
  if (d.length > 2) r += `/${d.slice(2, 4)}`;
  if (d.length > 4) r += `/${d.slice(4)}`;
  return r;
}

export function hoje(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

export function dataParaIso(valor: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor);
  if (!m) return null;
  const [dia, mes, ano] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const data = new Date(ano, mes - 1, dia);
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia) return null;
  const fimDeHoje = new Date();
  fimDeHoje.setHours(23, 59, 59, 999);
  if (data > fimDeHoje || ano < 1) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

export function resumoDias(dias: readonly DiaSemana[]): string {
  const indices = DIAS_SEMANA.map((d, i) => (dias.includes(d.dia) ? i : -1)).filter((i) => i >= 0);
  if (!indices.length) return '—';
  const emSequencia = indices.length > 2 && indices[indices.length - 1] - indices[0] === indices.length - 1;
  return emSequencia
    ? `${DIAS_SEMANA[indices[0]].abrev} a ${DIAS_SEMANA[indices[indices.length - 1]].abrev}`
    : indices.map((i) => DIAS_SEMANA[i].abrev).join(', ');
}
