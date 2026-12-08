import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER } from '@nestjs/core';
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { ClsModule } from 'nestjs-cls';
import { AuthModule } from './auth/auth.module.js';
import { BarbeariaModule } from './barbearia/barbearia.module.js';
import { ClientesModule } from './clientes/clientes.module.js';
import { FiltroExcecoes } from './common/erros/filtro-excecoes.js';
import { validarVariaveisAmbiente } from './config/env.validation.js';
import { DatabaseModule } from './database/database.module.js';
import { PrismaService } from './database/prisma.service.js';
import { PlanosAssinaturaModule } from './planos-assinatura/planos-assinatura.module.js';
import { ProfissionaisModule } from './profissionais/profissionais.module.js';
import { RegistroOperacaoModule } from './registro-operacao/registro-operacao.module.js';
import { ServicosModule } from './servicos/servicos.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validarVariaveisAmbiente,
    }),
    DatabaseModule,
    ClsModule.forRoot({
      global: true,
      plugins: [
        new ClsPluginTransactional({
          imports: [DatabaseModule],
          adapter: new TransactionalAdapterPrisma({
            prismaInjectionToken: PrismaService,
            defaultTxOptions: { timeout: 15_000 },
          }),
        }),
      ],
    }),
    RegistroOperacaoModule,
    AuthModule,
    BarbeariaModule,
    ServicosModule,
    ProfissionaisModule,
    ClientesModule,
    PlanosAssinaturaModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: FiltroExcecoes }],
})
export class AppModule {}
