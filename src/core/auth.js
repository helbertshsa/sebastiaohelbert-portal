import { createClient } from '@supabase/supabase-js';
import { CONFIG, isSupabaseConfigured } from '../config.js';
import { showToast } from './ui-feedback.js';

let supabaseClient = null;

/**
 * Retorna a instância singleton do Supabase (ou null se placeholders não foram substituídos).
 */
export function getSupabase() {
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!supabaseClient) {
    supabaseClient = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
  }
  return supabaseClient;
}

/**
 * Dispara o login obrigatório com Google via Supabase OAuth.
 */
export async function signInWithGoogle() {
  const sb = getSupabase();
  if (!sb) {
    showToast(
      'Configure SUPABASE_URL e SUPABASE_ANON_KEY em src/config.js antes de entrar.',
      'warning',
      5500
    );
    return { error: new Error('Supabase não configurado') };
  }

  const { data, error } = await sb.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    showToast(`Erro ao iniciar login com Google: ${error.message}`, 'error');
    return { error };
  }

  return { data };
}

/**
 * Encerra a sessão atual do usuário.
 */
export async function signOut() {
  const sb = getSupabase();
  if (!sb) return;
  const { error } = await sb.auth.signOut();
  if (error) {
    showToast(`Erro ao sair: ${error.message}`, 'error');
  } else {
    showToast('Você saiu da sua conta.', 'info');
  }
}

/**
 * Busca a sessão atual.
 */
export async function getSession() {
  const sb = getSupabase();
  if (!sb) return null;
  const { data, error } = await sb.auth.getSession();
  if (error) {
    console.error('Erro ao obter sessão:', error);
    return null;
  }
  return data.session;
}

/**
 * Busca ou cria/sincroniza o perfil do usuário na tabela `profiles`.
 * @param {import('@supabase/supabase-js').User} user
 */
export async function fetchOrSyncProfile(user) {
  const sb = getSupabase();
  if (!sb || !user) return null;

  const meta = user.user_metadata || {};
  const fallbackName = meta.full_name || meta.name || user.email?.split('@')[0] || 'Técnico';
  const fallbackAvatar = meta.avatar_url || meta.picture || '';

  const { data: existing, error: fetchError } = await sb
    .from('profiles')
    .select('id, full_name, avatar_url, email, is_pro, pro_since')
    .eq('id', user.id)
    .maybeSingle();

  if (fetchError) {
    console.error('Erro ao buscar perfil:', fetchError);
    return {
      id: user.id,
      full_name: fallbackName,
      avatar_url: fallbackAvatar,
      email: user.email || '',
      is_pro: false,
    };
  }

  if (existing) {
    return existing;
  }

  const newProfile = {
    id: user.id,
    full_name: fallbackName,
    avatar_url: fallbackAvatar,
    email: user.email || '',
    is_pro: false,
  };

  const { data: inserted, error: insertError } = await sb
    .from('profiles')
    .upsert(newProfile, { onConflict: 'id' })
    .select('id, full_name, avatar_url, email, is_pro, pro_since')
    .single();

  if (insertError) {
    console.warn('Não foi possível criar perfil automaticamente:', insertError.message);
    return newProfile;
  }

  return inserted;
}

/**
 * Escuta mudanças de autenticação do Supabase.
 */
export function onAuthChange(callback) {
  const sb = getSupabase();
  if (!sb) return { unsubscribe: () => {} };
  const { data } = sb.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });
  return data.subscription;
}
