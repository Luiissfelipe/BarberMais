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
