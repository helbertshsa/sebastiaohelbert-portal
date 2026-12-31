# Portal Sebastião Helbert (`sebastiãohelbert.com.br`)

Portal técnico de Eletrotécnica construído com **Vite (HTML, CSS e JavaScript modular)**, **Supabase** (Auth Google + Postgres + RLS + Ranking Semanal), **Cloudflare Pages** (frontend) e **Node.js/Express no Render** (pagamentos Mercado Pago Pix QR Code + Cartão + Webhook).

---

## 1. Rodar Localmente

Basta dar duplo clique em `iniciar_teste.bat` (Windows) ou executar no terminal:

```bash
npm install
npm run dev
```

---

## 2. Configurar Supabase + Google OAuth

1. Crie um projeto no [Supabase](https://supabase.com/).
2. Abra o **SQL Editor** e execute todo o conteúdo de `supabase/schema.sql`.
3. Em **Authentication > Providers > Google**, ative o provedor Google e informe o *Client ID* e *Client Secret* gerados no Google Cloud Console.
4. Em **Authentication > URL Configuration**, adicione:
   - Site URL: `https://sebastiaohelbert.com.br` (ou `http://localhost:5173` para testes)
   - Redirect URLs: `http://localhost:5173` e `https://sebastiaohelbert.com.br`
5. Copie a `SUPABASE_URL` e a `SUPABASE_ANON_KEY` (Project Settings > API) para `src/config.js` (ou crie um `.env` com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`).

---

## 3. Configurar Mercado Pago (Pix + Cartão)

- **Modo Imediato (Checkout Pro):** edite os links `mpCheckoutUrl` em `src/data/store.json`.
- **Modo Integrado (Pix QR Code transparente + liberação automática do Plano PRO):**
  1. Suba a pasta `server/` no **Render** seguindo `server/README.md`.
  2. Configure `API_SERVER_URL` em `src/config.js` (ou `VITE_API_SERVER_URL`) com a URL do Render.

---

## 4. Hospedar Frontend no Cloudflare Pages via Git

1. Faça push deste repositório para o GitHub/GitLab.
2. No painel do **Cloudflare Pages**, conecte o repositório.
3. Configurações de build:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Em **Settings > Environment variables**, adicione as variáveis `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_WHATSAPP_GROUP_URL`, `VITE_API_SERVER_URL`.
