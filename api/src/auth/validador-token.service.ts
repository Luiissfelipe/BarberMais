import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, errors, jwtVerify } from 'jose';
import type { JWTPayload } from 'jose';
import { ErroDeNegocio } from '../common/erros/erro-de-negocio.js';
import { Mensagens } from '../common/mensagens/mensagens.js';
import { MensagensTecnicas } from '../common/mensagens/mensagens-tecnicas.js';
import type { VariaveisAmbiente } from '../config/env.validation.js';

export interface SessaoDoToken {
  usuarioId: string;
  inicioDaSessao: Date;
}

const VALIDADE_DAS_CHAVES_MS = 600_000;
const INTERVALO_ENTRE_RECARGAS_MS = 30_000;
const PRAZO_DO_JWKS_MS = 5_000;
const TOLERANCIA_DE_RELOGIO_S = 5;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CODIGOS_DE_FALHA_DO_SERVICO: readonly string[] = [
  'ERR_JOSE_GENERIC',
  'ERR_JWKS_TIMEOUT',
  'ERR_JWKS_INVALID',
  'ERR_JWK_INVALID',
];

function falhaDoServico(erro: unknown): boolean {
  return (
    !(erro instanceof errors.JOSEError) ||
    CODIGOS_DE_FALHA_DO_SERVICO.includes(erro.code)
  );
}

function extrairInicioDaSessao(payload: JWTPayload): Date | null {
  if (!Array.isArray(payload.amr)) {
    return null;
  }
  let maisAntigo: number | null = null;
  for (const entrada of payload.amr as unknown[]) {
    if (typeof entrada !== 'object' || entrada === null) continue;
    const { method, timestamp } = entrada as Record<string, unknown>;
    if (
      method === 'password' &&
      typeof timestamp === 'number' &&
      Number.isSafeInteger(timestamp * 1000) &&
      (maisAntigo === null || timestamp < maisAntigo)
    ) {
      maisAntigo = timestamp;
    }
  }
  return maisAntigo === null ? null : new Date(maisAntigo * 1000);
}

@Injectable()
export class ValidadorToken {
  private readonly logger = new Logger(ValidadorToken.name);
  private readonly emissor: string;
  private readonly chaves: ReturnType<typeof createRemoteJWKSet>;

  constructor(config: ConfigService<VariaveisAmbiente, true>) {
    const base = config
      .get('SUPABASE_URL', { infer: true })
      .replace(/\/+$/, '');
    this.emissor = `${base}/auth/v1`;
    this.chaves = createRemoteJWKSet(
      new URL(`${this.emissor}/.well-known/jwks.json`),
      {
        cacheMaxAge: VALIDADE_DAS_CHAVES_MS,
        cooldownDuration: INTERVALO_ENTRE_RECARGAS_MS,
        timeoutDuration: PRAZO_DO_JWKS_MS,
      },
    );
  }

  async validar(token: string): Promise<SessaoDoToken> {
    let payload: JWTPayload;
    try {
      ({ payload } = await jwtVerify(token, this.chaves, {
        algorithms: ['ES256'],
        issuer: this.emissor,
        audience: 'authenticated',
        requiredClaims: ['sub', 'exp'],
        clockTolerance: TOLERANCIA_DE_RELOGIO_S,
      }));
    } catch (erro) {
      if (falhaDoServico(erro)) {
        this.logger.warn('Falha ao obter as chaves de validação do token', {
          erro: erro instanceof Error ? erro.name : 'desconhecido',
          codigo: (erro as { code?: unknown }).code,
        });
        throw new ErroDeNegocio(MensagensTecnicas.SERVICO_INDISPONIVEL);
      }
      throw new ErroDeNegocio(Mensagens.MSGE_48);
    }

    const inicioDaSessao = extrairInicioDaSessao(payload);
    if (
      typeof payload.sub !== 'string' ||
      !UUID.test(payload.sub) ||
      !inicioDaSessao
    ) {
      throw new ErroDeNegocio(Mensagens.MSGE_48);
    }
    return { usuarioId: payload.sub.toLowerCase(), inicioDaSessao };
  }
}
