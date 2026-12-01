import { Module } from '@nestjs/common';
import { ServicosController } from './servicos.controller.js';
import { ServicosRepository } from './servicos.repository.js';
import { ServicosService } from './servicos.service.js';

@Module({
  controllers: [ServicosController],
  providers: [ServicosService, ServicosRepository],
})
export class ServicosModule {}
