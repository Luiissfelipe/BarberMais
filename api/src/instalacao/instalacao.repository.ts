import { Inject, Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { normalizarEmail } from '../common/normalizar-email.js';
import type { TransacaoHost } from '../database/transacao-host.js';
import type { Usuario } from '../generated/prisma/client.js';

export interface NovoAdministrador {
  id: string;
  email: string;
  nome: string;
}

@Injectable()
export class InstalacaoRepository {
  constructor(
    @Inject(TransactionHost) private readonly txHost: TransacaoHost,
  ) {}

  buscarUsuarioPorEmail(email: string): Promise<Usuario | null> {
    return this.txHost.tx.usuario.findFirst({
      where: { email: normalizarEmail(email) },
    });
  }

  async existeAdministrador(): Promise<boolean> {
    const total = await this.txHost.tx.usuario.count({
      where: { administrador: true },
    });
    return total > 0;
  }

  criarAdministrador(dados: NovoAdministrador): Promise<Usuario> {
    return this.txHost.tx.usuario.create({
      data: {
        id: dados.id,
        email: normalizarEmail(dados.email),
        nome: dados.nome,
        administrador: true,
      },
    });
  }
}
