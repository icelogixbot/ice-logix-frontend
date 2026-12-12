-- =============================================================================
-- Миграция: Двойной вход (Telegram + Email/Google), тройная проверка почты,
-- подтверждение номера +375 через бот/SMS, привязка аккаунтов и каналы уведомлений.
-- Откат: ice-logix-frontend/supabase/rollback/20261212100000_web_auth_dual_login_rollback.sql
-- =============================================================================

-- 1. Колонки в public.users
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS email_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS email_bounced_at timestamptz,
  ADD COLUMN IF NOT EXISTS phone_verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS notify_channels jsonb NOT NULL DEFAULT '{"telegram": true, "email": false}'::jsonb;

-- Проставляем phone_verified_at существующим пользователям с уже подтверждённым +375
UPDATE public.users
SET phone_verified_at = COALESCE(phone_verified_at, updated_at, now())
WHERE phone IS NOT NULL
  AND phone_verified_at IS NULL
  AND regexp_replace(phone, '[\s()-]', '', 'g') ~ '^\+375[0-9]{9}$';

-- Уникальная подтверждённая почта (регистронезависимо, только подтверждённые)
CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique
  ON public.users (lower(email))
  WHERE email IS NOT NULL AND email_verified_at IS NOT NULL;

-- 2. Таблица дополнительных связей auth.users -> public.users
-- Позволяет одному пользователю входить и через Telegram, и через Email/Google в один профиль
CREATE TABLE IF NOT EXISTS public.user_auth_links (
  auth_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id bigint NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('telegram', 'email', 'google')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_auth_links_user_id ON public.user_auth_links (user_id);

ALTER TABLE public.user_auth_links ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_auth_links FROM anon, authenticated;

-- 3. Коды подтверждения почты (6-значный код, хеш, макс 5 попыток, ttl 15 мин)
CREATE TABLE IF NOT EXISTS public.email_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id bigint NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  auth_id uuid NOT NULL,
  email text NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('verify_email', 'link_email')),
  code_hash text NOT NULL,
  attempts int NOT NULL DEFAULT 0,
  max_attempts int NOT NULL DEFAULT 5,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  resend_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_verifications_user ON public.email_verifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_verifications_email ON public.email_verifications (lower(email), created_at DESC);

ALTER TABLE public.email_verifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.email_verifications FROM anon, authenticated;

-- 4. Токены подтверждения номера +375 (через Telegram-бота или SMS-код)
CREATE TABLE IF NOT EXISTS public.phone_link_tokens (
  token text PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  auth_id uuid NOT NULL,
  channel text NOT NULL CHECK (channel IN ('telegram_bot', 'sms')),
  phone text,
  code_hash text,
  attempts int NOT NULL DEFAULT 0,
  max_attempts int NOT NULL DEFAULT 5,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_phone_link_tokens_user ON public.phone_link_tokens (user_id, created_at DESC);

ALTER TABLE public.phone_link_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.phone_link_tokens FROM anon, authenticated;

-- 5. Токены привязки аккаунтов (Telegram <-> Email)
CREATE TABLE IF NOT EXISTS public.account_link_tokens (
  token text PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES public.users(user_id) ON DELETE CASCADE,
  auth_id uuid NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('link_telegram', 'link_email')),
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_account_link_tokens_user ON public.account_link_tokens (user_id, created_at DESC);

ALTER TABLE public.account_link_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.account_link_tokens FROM anon, authenticated;

-- 6. Атомарный учёт попыток ввода 6-значного кода (защита от параллельного брутфорса)
CREATE OR REPLACE FUNCTION public.email_verification_take_attempt(p_id uuid)
RETURNS TABLE (
  id uuid,
  user_id bigint,
  auth_id uuid,
  email text,
  purpose text,
  code_hash text,
  attempts int,
  max_attempts int,
  expires_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  UPDATE public.email_verifications ev
  SET attempts = ev.attempts + 1
  WHERE ev.id = p_id
    AND ev.used_at IS NULL
    AND ev.expires_at > now()
    AND ev.attempts < ev.max_attempts
  RETURNING ev.id, ev.user_id, ev.auth_id, ev.email, ev.purpose, ev.code_hash, ev.attempts, ev.max_attempts, ev.expires_at;
$$;

REVOKE ALL ON FUNCTION public.email_verification_take_attempt(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.email_verification_take_attempt(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.phone_sms_take_attempt(p_token text)
RETURNS TABLE (
  token text,
  user_id bigint,
  auth_id uuid,
  phone text,
  code_hash text,
  attempts int,
  max_attempts int,
  expires_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  UPDATE public.phone_link_tokens plt
  SET attempts = plt.attempts + 1
  WHERE plt.token = p_token
    AND plt.channel = 'sms'
    AND plt.used_at IS NULL
    AND plt.expires_at > now()
    AND plt.attempts < plt.max_attempts
  RETURNING plt.token, plt.user_id, plt.auth_id, plt.phone, plt.code_hash, plt.attempts, plt.max_attempts, plt.expires_at;
$$;

REVOKE ALL ON FUNCTION public.phone_sms_take_attempt(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.phone_sms_take_attempt(text) TO service_role;

-- 7. Обновление app_uid() и app_phone_ok() с поддержкой user_auth_links
-- user_auth_links проверяется первым (пишет только service_role при привязке аккаунтов)
CREATE OR REPLACE FUNCTION public.app_uid()
RETURNS bigint
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    (SELECT l.user_id FROM public.user_auth_links l WHERE l.auth_id = auth.uid() LIMIT 1),
    (SELECT u.user_id FROM public.users u WHERE u.auth_id = auth.uid() ORDER BY u.user_id LIMIT 1)
  )
$function$;

CREATE OR REPLACE FUNCTION public.app_phone_ok()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.user_id = public.app_uid()
      AND (
        u.role IN ('owner', 'admin', 'support')
        OR (
          u.phone_verified_at IS NOT NULL
          AND regexp_replace(coalesce(u.phone, ''), '[\s()-]', '', 'g') ~ '^\+375[0-9]{9}$'
        )
      )
  )
$function$;

-- 8. Обновление RLS-политик public.users для связанных auth_id
DROP POLICY IF EXISTS users_read ON public.users;
CREATE POLICY users_read ON public.users
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT public.app_uid())
    OR (SELECT public.app_is_support())
  );

DROP POLICY IF EXISTS users_own_update ON public.users;
CREATE POLICY users_own_update ON public.users
  FOR UPDATE TO authenticated
  USING (user_id = (SELECT public.app_uid()))
  WITH CHECK (user_id = (SELECT public.app_uid()));

-- 9. Защита колонок в users_guard() (email, email_verified_at, email_bounced_at, phone, phone_verified_at, notify_channels — только сервер)
CREATE OR REPLACE FUNCTION public.users_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
declare
  o jsonb;
  n jsonb;
  c text;
  new_fdt_text text;
  old_fdt_text text;
  locked text[] := array['user_id', 'auth_id', 'telegram_id', 'ices_balance', 'role', 'referral_count', 'referral_bonus',
                         'referrer_id', 'is_trusted', 'is_banned', 'ban_reason', 'ban_expires_at', 'warnings_count', 'is_toxic',
                         'kyc_verified_at', 'total_spent', 'orders_count', 'client_level', 'vault_passport', 'encrypted_passport',
                         'encrypted_card', 'last_spin', 'created_at',
                         'email', 'email_verified_at', 'email_bounced_at', 'phone', 'phone_verified_at', 'notify_channels'];
begin
  -- роль меняет только владелец (через admin_set_role) или сервер; админ из браузера — нет
  if tg_op = 'UPDATE' and new.role is distinct from old.role
     and current_user in ('authenticated', 'anon') and not public.app_is_owner() then
    raise exception 'Роли выдаёт только владелец' using errcode = '42501';
  end if;

  -- сервер (бот, серверные функции) и владелец — без ограничений;
  -- если сервер записывает валидный +375 без явного phone_verified_at, проставляем метку автоматически (обратная совместимость с текущим ботом)
  if current_user not in ('authenticated', 'anon') or public.app_is_owner() then
    if new.phone is not null
       and regexp_replace(new.phone, '[\s()-]', '', 'g') ~ '^\+375[0-9]{9}$'
       and (tg_op = 'INSERT' or new.phone is distinct from old.phone)
       and new.phone_verified_at is null then
      new.phone_verified_at := now();
    end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.role := 'user';
    new.ices_balance := 0;
    new.referral_count := 0;
    new.referral_bonus := 0;
    new.is_trusted := false;
    new.is_banned := false;
    new.kyc_verified_at := null;
    new.total_spent := 0;
    new.orders_count := 0;
    new.client_level := 'newbie';
    new.vault_passport := null;
    new.encrypted_passport := null;
    new.encrypted_card := null;
    new.last_spin := null;
    new.email := null;
    new.email_verified_at := null;
    new.email_bounced_at := null;
    new.phone := null;
    new.phone_verified_at := null;
    new.notify_channels := '{"telegram": true, "email": false}'::jsonb;
    return new;
  end if;

  o := to_jsonb(old);
  n := to_jsonb(new);
  foreach c in array locked loop
    if (o -> c) is distinct from (n -> c) then
      raise exception 'Поле % меняется только сервером', c using errcode = '42501';
    end if;
  end loop;

  -- реферальный код можно задать один раз
  if old.referral_code is not null and new.referral_code is distinct from old.referral_code then
    raise exception 'Реферальный код уже задан' using errcode = '42501';
  end if;
  -- проверку паспорта клиент может только отправить «на проверку» (is distinct from защищает от сброса в NULL)
  if new.kyc_status is distinct from old.kyc_status and new.kyc_status is distinct from 'pending' then
    raise exception 'Статус проверки меняет оператор' using errcode = '42501';
  end if;

  -- служебные ключи настроек: колесо удачи, семья — только сервер; бесплатные доставки можно только тратить
  if new.settings is distinct from old.settings then
    new.settings := coalesce(new.settings, '{}'::jsonb);
    new.settings := new.settings - 'last_fortune_spin' - 'family';
    if old.settings ? 'last_fortune_spin' then
      new.settings := jsonb_set(new.settings, '{last_fortune_spin}', old.settings -> 'last_fortune_spin');
    end if;
    if old.settings ? 'family' then
      new.settings := jsonb_set(new.settings, '{family}', old.settings -> 'family');
    end if;
    if new.settings ? 'free_delivery_tokens' then
      new_fdt_text := new.settings ->> 'free_delivery_tokens';
      old_fdt_text := old.settings ->> 'free_delivery_tokens';
      if new_fdt_text is null or new_fdt_text !~ '^[0-9]+(\.[0-9]+)?$' then
        new.settings := jsonb_set(new.settings, '{free_delivery_tokens}', coalesce(old.settings -> 'free_delivery_tokens', '0'::jsonb));
      elsif new_fdt_text::numeric > (CASE WHEN old_fdt_text ~ '^[0-9]+(\.[0-9]+)?$' THEN old_fdt_text::numeric ELSE 0 END) then
        new.settings := jsonb_set(new.settings, '{free_delivery_tokens}', coalesce(old.settings -> 'free_delivery_tokens', '0'::jsonb));
      end if;
    end if;
  end if;
  return new;
end $function$;

-- 10. Безопасный handle_new_user() — защита от подделки telegram_id в signUp
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  raw_tg_id TEXT;
  extracted_tg_id BIGINT;
  existing_user_id BIGINT;
  existing_auth_id UUID;
  final_user_id BIGINT;
  candidate_email TEXT;
  candidate_name TEXT;
  candidate_avatar TEXT;
  tries INT := 0;
BEGIN
  -- Доверяем telegram_id ТОЛЬКО для технической учётки tg_<id>@icelogix.by,
  -- созданной сервером (telegram-auth) с email_confirmed_at IS NOT NULL.
  -- Обычный signUp из браузера не может подделать подтверждённый tg_<id>@icelogix.by.
  raw_tg_id := COALESCE(new.raw_app_meta_data->>'telegram_id', new.raw_user_meta_data->>'telegram_id');
  IF raw_tg_id IS NOT NULL
     AND raw_tg_id ~ '^[0-9]+$'
     AND new.email_confirmed_at IS NOT NULL
     AND lower(COALESCE(new.email, '')) = ('tg_' || raw_tg_id || '@icelogix.by') THEN
    extracted_tg_id := raw_tg_id::BIGINT;
  ELSE
    extracted_tg_id := NULL;
  END IF;

  -- Вход через Telegram (серверная Edge Function telegram-auth)
  IF extracted_tg_id IS NOT NULL THEN
    SELECT user_id, auth_id INTO existing_user_id, existing_auth_id
    FROM public.users
    WHERE user_id = extracted_tg_id OR telegram_id = extracted_tg_id
    LIMIT 1;

    IF existing_user_id IS NOT NULL THEN
      IF existing_auth_id IS NULL OR existing_auth_id = new.id THEN
        UPDATE public.users
        SET auth_id = new.id, telegram_id = extracted_tg_id, telegram_linked = true
        WHERE user_id = existing_user_id;
      ELSE
        -- Профиль уже привязан к Email/Google auth_id — добавляем вторую связь без перезаписи
        INSERT INTO public.user_auth_links (auth_id, user_id, provider)
        VALUES (new.id, existing_user_id, 'telegram')
        ON CONFLICT (auth_id) DO NOTHING;
      END IF;
      RETURN new;
    END IF;

    INSERT INTO public.users (user_id, auth_id, telegram_id, telegram_linked, notify_channels, role, ices_balance)
    VALUES (extracted_tg_id, new.id, extracted_tg_id, true, '{"telegram": true, "email": false}'::jsonb, 'user', 0)
    ON CONFLICT DO NOTHING;
    RETURN new;
  END IF;

  -- Вход/регистрация по Email или Google OAuth
  candidate_email := NULL;
  IF new.email IS NOT NULL AND lower(new.email) NOT LIKE 'tg_%@icelogix.by' THEN
    candidate_email := lower(trim(new.email));
  END IF;

  -- Если уже есть пользователь с такой подтверждённой почтой (например, привязал её к Telegram)
  -- и провайдер подтвердил владение почтой (Google OAuth / подтверждённый Email) — связываем в один профиль!
  IF candidate_email IS NOT NULL AND new.email_confirmed_at IS NOT NULL THEN
    SELECT user_id, auth_id INTO existing_user_id, existing_auth_id
    FROM public.users
    WHERE lower(email) = candidate_email AND email_verified_at IS NOT NULL
    LIMIT 1;

    IF existing_user_id IS NOT NULL THEN
      INSERT INTO public.user_auth_links (auth_id, user_id, provider)
      VALUES (
        new.id,
        existing_user_id,
        CASE WHEN (new.raw_app_meta_data->>'provider') = 'google' THEN 'google' ELSE 'email' END
      )
      ON CONFLICT (auth_id) DO NOTHING;
      RETURN new;
    END IF;
  END IF;

  candidate_name := NULLIF(trim(COALESCE(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '')), '');
  candidate_avatar := NULLIF(trim(COALESCE(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', '')), '');

  LOOP
    tries := tries + 1;
    final_user_id := floor(random() * 90000000000000 + 10000000000000)::bigint;
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.users WHERE user_id = final_user_id) OR tries >= 10;
  END LOOP;

  -- Важно: email_verified_at остаётся NULL до подтверждения 6-значным кодом из письма (проверка доставки во Входящие)
  INSERT INTO public.users (
    user_id, auth_id, telegram_id, telegram_linked,
    email, email_verified_at, notify_channels,
    full_name, avatar_url, role, ices_balance
  )
  VALUES (
    final_user_id, new.id, NULL, false,
    candidate_email, NULL, '{"telegram": false, "email": false}'::jsonb,
    candidate_name, candidate_avatar, 'user', 0
  )
  ON CONFLICT DO NOTHING;

  RETURN new;
END;
$function$;
