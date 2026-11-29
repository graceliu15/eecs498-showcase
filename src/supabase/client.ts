import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabaseConfigError = !url || !publishableKey
  ? 'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.'
  : null;

export const supabaseClient: SupabaseClient | null = url && publishableKey
  ? createClient(url, publishableKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

export function getPublicSupabaseConfig(): { url: string; publishableKey: string } {
  if (!url || !publishableKey) throw new Error(supabaseConfigError ?? 'Supabase is not configured.');
  return { url, publishableKey };
}

export function requireSupabaseClient(): SupabaseClient {
  if (!supabaseClient) throw new Error(supabaseConfigError ?? 'Supabase is not configured.');
  return supabaseClient;
}

export function getAuthRedirectUrl(): string {
  const configuredBase = import.meta.env.VITE_APP_BASE_URL as string | undefined;
  if (configuredBase) return configuredBase;
  return new URL(import.meta.env.BASE_URL, window.location.origin).toString();
}
