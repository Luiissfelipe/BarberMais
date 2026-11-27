import { randomUUID } from 'node:crypto';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ClsMiddleware, ClsService } from 'nestjs-cls';
import { listarOrigensCors } from '../config/env.validation.js';
import type { VariaveisAmbiente } from '../config/env.validation.js';
import type { ContextoRequisicao } from './contexto-requisicao.js';
import { registrarRequisicao } from './log-requisicao.js';
import { criarPipeValidacao } from './validacao.js';

export function configurarApp(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  const origens = listarOrigensCors(
    app
      .get<ConfigService<VariaveisAmbiente, true>>(ConfigService)
      .get('CORS_ORIGENS', { infer: true }),
  );
  if (origens.length > 0) {
    app.enableCors({
      origin: origens,
      exposedHeaders: ['x-request-id'],
      maxAge: 600,
    });
  }
  app.use(
    new ClsMiddleware({
      generateId: true,
      idGenerator: () => randomUUID(),
      setup: (cls, req, res) =>
        registrarRequisicao(cls as ClsService<ContextoRequisicao>, req, res),
    }).use,
  );
  app.useGlobalPipes(criarPipeValidacao());
  app.enableShutdownHooks();
}
