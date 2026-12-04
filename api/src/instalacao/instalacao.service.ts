import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { VariaveisAmbiente } from '../config/env.validation.js';
import type { Usuario } from '../generated/prisma/client.js';
import {
  ContaJaExiste,
  SupabaseAdminService,
} from '../supabase/supabase-admin.service.js';
import { InstalacaoRepository } from './instalacao.repository.js';

export class ErroInstalacao extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroInstalacao';
  }
}

@Injectable()
export class InstalacaoService {
  private readonly logger = new Logger(InstalacaoService.name);

  constructor(
    private readonly config: ConfigService<VariaveisAmbiente, true>,
    private readonly repository: InstalacaoRepository,
    private readonly supabase: SupabaseAdminService,
  ) {}

  async instalarAdministrador(): Promise<void> {
    const email = this.config.get('ADMIN_EMAIL', { infer: true });
    if (!email) {
      throw new ErroInstalacao('Defina ADMIN_EMAIL no .env');
    }

    const existente = await this.repository.buscarUsuarioPorEmail(email);
    if (existente) {
      await this.conferirInstalado(existente, email);
      return;
    }
    if (await this.repository.existeAdministrador()) {
      throw new ErroInstalacao(
        'Já existe um Administrador instalado, com outro e-mail; nada foi criado',
      );
    }

    const senha = this.config.get('ADMIN_SENHA', { infer: true });
    const nome = this.config.get('ADMIN_NOME', { infer: true });
    if (!senha || !nome) {
      throw new ErroInstalacao(
        'Defina ADMIN_SENHA e ADMIN_NOME no .env para instalar o Administrador',
      );
    }

    const id = await this.obterIdDaConta(email, senha);
    await this.repository.criarAdministrador({ id, email, nome });
    this.logger.log('Administrador instalado', { usuarioId: id });
  }

  private async conferirInstalado(
    existente: Usuario,
    email: string,
  ): Promise<void> {
    if (!existente.administrador) {
      throw new ErroInstalacao(
        'O e-mail informado já pertence a um usuário que não é Administrador',
      );
    }
    const idDaConta = await this.supabase.buscarIdPorEmail(email);
    if (idDaConta !== existente.id) {
      throw new ErroInstalacao(
        'A conta do Administrador no Supabase não corresponde ao usuário do banco',
      );
    }
    this.logger.log('Administrador já instalado', {
      usuarioId: existente.id,
    });
  }

  private async obterIdDaConta(email: string, senha: string): Promise<string> {
    try {
      return await this.supabase.criarConta(email, senha);
    } catch (erro) {
      if (!(erro instanceof ContaJaExiste)) {
        throw erro;
      }
    }
    const id = await this.supabase.buscarIdPorEmail(email);
    if (!id) {
      throw new ErroInstalacao(
        'O Supabase recusou o e-mail como já cadastrado, mas a conta não foi encontrada',
      );
    }
    await this.supabase.definirSenhaEConfirmarEmail(id, senha);
    this.logger.log('Conta já existente no Supabase reaproveitada', {
      usuarioId: id,
    });
    return id;
  }
}
