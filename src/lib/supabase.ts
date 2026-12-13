import { SupabaseClient, createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

export function isSupabaseConfigurada(): boolean {
  if (!supabaseUrl || !supabaseAnonKey) return false;
  if (supabaseAnonKey === 'COLE_AQUI_A_CHAVE') return false;
  if (supabaseAnonKey.includes('service_role')) return false;
  return true;
}

export const supabase: SupabaseClient | null = isSupabaseConfigurada()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
