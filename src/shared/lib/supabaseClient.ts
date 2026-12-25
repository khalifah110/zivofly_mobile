// Phone version of the website's src/lib/supabaseClient.ts.
// Same project, same exports. Only the session storage differs (phone storage, not the browser).
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://epmrelszczsxirbansrl.supabase.co';
// Public anon key (the same one the website ships). Row level security protects the data.
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVwbXJlbHN6Y3pzeGlyYmFuc3JsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE2Njg1NTAsImV4cCI6MjEwNzI0NDU1MH0.bdX8BNClNXK-62aArOaYa9m7UIDIzjuVtuIDfr0zSWY';

export function normalizeSupabaseUrl(url: string): string {
  if (!url) return '';
  return url.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
}

export const SUPABASE_URL = normalizeSupabaseUrl(
  process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL
);
export const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() || DEFAULT_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: 'zivofly_supabase_auth_token',
    flowType: 'pkce',
  },
});

// Refresh the login only while the app is open (Supabase guide for React Native).
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase?.auth.startAutoRefresh();
  else supabase?.auth.stopAutoRefresh();
});

export interface SupabaseHealthCheckResult {
  isConfigured: boolean;
  connected: boolean;
  url: string;
  hasKey: boolean;
  error?: string;
  latencyMs?: number;
}

export async function testSupabaseConnection(): Promise<SupabaseHealthCheckResult> {
  const start = Date.now();
  try {
    const { error } = await supabase!.from('profiles').select('id').limit(1);
    const latencyMs = Date.now() - start;
    return { isConfigured: true, connected: !error, url: SUPABASE_URL, hasKey: true, error: error?.message, latencyMs };
  } catch (err: any) {
    return {
      isConfigured: true,
      connected: false,
      url: SUPABASE_URL,
      hasKey: true,
      error: err?.message || 'Network request failed',
      latencyMs: Date.now() - start,
    };
  }
}
