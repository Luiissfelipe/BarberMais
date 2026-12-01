import { Module } from '@nestjs/common';
import { RegistroOperacaoModule } from '../registro-operacao/registro-operacao.module.js';
import { ClientesController } from './clientes.controller.js';
import { ClientesRepository } from './clientes.repository.js';
import { ClientesService } from './clientes.service.js';

@Module({
  imports: [RegistroOperacaoModule],
  controllers: [ClientesController],
  providers: [ClientesService, ClientesRepository],
})
export class ClientesModule {}
