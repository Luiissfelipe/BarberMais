function semBarraNoFim(valor: string): string {
  return valor.replace(/\/+$/, '');
}

export const CONFIG = {
  apiUrl: semBarraNoFim(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000'),
  supabaseUrl: semBarraNoFim(process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''),
  supabaseChavePublicavel: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '',
  prazoRequisicaoMs: 20_000,
} as const;
