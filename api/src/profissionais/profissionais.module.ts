import { Module } from '@nestjs/common';
import { BarbeariaModule } from '../barbearia/barbearia.module.js';
import { RegistroOperacaoModule } from '../registro-operacao/registro-operacao.module.js';
import { SupabaseModule } from '../supabase/supabase.module.js';
import { ProfissionaisController } from './profissionais.controller.js';
import { ProfissionaisRepository } from './profissionais.repository.js';
import { ProfissionaisService } from './profissionais.service.js';

@Module({
  imports: [BarbeariaModule, SupabaseModule, RegistroOperacaoModule],
  controllers: [ProfissionaisController],
  providers: [ProfissionaisService, ProfissionaisRepository],
})
export class ProfissionaisModule {}
