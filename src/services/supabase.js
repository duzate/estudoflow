import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export async function loadUserData(accessToken) {
  const response = await fetch('/api/data', {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Falha ao carregar dados.');
  return result.data;
}

export async function saveUserData(accessToken, data) {
  const response = await fetch('/api/data', {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ data })
  });
  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.error || 'Falha ao salvar dados.');
  }
}
