import { Module } from '@nestjs/common';
import { AppModule } from '../app.module.js';
import { SupabaseModule } from '../supabase/supabase.module.js';
import { InstalacaoRepository } from './instalacao.repository.js';
import { InstalacaoService } from './instalacao.service.js';

@Module({
  imports: [AppModule, SupabaseModule],
  providers: [InstalacaoRepository, InstalacaoService],
})
export class InstalacaoModule {}
