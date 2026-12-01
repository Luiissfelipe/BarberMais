import { DiaSemana } from '../generated/prisma/enums.js';

export const DIAS_DA_SEMANA: readonly { dia: DiaSemana; nome: string }[] = [
  { dia: DiaSemana.SEGUNDA, nome: 'Segunda-feira' },
  { dia: DiaSemana.TERCA, nome: 'Terça-feira' },
  { dia: DiaSemana.QUARTA, nome: 'Quarta-feira' },
  { dia: DiaSemana.QUINTA, nome: 'Quinta-feira' },
  { dia: DiaSemana.SEXTA, nome: 'Sexta-feira' },
  { dia: DiaSemana.SABADO, nome: 'Sábado' },
  { dia: DiaSemana.DOMINGO, nome: 'Domingo' },
];

export function posicaoDoDia(dia: DiaSemana): number {
  return DIAS_DA_SEMANA.findIndex((item) => item.dia === dia);
}

export function nomeDoDia(dia: DiaSemana): string {
  return DIAS_DA_SEMANA[posicaoDoDia(dia)]?.nome ?? dia;
}
