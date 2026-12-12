-- =============================================================================
-- Откат миграции 20261212100000_web_auth_dual_login.sql
-- =============================================================================

-- 1. Возврат прежних политик public.users
DROP POLICY IF EXISTS users_read ON public.users;
CREATE POLICY users_read ON public.users
  FOR SELECT TO authenticated
  USING ((auth_id = (SELECT auth.uid() AS uid)) OR (SELECT app_is_support() AS app_is_support));

DROP POLICY IF EXISTS users_own_update ON public.users;
CREATE POLICY users_own_update ON public.users
  FOR UPDATE TO authenticated
  USING (auth_id = (SELECT auth.uid() AS uid))
  WITH CHECK (auth_id = (SELECT auth.uid() AS uid));

-- 2. Возврат прежних app_uid(), app_phone_ok(), users_guard(), handle_new_user()
CREATE OR REPLACE FUNCTION public.app_uid()
RETURNS bigint
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  select u.user_id from public.users u where u.auth_id = auth.uid() order by u.user_id limit 1
$function$;

CREATE OR REPLACE FUNCTION public.app_phone_ok()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.users u
    where u.auth_id = auth.uid()
      and (
        u.role in ('owner', 'admin', 'support')
        or regexp_replace(coalesce(u.phone, ''), '[\s()-]', '', 'g') ~ '^\+375[0-9]{9}$'
      )
  )
$function$;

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
                         'encrypted_card', 'last_spin', 'created_at'];
begin
  if tg_op = 'UPDATE' and new.role is distinct from old.role
     and current_user in ('authenticated', 'anon') and not public.app_is_owner() then
    raise exception 'Роли выдаёт только владелец' using errcode = '42501';
  end if;

  if current_user not in ('authenticated', 'anon') or public.app_is_owner() then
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
    return new;
  end if;

  o := to_jsonb(old);
  n := to_jsonb(new);
  foreach c in array locked loop
    if (o -> c) is distinct from (n -> c) then
      raise exception 'Поле % меняется только сервером', c using errcode = '42501';
    end if;
  end loop;

  if old.referral_code is not null and new.referral_code is distinct from old.referral_code then
    raise exception 'Реферальный код уже задан' using errcode = '42501';
  end if;
  if new.kyc_status is distinct from old.kyc_status and new.kyc_status is distinct from 'pending' then
    raise exception 'Статус проверки меняет оператор' using errcode = '42501';
  end if;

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
  final_user_id BIGINT;
BEGIN
  raw_tg_id := COALESCE(new.raw_app_meta_data->>'telegram_id', new.raw_user_meta_data->>'telegram_id');
  IF raw_tg_id IS NOT NULL
     AND raw_tg_id ~ '^[0-9]+$'
     AND new.email_confirmed_at IS NOT NULL
     AND lower(COALESCE(new.email, '')) = ('tg_' || raw_tg_id || '@icelogix.by') THEN
    extracted_tg_id := raw_tg_id::BIGINT;
  ELSE
    extracted_tg_id := NULL;
  END IF;

  IF extracted_tg_id IS NOT NULL THEN
    SELECT user_id INTO existing_user_id
    FROM public.users
    WHERE user_id = extracted_tg_id OR telegram_id = extracted_tg_id
    LIMIT 1;
    IF existing_user_id IS NOT NULL THEN
      UPDATE public.users
      SET auth_id = new.id, telegram_id = extracted_tg_id
      WHERE user_id = existing_user_id AND (auth_id IS NULL OR auth_id = new.id);
      RETURN new;
    END IF;
  END IF;

  IF extracted_tg_id IS NOT NULL THEN
    final_user_id := extracted_tg_id;
  ELSE
    final_user_id := floor(random() * 90000000000000 + 10000000000000)::bigint;
  END IF;

  INSERT INTO public.users (user_id, auth_id, telegram_id, role, ices_balance)
  VALUES (final_user_id, new.id, extracted_tg_id, 'user', 0)
  ON CONFLICT DO NOTHING;
  RETURN new;
END;
$function$;

-- 3. Удаление функций и таблиц
DROP FUNCTION IF EXISTS public.email_verification_take_attempt(uuid);
DROP FUNCTION IF EXISTS public.phone_sms_take_attempt(text);

DROP TABLE IF EXISTS public.account_link_tokens;
DROP TABLE IF EXISTS public.phone_link_tokens;
DROP TABLE IF EXISTS public.email_verifications;
DROP TABLE IF EXISTS public.user_auth_links;

-- 4. Удаление индекса и колонок
DROP INDEX IF EXISTS public.users_email_unique;

ALTER TABLE public.users
  DROP COLUMN IF EXISTS notify_channels,
  DROP COLUMN IF EXISTS phone_verified_at,
  DROP COLUMN IF EXISTS email_bounced_at,
  DROP COLUMN IF EXISTS email_verified_at,
  DROP COLUMN IF EXISTS email;
