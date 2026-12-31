# Backend Mercado Pago (`/server`) — Deploy no Render

Este servidor Node.js/Express é responsável por:
1. `POST /api/mp/create-payment`: gerar QR Code Pix transparente (copia-e-cola + imagem base64) ou preferência de Cartão no Mercado Pago.
2. `POST /api/mp/webhook`: receber a notificação do Mercado Pago e ativar automaticamente `is_pro = true` na tabela `profiles` do Supabase.

## Variáveis de Ambiente no Render

Configure no painel do **Render** (Web Service com Root Directory = `server`):

- `PORT`: `10000` (ou padrão do Render)
- `MP_ACCESS_TOKEN`: seu Access Token de produção (ou teste) do Mercado Pago (`APP_USR-...`)
- `SUPABASE_URL`: URL do seu projeto Supabase (`https://xxxx.supabase.co`)
- `SUPABASE_SERVICE_ROLE_KEY`: chave `service_role` do Supabase (**nunca** exponha no frontend)
- `PUBLIC_SERVER_URL`: URL pública deste serviço no Render (ex.: `https://sebastiaohelbert-mp.onrender.com`)
- `FRONTEND_ORIGIN`: `https://sebastiaohelbert.com.br,http://localhost:5173`

## Comandos no Render
- **Build Command:** `npm install`
- **Start Command:** `npm start`
