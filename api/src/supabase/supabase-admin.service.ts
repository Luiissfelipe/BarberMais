import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { normalizarEmail } from '../common/normalizar-email.js';
import type { VariaveisAmbiente } from '../config/env.validation.js';

export class ContaJaExiste extends Error {
  constructor() {
    super('Já existe uma conta com este e-mail');
    this.name = 'ContaJaExiste';
  }
}

const POR_PAGINA = 1000;

@Injectable()
export class SupabaseAdminService {
  private readonly cliente: SupabaseClient;

  constructor(config: ConfigService<VariaveisAmbiente, true>) {
    this.cliente = createClient(
      config.get('SUPABASE_URL', { infer: true }),
      config.get('SUPABASE_SECRET_KEY', { infer: true }),
      { auth: { autoRefreshToken: false, persistSession: false } },
    );
  }

  async criarConta(email: string, senha: string): Promise<string> {
    const { data, error } = await this.cliente.auth.admin.createUser({
      email,
      password: senha,
      email_confirm: true,
    });
    if (error) {
      if (error.code === 'email_exists') {
        throw new ContaJaExiste();
      }
      throw error;
    }
    return data.user.id;
  }

  async definirSenhaEConfirmarEmail(id: string, senha: string): Promise<void> {
    const { error } = await this.cliente.auth.admin.updateUserById(id, {
      password: senha,
      email_confirm: true,
    });
    if (error) {
      throw error;
    }
  }

  async buscarIdPorEmail(email: string): Promise<string | null> {
    const emailNormalizado = normalizarEmail(email);
    let pagina: number | null = 1;
    while (pagina !== null) {
      const { data, error } = await this.cliente.auth.admin.listUsers({
        page: pagina,
        perPage: POR_PAGINA,
      });
      if (error) {
        throw error;
      }
      const usuario = data.users.find(
        (u) => u.email && normalizarEmail(u.email) === emailNormalizado,
      );
      if (usuario) {
        return usuario.id;
      }
      pagina = data.nextPage;
    }
    return null;
  }
}
