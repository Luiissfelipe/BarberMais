import { Inject, Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { TransacaoHost } from '../database/transacao-host.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { DiaSemana } from '../generated/prisma/enums.js';

const COM_HORARIOS = {
  horarios: { orderBy: { diaSemana: 'asc' } },
} satisfies Prisma.BarbeariaInclude;

export type BarbeariaComHorarios = Prisma.BarbeariaGetPayload<{
  include: typeof COM_HORARIOS;
}>;

export interface NovoHorario {
  diaSemana: DiaSemana;
  aberto: boolean;
  abertura: string | null;
  fechamento: string | null;
}

export interface NovosDadosBarbearia {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string | null;
  bairro: string;
  cidade: string;
  uf: string;
  horarios: NovoHorario[];
}

@Injectable()
export class BarbeariaRepository {
  constructor(
    @Inject(TransactionHost) private readonly txHost: TransacaoHost,
  ) {}

  buscar(): Promise<BarbeariaComHorarios | null> {
    return this.txHost.tx.barbearia.findFirst({ include: COM_HORARIOS });
  }

  // Trava a barbearia contra outra alteração e contra a gravação de horários de profissional
  async travarParaAlteracao(): Promise<void> {
    await this.txHost.tx.$queryRaw`SELECT 1 FROM "Barbearia" FOR UPDATE`;
  }

  // Impede a alteração da barbearia até o fim da transação, sem bloquear outras leituras
  async travarParaLeitura(): Promise<void> {
    await this.txHost.tx.$queryRaw`SELECT 1 FROM "Barbearia" FOR SHARE`;
  }

  // Conta os profissionais com atendimento em dia fechado ou fora da abertura e do fechamento
  contarProfissionaisFora(horarios: NovoHorario[]): Promise<number> {
    const fora = horarios.map(
      ({
        diaSemana,
        abertura,
        fechamento,
      }): Prisma.HorarioAtendimentoWhereInput =>
        abertura && fechamento
          ? {
              diaSemana,
              OR: [{ inicio: { lt: abertura } }, { fim: { gt: fechamento } }],
            }
          : { diaSemana },
    );
    return this.txHost.tx.profissional.count({
      where: { horarios: { some: { OR: fora } } },
    });
  }

  atualizar(
    id: string,
    dados: NovosDadosBarbearia,
  ): Promise<BarbeariaComHorarios> {
    const { horarios, ...endereco } = dados;
    return this.txHost.tx.barbearia.update({
      where: { id },
      data: {
        ...endereco,
        horarios: {
          update: horarios.map(({ diaSemana, ...horario }) => ({
            where: { barbeariaId_diaSemana: { barbeariaId: id, diaSemana } },
            data: horario,
          })),
        },
      },
      include: COM_HORARIOS,
    });
  }
}
