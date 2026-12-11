// supabase/functions/assistant-chat/index.ts
// ICE LOGIX — единый шлюз ИИ-помощника Mini App (встроенный чат + Spotlight).
//
// Проверяет JWT вошедшего пользователя, достаёт его Telegram user_id из таблицы users по auth_id
// и проксирует запросы на VPS (${DOC_AI_URL}/ai-assistant/*) с заголовком X-Ice-Ai-Key.
// Сохраняет полную обратную совместимость для spotlight-search.js (query -> answer/actions/sources, feedback).
//
// POST /functions/v1/assistant-chat
// Actions:
//   - default / "chat": { query|message, history?, channel?, order_id? }
//   - "history":        { action: "history", limit? }
//   - "escalate":       { action: "escalate", reason?, order_id? }
//   - "clear":          { action: "clear" }
//   - feedback:         { feedback: { question, answer, rating, mode, sources } }

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const DOC_AI_URL = (Deno.env.get("DOC_AI_URL") || "https://80.94.235.37").replace(/\/$/, "");
const DOC_AI_KEY = Deno.env.get("DOC_AI_KEY") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const admin = SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  : null;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

// Не чаще 15 сообщений в минуту с одного пользователя (history/clear/feedback не считаются)
const hits = new Map<string, number[]>();
function tooOften(uid: string): boolean {
  const now = Date.now();
  const list = (hits.get(uid) || []).filter((t) => now - t < 60_000);
  if (list.length >= 15) {
    hits.set(uid, list);
    return true;
  }
  list.push(now);
  hits.set(uid, list);
  return false;
}

async function resolveTelegramUserId(authUserId: string): Promise<number | null> {
  if (!admin || !authUserId) return null;
  try {
    const { data } = await admin
      .from("users")
      .select("user_id, telegram_id")
      .eq("auth_id", authUserId)
      .maybeSingle();
    if (!data) return null;
    const raw = data.telegram_id || data.user_id;
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  } catch (_e) {
    return null;
  }
}

async function proxyPost(path: string, payload: Record<string, unknown>, timeoutMs = 42000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${DOC_AI_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Ice-Ai-Key": DOC_AI_KEY,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, error: "Только POST" }, 405);

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: auth } = token ? await supabase.auth.getUser(token) : { data: { user: null } };
  const authUid = auth?.user?.id;
  if (!authUid) return json({ ok: false, error: "Войдите в приложение" }, 401);

  let body: {
    action?: unknown;
    query?: unknown;
    message?: unknown;
    history?: unknown;
    channel?: unknown;
    order_id?: unknown;
    reason?: unknown;
    limit?: unknown;
    feedback?: Record<string, unknown>;
  };
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, error: "Неверный запрос" }, 400);
  }

  // Оценка ответа 👍/👎 из Spotlight (совместимость)
  if (body.feedback && typeof body.feedback === "object") {
    const f = body.feedback;
    const payload = {
      question: String(f.question || "").slice(0, 300),
      answer: String(f.answer || "").slice(0, 600),
      rating: Number(f.rating) > 0 ? 1 : -1,
      mode: String(f.mode || "").slice(0, 12),
      sources: (Array.isArray(f.sources) ? f.sources : []).slice(0, 4).map((x: unknown) => String(x).slice(0, 80)),
    };
    if (!payload.question || !payload.answer) return json({ ok: false, error: "Пустая оценка" }, 400);
    try {
      const r = await proxyPost("/feedback", payload, 10000);
      return json({ ok: r.ok });
    } catch (_e) {
      return json({ ok: false }, 504);
    }
  }

  const action = typeof body.action === "string" ? body.action.trim().toLowerCase() : "chat";
  const tgUserId = await resolveTelegramUserId(authUid);

  if (action === "history") {
    if (!tgUserId) return json({ ok: true, messages: [], active_ticket: null });
    try {
      const r = await proxyPost("/ai-assistant/history", {
        user_id: tgUserId,
        limit: Math.min(50, Math.max(1, Number(body.limit) || 30)),
      }, 15000);
      if (!r.ok) return json({ ok: false, error: `История недоступна (${r.status})` }, 502);
      return json(await r.json());
    } catch (_e) {
      return json({ ok: false, error: "Не удалось загрузить историю" }, 504);
    }
  }

  if (action === "clear") {
    if (!tgUserId) return json({ ok: true });
    try {
      const r = await proxyPost("/ai-assistant/clear", { user_id: tgUserId }, 10000);
      return json({ ok: r.ok });
    } catch (_e) {
      return json({ ok: false, error: "Не удалось очистить историю" }, 504);
    }
  }

  if (action === "escalate") {
    if (!tgUserId) return json({ ok: false, error: "Не удалось определить аккаунт" }, 400);
    try {
      const r = await proxyPost("/ai-assistant/escalate", {
        user_id: tgUserId,
        reason: typeof body.reason === "string" ? body.reason.trim().slice(0, 400) : "",
        order_id: typeof body.order_id === "string" ? body.order_id.trim().slice(0, 64) : undefined,
      }, 20000);
      if (!r.ok) return json({ ok: false, error: `Не удалось позвать оператора (${r.status})` }, 502);
      return json(await r.json());
    } catch (_e) {
      return json({ ok: false, error: "Поддержка сейчас не отвечает" }, 504);
    }
  }

  // Основной чат (встроенный чат Mini App и Spotlight)
  if (tooOften(authUid)) return json({ ok: false, error: "Слишком часто. Подождите минуту" }, 429);

  const rawQuery = typeof body.query === "string" ? body.query : (typeof body.message === "string" ? body.message : "");
  const query = rawQuery.trim().slice(0, 1000);
  if (!query) return json({ ok: false, error: "Пустой вопрос" }, 400);

  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((m: Record<string, unknown>) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-10)
    .map((m: Record<string, unknown>) => ({ role: m.role, content: String(m.content).slice(0, 600) }));

  const channel = typeof body.channel === "string" && body.channel.trim()
    ? body.channel.trim().slice(0, 20)
    : "spotlight";
  const orderId = typeof body.order_id === "string" ? body.order_id.trim().slice(0, 64) : undefined;

  try {
    const res = await proxyPost("/ai-assistant/chat", {
      user_id: tgUserId,
      query,
      history,
      channel,
      order_id: orderId,
    }, 45000);

    if (res.ok) {
      return json(await res.json());
    }

    // Мягкий запасной путь для Spotlight на старый doc-ai /chat, если новый сервис временно недоступен
    if (channel === "spotlight") {
      try {
        const fb = await proxyPost("/chat", { query: query.slice(0, 300), history: history.slice(-6) }, 25000);
        if (fb.ok) return json(await fb.json());
      } catch (_ignored) {
        // pass
      }
    }

    return json({ ok: false, error: `Помощник недоступен (${res.status})` }, 502);
  } catch (_e) {
    return json({ ok: false, error: "Помощник сейчас не отвечает" }, 504);
  }
});
