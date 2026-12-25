import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const rawKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

// Guard against accidentally pasting a secret/service_role key into frontend env vars.
const looksLikeSecretKey = rawKey.startsWith('sb_secret_') || /service_role/i.test(rawKey);

function normalizeSupabaseUrl(url) {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:') return parsed.origin;
    // Allow plain HTTP only for local Supabase CLI development
    if (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
      return parsed.origin;
    }
    return '';
  } catch {
    return '';
  }
}

export const supabaseUrl = normalizeSupabaseUrl(rawUrl);
export const supabaseConfigError = looksLikeSecretKey
  ? 'A private secret key was detected in VITE_SUPABASE_PUBLISHABLE_KEY. Remove it immediately and use only your publishable/anon key.'
  : rawUrl && !supabaseUrl
    ? 'VITE_SUPABASE_URL must use HTTPS (or localhost for local development).'
    : '';

export const isSupabaseConfigured = Boolean(supabaseUrl && rawKey && !looksLikeSecretKey);

// Only instantiate the Supabase client when valid public env vars are present.
// Sessions use PKCE and Supabase's managed storage; no custom tokens are placed in localStorage.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, rawKey, {
      auth: {
        flowType: 'pkce',
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;
