import { Module } from '@nestjs/common';
import { PlanosAssinaturaController } from './planos-assinatura.controller.js';
import { PlanosAssinaturaRepository } from './planos-assinatura.repository.js';
import { PlanosAssinaturaService } from './planos-assinatura.service.js';

@Module({
  controllers: [PlanosAssinaturaController],
  providers: [PlanosAssinaturaService, PlanosAssinaturaRepository],
})
export class PlanosAssinaturaModule {}
