/**
 * Configurações públicas do Portal sebastiãohelbert.com.br
 *
 * IMPORTANTE DE SEGURANÇA:
 * - Nunca coloque chaves secretas (SERVICE_ROLE_KEY, MP_ACCESS_TOKEN) neste arquivo.
 * - Todas as variáveis aqui são públicas (expostas no bundle do navegador).
 * - Você pode usar variáveis de ambiente Vite (.env com prefixo VITE_) ou editar
 *   os valores diretamente abaixo.
 */

export const CONFIG = {
  // Supabase (Projeto > Settings > API)
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL || 'https://elbylgbigxyiwnyuxffj.supabase.co',
  SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_TxZVyttLLOy8kk4I0HZmnA_uAHBhJIU',

  // Comunidade WhatsApp
  WHATSAPP_GROUP_URL:
    import.meta.env.VITE_WHATSAPP_GROUP_URL || 'https://chat.whatsapp.com/SEU_CONVITE_AQUI',

  // Mercado Pago (Chave pública + URL base do Checkout Pro)
  MP_PUBLIC_KEY: import.meta.env.VITE_MP_PUBLIC_KEY || 'APP_USR-SUA-CHAVE-PUBLICA-MP',
  CHECKOUT_BASE_URL:
    import.meta.env.VITE_CHECKOUT_BASE_URL || 'https://www.mercadopago.com.br/checkout/v1/redirect',

  // Servidor Node/Express (/server no Render) para Pix QR Code transparente e webhook
  API_SERVER_URL:
    import.meta.env.VITE_API_SERVER_URL || 'https://seu-servidor-mp.onrender.com',

  // Nome da marca exibida na UI
  SITE_NAME: 'Sebastião Helbert',
  SITE_DOMAIN: 'sebastiãohelbert.com.br',
};

/**
 * Verifica se as credenciais reais do Supabase já foram configuradas.
 */
export function isSupabaseConfigured() {
  return (
    Boolean(CONFIG.SUPABASE_URL) &&
    Boolean(CONFIG.SUPABASE_ANON_KEY) &&
    !CONFIG.SUPABASE_URL.includes('SEU-PROJETO') &&
    !CONFIG.SUPABASE_ANON_KEY.includes('SUA_SUPABASE_ANON_KEY')
  );
}

/**
 * Verifica se a URL do servidor /server (Render) foi configurada para Pix transparente.
 */
export function isApiServerConfigured() {
  return (
    Boolean(CONFIG.API_SERVER_URL) &&
    !CONFIG.API_SERVER_URL.includes('seu-servidor-mp.onrender.com')
  );
}
