'use client';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { CONFIG } from './config';
import { ApiError } from './erros';

let cliente: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!cliente) {
    if (!CONFIG.supabaseUrl || !CONFIG.supabaseChavePublicavel) {
      throw new ApiError(
        0,
        'CONFIGURACAO',
        'Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY no arquivo .env.local e reinicie o front.',
        null,
      );
    }
    cliente = createClient(CONFIG.supabaseUrl, CONFIG.supabaseChavePublicavel, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'barbermais-sessao',
      },
    });
  }
  return cliente;
}

export interface SessaoApi {
  access_token: string;
  refresh_token: string;
}

export async function guardarSessao(sessao: SessaoApi): Promise<void> {
  const { error } = await supabase().auth.setSession({
    access_token: sessao.access_token,
    refresh_token: sessao.refresh_token,
  });
  if (error) throw error;
}

export async function tokenAtual(): Promise<string | null> {
  const { data } = await supabase().auth.getSession();
  return data.session?.access_token ?? null;
}

export async function apagarSessaoLocal(): Promise<void> {
  try {
    await supabase().auth.signOut({ scope: 'local' });
  } catch {
  }
  try {
    window.localStorage.removeItem('barbermais-sessao');
  } catch {
  }
}
