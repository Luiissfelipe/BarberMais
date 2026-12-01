import type { HorarioAtendimentoDto } from './horario-atendimento.dto.js';
import { ListaDeHorarios } from './lista-de-horarios.decorator.js';

export class AlterarHorariosDto {
  @ListaDeHorarios()
  horarios!: HorarioAtendimentoDto[];
}
