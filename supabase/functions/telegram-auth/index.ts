import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { crypto } from "https://deno.land/std@0.168.0/crypto/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function constantTimeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const bufA = enc.encode(a);
  const bufB = enc.encode(b);
  const maxLen = Math.max(bufA.length, bufB.length);
  if (maxLen === 0) return true;
  let diff = bufA.length ^ bufB.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (bufA[i % (bufA.length || 1)] ?? 0) ^ (bufB[i % (bufB.length || 1)] ?? 0);
  }
  return diff === 0 && bufA.length === bufB.length;
}

function randomSixDigits(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < bytes.length && out.length < 6; i++) {
    if (bytes[i] < 250) out += String(bytes[i] % 10);
  }
  while (out.length < 6) {
    const b = new Uint8Array(1);
    crypto.getRandomValues(b);
    if (b[0] < 250) out += String(b[0] % 10);
  }
  return out;
}

async function verifyTelegramWebAppData(initData: string, botToken: string): Promise<any> {
  const urlParams = new URLSearchParams(initData);
  const hash = urlParams.get('hash');
  if (!hash) return null;
  const authDate = Number(urlParams.get('auth_date'));
  const nowSec = Math.floor(Date.now() / 1000);
  // Допускаем до 7 дней для долго открытых Mini App на iOS, но запрещаем бессрочный replay
  if (urlParams.has('auth_date') && (!Number.isFinite(authDate) || authDate < nowSec - 7 * 86400 || authDate > nowSec + 300)) {
    return null;
  }
  urlParams.delete('hash');
  
  const keys = Array.from(urlParams.keys()).sort();
  const dataCheckString = keys.map(key => `${key}=${urlParams.get(key)}`).join('\n');
  
  const secretKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode("WebAppData"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  
  const botTokenKey = await crypto.subtle.sign("HMAC", secretKey, new TextEncoder().encode(botToken));
  
  const finalKey = await crypto.subtle.importKey(
    "raw",
    botTokenKey,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  
  const signature = await crypto.subtle.sign("HMAC", finalKey, new TextEncoder().encode(dataCheckString));
  
  const hashHex = Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('');
  
  if (constantTimeEqual(hashHex, hash.toLowerCase())) {
    try {
      const parsed = JSON.parse(urlParams.get('user') || 'null');
      return parsed && Number.isSafeInteger(Number(parsed.id)) ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

async function verifyTelegramWidgetData(widgetData: any, botToken: string): Promise<any> {
  if (!widgetData || typeof widgetData !== 'object') return null;
  const { hash, ...data } = widgetData;
  if (typeof hash !== 'string' || !hash) return null;
  const authDate = Number(data.auth_date);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || authDate < nowSec - 86400 || authDate > nowSec + 300) {
    return null;
  }
  const keys = Object.keys(data).filter(k => data[k] !== undefined && data[k] !== null).sort();
  const dataCheckString = keys.map(k => `${k}=${data[k]}`).join('\n');
  
  const secretKeyHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(botToken));
  const secretKey = await crypto.subtle.importKey(
    "raw",
    secretKeyHash,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  
  const signature = await crypto.subtle.sign("HMAC", secretKey, new TextEncoder().encode(dataCheckString));
  const hashHex = Array.from(new Uint8Array(signature)).map(b => b.toString(16).padStart(2, '0')).join('');
  
  if (constantTimeEqual(hashHex, hash.toLowerCase())) {
    return data;
  }
  return null;
}

async function resolvePublicUser(admin: any, authId: string, selectCols = 'user_id, auth_id, telegram_id, email, settings') {
  const { data: link } = await admin.from('user_auth_links')
    .select('user_id')
    .eq('auth_id', authId)
    .maybeSingle();
  if (link?.user_id) {
    const { data: linkedProfile } = await admin.from('users')
      .select(selectCols)
      .eq('user_id', link.user_id)
      .maybeSingle();
    if (linkedProfile) return linkedProfile;
  }
  const { data: directProfile } = await admin.from('users')
    .select(selectCols)
    .eq('auth_id', authId)
    .maybeSingle();
  return directProfile || null;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = sbSecretKey()!;
    const botToken = Deno.env.get('BOT_TOKEN');
    if (!botToken) throw new Error("BOT_TOKEN is not configured on the server");
    
    const adminSupabase = createClient(supabaseUrl, supabaseServiceKey);

    const body = await req.json().catch(() => ({}));
    const { initData, widgetData, action, otpCode, password } = body;

    // --- Action: send-delete-otp ---
    if (action === 'send-delete-otp') {
      const authHeader = req.headers.get('Authorization') || '';
      if (!/^Bearer\s+/i.test(authHeader)) throw new Error("Missing Authorization header");
      const token = authHeader.replace(/^Bearer\s+/i, '').trim();
      const { data: { user }, error: userError } = await adminSupabase.auth.getUser(token);
      if (userError || !user) throw new Error("Invalid JWT token: " + (userError?.message || "User not found"));

      // Query public user profile via user_auth_links or direct auth_id
      const profile = await resolvePublicUser(adminSupabase, user.id, 'user_id, auth_id, telegram_id, settings');

      const telegramId = profile?.telegram_id;
      if (!telegramId) throw new Error("Telegram account is not linked to this user");

      const settings = { ...(profile?.settings || {}) };
      const prevOtp = settings.delete_otp;
      if (prevOtp?.sent_at && Date.now() - Number(prevOtp.sent_at) < 60_000) {
        throw new Error("Подождите минуту перед повторной отправкой кода");
      }

      const code = randomSixDigits();
      const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
      settings.delete_otp = { code, expires_at: expiresAt, sent_at: Date.now(), attempts: 0 };

      const { error: updateErr } = await adminSupabase.from('users')
        .update({ settings })
        .eq('user_id', profile.user_id);
      if (updateErr) throw new Error("Failed to save verification code: " + updateErr.message);

      const tgUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;
      const text = `⚠️ Код для подтверждения удаления вашего аккаунта ICE LOGIX: ${code}\n\nЕсли вы не запрашивали этот код, просто проигнорируйте это сообщение. Код действителен в течение 5 минут.`;
      const tgRes = await fetch(tgUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: Number(telegramId),
          text: text
        })
      });
      const tgData = await tgRes.json().catch(() => ({ ok: false, description: `HTTP ${tgRes.status}` }));
      if (!tgRes.ok || !tgData.ok) {
        throw new Error("Не удалось отправить сообщение в Telegram: " + (tgData.description || "ошибка бота"));
      }

      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // --- Action: delete-account ---
    if (action === 'delete-account') {
      const authHeader = req.headers.get('Authorization') || '';
      if (!/^Bearer\s+/i.test(authHeader)) throw new Error("Missing Authorization header");
      const token = authHeader.replace(/^Bearer\s+/i, '').trim();
      const { data: { user }, error: userError } = await adminSupabase.auth.getUser(token);
      if (userError || !user) throw new Error("Invalid JWT token: " + (userError?.message || "User not found"));

      // Query public user profile via user_auth_links or direct auth_id
      const profile = await resolvePublicUser(adminSupabase, user.id, 'user_id, auth_id, telegram_id, settings');

      const isTelegramUser = user.email?.startsWith('tg_') && user.email?.endsWith('@icelogix.by');
      const useOtp = Boolean(isTelegramUser || (otpCode && profile?.telegram_id));
      if (useOtp) {
        if (!otpCode) throw new Error("Требуется код подтверждения из Telegram");
        const deleteOtp = profile?.settings?.delete_otp;
        const attempts = Number(deleteOtp?.attempts || 0);
        if (!deleteOtp || Date.now() > Number(deleteOtp.expires_at) || attempts >= 5) {
          throw new Error("Код истёк или превышено число попыток");
        }
        if (!constantTimeEqual(String(deleteOtp.code), String(otpCode))) {
          const nextSettings = { ...(profile?.settings || {}) };
          if (attempts + 1 >= 5) {
            delete nextSettings.delete_otp;
          } else {
            nextSettings.delete_otp = { ...deleteOtp, attempts: attempts + 1 };
          }
          if (profile) {
            await adminSupabase.from('users').update({ settings: nextSettings }).eq('user_id', profile.user_id);
          }
          throw new Error("Неверный или истекший код подтверждения");
        }
      } else {
        if (!user.email) throw new Error("Для этого аккаунта требуется подтверждение через Telegram");
        if (!password) throw new Error("Требуется ввести пароль для подтверждения");
        const authClient = createClient(supabaseUrl, sbPublishableKey() || supabaseServiceKey);
        const signInRes = await authClient.auth.signInWithPassword({ email: user.email, password });
        if (signInRes.error) {
          throw new Error("Неверный пароль. Подтверждение отклонено.");
        }
      }

      // Собираем все связанные auth_id до удаления профиля
      const linkedAuthIds = new Set<string>([user.id]);
      if (profile?.auth_id) linkedAuthIds.add(profile.auth_id);
      if (profile?.user_id) {
        const { data: extraLinks } = await adminSupabase.from('user_auth_links')
          .select('auth_id')
          .eq('user_id', profile.user_id);
        for (const l of extraLinks || []) {
          if (l.auth_id) linkedAuthIds.add(l.auth_id);
        }
      }

      // Proceed with cascading deletion if profile exists
      if (profile) {
        const publicUserId = profile.user_id;
        const tables = [
          'wishlist',
          'cart',
          'user_views',
          'user_notifications',
          'recipients',
          'reviews',
          'orders',
          'user_auth_links',
          'email_verifications',
          'phone_link_tokens',
          'account_link_tokens'
        ];
        for (const table of tables) {
          const { error: tblErr } = await adminSupabase.from(table).delete().eq('user_id', publicUserId);
          if (tblErr) {
            console.error(`Error deleting from table ${table}:`, tblErr.message);
          }
        }
        // Delete user profile
        const { error: delProfileErr } = await adminSupabase.from('users').delete().eq('user_id', publicUserId);
        if (delProfileErr) throw new Error("Failed to delete user profile: " + delProfileErr.message);
      }

      // Delete all linked auth users
      for (const aid of linkedAuthIds) {
        const { error: deleteErr } = await adminSupabase.auth.admin.deleteUser(aid);
        if (deleteErr && !String(deleteErr.message || '').toLowerCase().includes('not found')) {
          throw deleteErr;
        }
      }

      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // --- Default Action: Auth ---
    if (!initData && !widgetData) throw new Error("Missing auth payload");
    
    let user;
    if (initData) {
      user = await verifyTelegramWebAppData(initData, botToken);
      // Пульт поддержки открывается и из бота поддержки — его подпись сделана другим токеном
      const supportToken = Deno.env.get('SUPPORT_BOT_TOKEN');
      if (!user && supportToken) user = await verifyTelegramWebAppData(initData, supportToken);
      // Модерация открывается из бота-модератора — подпись его токеном
      const moderatorToken = Deno.env.get('MODERATOR_BOT_TOKEN');
      if (!user && moderatorToken) user = await verifyTelegramWebAppData(initData, moderatorToken);
    } else {
      user = await verifyTelegramWidgetData(widgetData, botToken);
    }
    
    if (!user || !user.id) throw new Error("Invalid Telegram signature");
    
    // Технические учётные данные пользователя Telegram. Пароль — HMAC от отдельного секрета TG_AUTH_SECRET,
    // а не от токена бота: смена токена не ломает вход, и подобрать пароль нельзя.
    const email = `tg_${user.id}@icelogix.by`;
    const passwordRaw = await tgAuthPassword(user.id);

    const authClient = createClient(supabaseUrl, sbPublishableKey() || supabaseServiceKey);

    let sessionRes = await authClient.auth.signInWithPassword({ email, password: passwordRaw });

    if (sessionRes.error) {
      // Учётка в Auth уже есть, но с прежним паролем (старая схема от токена бота). Подпись Telegram
      // проверена выше, поэтому просто выставляем пароль по новой схеме и входим.
      const existingId = await findAuthUserId(adminSupabase, user.id, email);
      if (existingId) {
        const { error: updErr } = await adminSupabase.auth.admin.updateUserById(existingId, { password: passwordRaw });
        if (updErr) throw updErr;
        sessionRes = await authClient.auth.signInWithPassword({ email, password: passwordRaw });
        if (sessionRes.error) throw sessionRes.error;
      }
    }

    if (sessionRes.error) {
      // User doesn't exist in Auth, create via Admin API (with race-condition retry on duplicate email)
      const signUpRes = await adminSupabase.auth.admin.createUser({
        email,
        password: passwordRaw,
        email_confirm: true,
        user_metadata: { telegram_id: user.id, full_name: user.first_name }
      });
      if (signUpRes.error && !String(signUpRes.error.message || '').toLowerCase().includes('already')) {
        throw signUpRes.error;
      }
      
      // Retry sign in
      sessionRes = await authClient.auth.signInWithPassword({ email, password: passwordRaw });
      if (sessionRes.error) throw sessionRes.error;
      
      const newAuthId = sessionRes.data.user?.id;
      await syncTelegramProfileLink(adminSupabase, Number(user.id), newAuthId, user);
    } else {
      // They already existed in Auth. Ensure user_auth_links / users mapping is intact without overwriting email/google auth_id.
      const newAuthId = sessionRes.data.user?.id;
      await syncTelegramProfileLink(adminSupabase, Number(user.id), newAuthId, user);
    }
    
    return new Response(JSON.stringify({ ok: true, session: sessionRes.data.session }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
    
  } catch (err: any) {
    return new Response(JSON.stringify({ ok: false, error: err.message || String(err) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400
    });
  }
});

// Пароль технической учётки: hex(HMAC-SHA256(TG_AUTH_SECRET, "tg:<id>"))
async function tgAuthPassword(tgId: number): Promise<string> {
  const secret = Deno.env.get("TG_AUTH_SECRET");
  if (!secret) throw new Error("TG_AUTH_SECRET is not configured on the server");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`tg:${tgId}`));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
}

// Безопасная синхронизация Telegram-сессии с public.users и user_auth_links:
// если профиль уже привязан к Email/Google (oldUser.auth_id !== newAuthId), НЕ перезатираем auth_id,
// а добавляем вторую связь в user_auth_links, чтобы оба способа входа открывали один аккаунт.
async function syncTelegramProfileLink(admin: any, tgId: number, newAuthId: string | undefined, tgUser: any) {
  if (!newAuthId || !Number.isFinite(tgId)) return;

  // Ищем строго по telegram_id; legacy fallback по user_id только если telegram_id и auth_id ещё пусты (защита от IDOR-коллизии)
  let { data: oldUser } = await admin.from('users')
    .select('user_id, auth_id, telegram_id, telegram_linked, telegram_username, full_name')
    .eq('telegram_id', tgId)
    .limit(1)
    .maybeSingle();

  if (!oldUser) {
    const { data: legacy } = await admin.from('users')
      .select('user_id, auth_id, telegram_id, telegram_linked, telegram_username, full_name')
      .eq('user_id', tgId)
      .is('telegram_id', null)
      .is('auth_id', null)
      .limit(1)
      .maybeSingle();
    oldUser = legacy;
  }

  if (oldUser) {
    const patch: Record<string, unknown> = {
      telegram_id: tgId,
      telegram_linked: true,
    };
    if (tgUser?.username && !oldUser.telegram_username) {
      patch.telegram_username = tgUser.username;
    }

    if (!oldUser.auth_id || oldUser.auth_id === newAuthId) {
      patch.auth_id = newAuthId;
      const { error: uErr } = await admin.from('users').update(patch).eq('user_id', oldUser.user_id);
      if (uErr) throw new Error("Failed to sync user profile: " + uErr.message);
    } else {
      // Профиль привязан к Email/Google auth_id — сохраняем его, а Telegram кладём в user_auth_links
      const { error: lErr } = await admin.from('user_auth_links').upsert(
        { auth_id: newAuthId, user_id: oldUser.user_id, provider: 'telegram' },
        { onConflict: 'auth_id' }
      );
      if (lErr) throw new Error("Failed to link Telegram auth: " + lErr.message);
      const { error: uErr } = await admin.from('users').update(patch).eq('user_id', oldUser.user_id);
      if (uErr) throw new Error("Failed to update Telegram fields: " + uErr.message);
    }

    // Удаляем пустой профиль-дубликат, если триггер создал его для newAuthId (без заказов и баланса)
    const { data: dummy } = await admin.from('users')
      .select('user_id, orders_count, ices_balance')
      .eq('auth_id', newAuthId)
      .neq('user_id', oldUser.user_id)
      .maybeSingle();
    if (dummy && !dummy.orders_count && !dummy.ices_balance) {
      await admin.from('users').delete().eq('user_id', dummy.user_id);
    }
    return;
  }

  // Профиль создан впервые триггером handle_new_user — убеждаемся, что telegram_id заполнен
  const { data: own } = await admin.from('users')
    .select('user_id')
    .eq('auth_id', newAuthId)
    .maybeSingle();
  if (own) {
    const { error: uErr } = await admin.from('users')
      .update({ telegram_id: tgId, telegram_linked: true })
      .eq('user_id', own.user_id);
    if (uErr) throw new Error("Failed to initialize Telegram fields: " + uErr.message);
  }
}

// id учётки в Auth по Telegram id: сначала через user_auth_links и профиль, иначе перебором списка
async function findAuthUserId(admin: any, tgId: number, email: string): Promise<string | null> {
  const { data: profile } = await admin.from("users")
    .select("user_id, auth_id")
    .or(`user_id.eq.${tgId},telegram_id.eq.${tgId}`)
    .limit(1)
    .maybeSingle();
  if (profile?.user_id) {
    const { data: links } = await admin.from("user_auth_links")
      .select("auth_id")
      .eq("user_id", profile.user_id)
      .eq("provider", "telegram");
    for (const l of links || []) {
      const { data } = await admin.auth.admin.getUserById(l.auth_id);
      if (data?.user?.email === email) return data.user.id;
    }
    if (profile.auth_id) {
      const { data } = await admin.auth.admin.getUserById(profile.auth_id);
      if (data?.user?.email === email) return data.user.id;
    }
  }
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data?.users?.length) break;
    const hit = data.users.find((u: any) => u.email === email);
    if (hit) return hit.id;
    if (data.users.length < 200) break;
  }
  return null;
}

// Ключи Supabase: новый формат (sb_secret_ / sb_publishable_), а если его нет, прежний (service_role / anon)
function sbSecretKey(): string | undefined {
  try {
    const key = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}")["default"];
    if (key) return key;
  } catch { /* новой переменной нет, берём прежний ключ */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
}

function sbPublishableKey(): string | undefined {
  try {
    const key = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}")["default"];
    if (key) return key;
  } catch { /* новой переменной нет, берём прежний ключ */ }
  return Deno.env.get("SUPABASE_ANON_KEY");
}
