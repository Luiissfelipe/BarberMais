export const PADRAO_HORARIO = '^([01]\\d|2[0-3]):(00|15|30|45)$';

const HORARIO_NA_GRADE = new RegExp(PADRAO_HORARIO);

// Diz se o valor é um horário HH:MM na grade de 15 minutos
export function horarioValido(
  valor: string | null | undefined,
): valor is string {
  return typeof valor === 'string' && HORARIO_NA_GRADE.test(valor);
}
