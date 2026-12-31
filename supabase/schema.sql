-- ============================================================================
-- Portal sebastiãohelbert.com.br — Schema Supabase (PostgreSQL + RLS)
-- Execute este script completo no SQL Editor do seu projeto Supabase.
-- ============================================================================

-- 1. Tabela de Perfis (vinculada ao Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  avatar_url text,
  email text,
  is_pro boolean NOT NULL DEFAULT false,
  pro_since timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Impede que o próprio usuário altere `is_pro` via cliente (apenas service_role/webhook)
CREATE OR REPLACE FUNCTION public.protect_pro_flag()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF current_setting('role', true) <> 'service_role' THEN
    NEW.is_pro := OLD.is_pro;
    NEW.pro_since := OLD.pro_since;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_pro_flag ON public.profiles;
CREATE TRIGGER trg_protect_pro_flag
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_pro_flag();

-- Criação automática de perfil quando um novo usuário entra via Google OAuth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', ''),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 2. Tabela de Tentativas de Quiz (com anti-farm por semana ISO)
CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  question_id text NOT NULL,
  category_id text NOT NULL,
  is_correct boolean NOT NULL DEFAULT false,
  points_awarded integer NOT NULL DEFAULT 0 CHECK (points_awarded >= 0),
  iso_week text NOT NULL DEFAULT to_char(now() AT TIME ZONE 'America/Sao_Paulo', 'IYYY-"W"IW'),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Índice único parcial anti-farm:
-- Só permite UMA tentativa pontuada (> 0) por usuário + questão + semana ISO.
CREATE UNIQUE INDEX IF NOT EXISTS idx_quiz_attempts_anti_farm
  ON public.quiz_attempts (user_id, question_id, iso_week)
  WHERE (is_correct = true AND points_awarded > 0);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_week_cat
  ON public.quiz_attempts (iso_week, category_id);

-- 3. Tabela de Pedidos / Pagamentos Mercado Pago
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id text NOT NULL,
  product_type text NOT NULL,
  amount numeric(10, 2) NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  mp_payment_id text UNIQUE,
  payment_method text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. View do Ranking Semanal (agregada por usuário, categoria e semana ISO)
CREATE OR REPLACE VIEW public.weekly_ranking AS
SELECT
  qa.user_id,
  p.full_name,
  p.avatar_url,
  p.is_pro,
  qa.category_id,
  qa.iso_week,
  SUM(qa.points_awarded)::integer AS total_points,
  COUNT(*) FILTER (WHERE qa.is_correct = true AND qa.points_awarded > 0)::integer AS correct_count
FROM public.quiz_attempts qa
JOIN public.profiles p ON p.id = qa.user_id
GROUP BY qa.user_id, p.full_name, p.avatar_url, p.is_pro, qa.category_id, qa.iso_week;

-- ============================================================================
-- Políticas RLS (Row Level Security)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

-- Profiles: usuário lê e edita apenas o próprio perfil
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Quiz Attempts: usuário insere e lê suas próprias tentativas
DROP POLICY IF EXISTS "Users can view own quiz attempts" ON public.quiz_attempts;
CREATE POLICY "Users can view own quiz attempts"
  ON public.quiz_attempts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own quiz attempts" ON public.quiz_attempts;
CREATE POLICY "Users can insert own quiz attempts"
  ON public.quiz_attempts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Orders: usuário lê apenas seus próprios pedidos (escrita via /server service_role)
DROP POLICY IF EXISTS "Users can view own orders" ON public.orders;
CREATE POLICY "Users can view own orders"
  ON public.orders FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Permissão de leitura na View weekly_ranking para usuários autenticados
GRANT SELECT ON public.weekly_ranking TO authenticated;
