import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { criarLogger } from '../common/logger.js';
import { InstalacaoModule } from './instalacao.module.js';
import { ErroInstalacao, InstalacaoService } from './instalacao.service.js';

function registrarFalha(erro: unknown): void {
  const logger = new Logger('Instalacao');
  if (erro instanceof ErroInstalacao) {
    logger.fatal(erro.message);
    return;
  }
  const nome =
    erro instanceof Error ? erro.name : 'valor lançado que não é um Error';
  const codigo = (erro as { code?: unknown } | null)?.code;
  logger.fatal(
    `Falha ao instalar o Administrador: ${typeof codigo === 'string' ? `${nome} ${codigo}` : nome}`,
  );
}

try {
  const app = await NestFactory.createApplicationContext(InstalacaoModule, {
    logger: criarLogger(process.env.NODE_ENV),
  });
  try {
    await app.get(InstalacaoService).instalarAdministrador();
  } finally {
    await app.close();
  }
} catch (erro) {
  registrarFalha(erro);
  process.exitCode = 1;
}
