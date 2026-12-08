import { Module } from '@nestjs/common';
import { BarbeariaController } from './barbearia.controller.js';
import { BarbeariaRepository } from './barbearia.repository.js';
import { BarbeariaService } from './barbearia.service.js';

@Module({
  controllers: [BarbeariaController],
  providers: [BarbeariaService, BarbeariaRepository],
  exports: [BarbeariaService],
})
export class BarbeariaModule {}
