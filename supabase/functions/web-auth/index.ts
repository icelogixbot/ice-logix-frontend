import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { crypto } from "https://deno.land/std@0.168.0/crypto/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, svix-id, svix-timestamp, svix-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const BOT_USERNAME = "icelogix_bot";
const DEFAULT_FROM_EMAIL = "ICE LOGIX <no-reply@icelogix.by>";

// Встроенный список одноразовых / временных почтовых доменов (180+ популярных сервисов)
const DISPOSABLE_DOMAINS = new Set<string>([
  "10minutemail.com", "10minutemail.net", "10minutemail.org", "10minutemail.co.uk", "10minutemail.de",
  "10minemail.com", "10mail.org", "10mail.tk", "1secmail.com", "1secmail.net", "1secmail.org",
  "20minutemail.com", "20minutemail.it", "2prong.com", "30minutemail.com", "33mail.com",
  "anonbox.net", "anonymbox.com", "antichef.com", "antichef.net", "armyspy.com",
  "binkmail.com", "bio-muesli.net", "bobmail.info", "brefmail.com", "bsnow.net", "burnermail.io", "byom.de",
  "chacuo.net", "crazymailing.com", "cuvox.de",
  "dayrep.com", "dcemail.com", "deadaddress.com", "despam.it", "discard.email", "discardmail.com",
  "discardmail.de", "disposable.com", "disposableaddress.com", "disposableemailaddresses.com",
  "disposableinbox.com", "disposeamail.com", "dispostable.com", "dodgit.com", "drdrb.net", "dropmail.me",
  "e4ward.com", "einrot.com", "email60.com", "emailfake.com", "emailigo.de", "emailinfive.com",
  "emailmiser.com", "emailondeck.com", "emailproxsy.com", "emailsensei.com", "emailtemp.org",
  "emailtemporario.com.br", "emailwarden.com", "emailx.at.hm", "emz.net", "ephemail.net",
  "fakeinbox.com", "fakeinformation.com", "fakemail.fr", "fakemail.net", "fakemailgenerator.com",
  "fastacura.com", "fexbox.org", "fexpost.com", "filzmail.com", "fleckens.hu", "frapmail.com",
  "garliclife.com", "generator.email", "get1mail.com", "get2mail.fr", "getairmail.com", "getnada.com",
  "getonemail.com", "gishpuppy.com", "grr.la", "guerrillamail.biz", "guerrillamail.com",
  "guerrillamail.de", "guerrillamail.info", "guerrillamail.net", "guerrillamail.org", "guerrillamailblock.com",
  "gustr.com", "harakirimail.com", "hatespam.org", "hidemail.de", "hmamail.com", "hopemail.biz",
  "ieatspam.eu", "ieatspam.info", "ihateyoualot.info", "imails.info", "inboxes.com", "inboxkitten.com",
  "incognitomail.com", "incognitomail.net", "incognitomail.org", "insorg-mail.info", "instant-mail.de",
  "ipoo.org", "irish2me.com",
  "jetable.com", "jetable.fr.nf", "jetable.net", "jetable.org", "jourrapide.com", "junk1e.com",
  "kasmail.com", "kaspop.com", "keepmymail.com", "killmail.com", "killmail.net", "klzlk.com",
  "koszmail.pl", "kurzepost.de",
  "letthemeatspam.com", "lhsdv.com", "lifebyfood.com", "link2mail.net", "linshiyouxiang.net",
  "litedrop.com", "lol.ovpn.to", "lookugly.com", "lopl.co.cc", "lortemail.dk", "lr78.com", "luxusmail.org",
  "m4ilweb.info", "mail-temporaire.fr", "mail.by", "mail.mezimages.net", "mail2rss.org", "mail333.com",
  "mail4trash.com", "mail7.io", "mailbidon.com", "mailblocks.com", "mailbucket.org", "mailcatch.com",
  "maildim.com", "maildrop.cc", "maileater.com", "mailexpire.com", "mailfa.tk", "mailforspam.com",
  "mailfreeonline.com", "mailguard.me", "mailin8r.com", "mailinater.com", "mailinator.com",
  "mailinator.net", "mailinator.org", "mailinator2.com", "mailincubator.com", "mailismagic.com",
  "mailme.ir", "mailme.lv", "mailmetrash.com", "mailmoat.com", "mailnator.com", "mailnesia.com",
  "mailnull.com", "mailorg.org", "mailpoof.com", "mailquack.com", "mailrock.biz", "mailsac.com",
  "mailscrap.com", "mailshell.com", "mailsiphon.com", "mailslite.com", "mailtemp.info", "mailto.plus",
  "mailtothis.com", "mailtrash.net", "mailzilla.com", "makemetheking.com", "mbx.cc", "mega.zik.dj",
  "meinspamschutz.de", "meltmail.com", "messagebeamer.de", "mezimages.net", "mintemail.com",
  "moakt.com", "moakt.ws", "moburl.com", "mohmal.com", "moncourrier.fr.nf", "monemail.fr.nf",
  "monmail.fr.nf", "mt2014.com", "mt2015.com", "mx0.wwwnew.eu", "mycleaninbox.net", "mypartyclip.de",
  "myphantomemail.com", "myspaceinc.com", "mytemp.email", "mytempemail.com", "mytrashmail.com",
  "nada.email", "nada.ltd", "neomailbox.com", "nepwk.com", "nervmich.net", "nervtmich.net",
  "netmails.com", "netmails.net", "netzidiot.de", "neverbox.com", "no-spam.ws", "nobulk.com",
  "noclickemail.com", "nogmailspam.info", "nomail.xl.cx", "nomail2me.com", "nomorespamemails.com",
  "nospam.ze.tc", "nospam4.us", "nospamfor.us", "nospamthanks.info", "notmailinator.com", "nowmymail.com",
  "objectmail.com", "obobbo.com", "oneoffemail.com", "onewaymail.com", "online.ms", "oopi.org",
  "ordinaryamerican.net", "otherinbox.com", "ourklips.com", "outlawspam.com", "ovpn.to", "owlpic.com",
  "pancakemail.com", "pimpedupmyspace.com", "pjjkp.com", "plexolan.de", "pokemail.net", "politikerclub.de",
  "poofy.org", "pookmail.com", "privacy.net", "proxymail.eu", "prtnx.com", "putthisinyourspamdatabase.com",
  "quickinbox.com", "rcpt.at", "reallymymail.com", "recode.me", "recursor.net", "regbypass.com",
  "rejectmail.com", "rhyta.com", "rklips.com", "rmqkr.net", "rppkn.com", "rtrtr.com", "s0ny.net",
  "safe-mail.net", "safersignup.de", "safetymail.info", "safetypost.de", "sandelf.de", "saynotospams.com",
  "selfdestructingmail.com", "sendspamhere.com", "sharklasers.com", "shieldemail.com", "shiftmail.com",
  "shitmail.me", "shortmail.net", "sibmail.com", "skeefmail.com", "slaskpost.se", "slopsbox.com",
  "smailpro.com", "smellfear.com", "snakemail.com", "sneakemail.com", "snkmail.com", "sofimail.com",
  "sofort-mail.de", "sogetthis.com", "soodonims.com", "spam.la", "spam.su", "spam4.me", "spamavert.com",
  "spambob.com", "spambob.net", "spambob.org", "spambog.com", "spambog.de", "spambog.ru", "spambox.info",
  "spambox.irishspringrealty.com", "spambox.us", "spamcannon.com", "spamcannon.net", "spamcero.com",
  "spamcon.org", "spamcorptastic.com", "spamcowboy.com", "spamcowboy.net", "spamcowboy.org",
  "spamday.com", "spamex.com", "spamfree24.com", "spamfree24.de", "spamfree24.eu", "spamfree24.info",
  "spamfree24.net", "spamfree24.org", "spamgourmet.com", "spamgourmet.net", "spamgourmet.org",
  "spamherelots.com", "spamhereplease.com", "spamhole.com", "spamify.com", "spaminator.de",
  "spamkill.info", "spaml.com", "spaml.de", "spammotel.com", "spamobox.com", "spamoff.de",
  "spamslicer.com", "spamspot.com", "spamthis.co.uk", "spamthisplease.com", "spamtroll.net",
  "speed.1s.fr", "spikio.com", "supergreatmail.com", "supermailer.jp", "superrito.com", "suremail.info",
  "tafmail.com", "teewars.org", "teleworm.com", "teleworm.us", "temp-mail.io", "temp-mail.org",
  "temp-mail.ru", "tempail.com", "tempalias.com", "tempe-mail.com", "tempemail.biz", "tempemail.co.za",
  "tempemail.com", "tempemail.net", "tempinbox.co.uk", "tempinbox.com", "tempmail.co", "tempmail.de",
  "tempmail.dev", "tempmail.eu", "tempmail.it", "tempmail.net", "tempmail.org", "tempmail.plus",
  "tempmail.us", "tempmail2.com", "tempmaildemo.com", "tempmailer.com", "tempmailer.de", "tempmailo.com",
  "tempomail.fr", "temporaryemail.net", "temporaryemail.us", "temporaryforwarding.com",
  "temporaryinbox.com", "tempr.email", "thanksnospam.info", "thankyou2010.com", "thisisnotmyrealemail.com",
  "throwawayemailaddress.com", "throwawaymail.com", "tilien.com", "tmailinator.com", "tmailor.com",
  "tmpmail.net", "tmpmail.org", "tradermail.info", "trash-amil.com", "trash-mail.at", "trash-mail.com",
  "trash-mail.de", "trash2009.com", "trashdevil.com", "trashemail.de", "trashmail.at", "trashmail.com",
  "trashmail.de", "trashmail.me", "trashmail.net", "trashmail.org", "trashmail.ws", "trashmailer.com",
  "trashymail.com", "trashymail.net", "turual.com", "twinmail.de", "tyldd.com",
  "uggsrock.com", "upliftnow.com", "uplipht.com", "venompen.com", "veryrealemail.com", "viditag.com",
  "viewcastmedia.com", "viewcastmedia.net", "viewcastmedia.org", "webm4il.info", "wegwerfadresse.de",
  "wegwerfemail.de", "wegwerfmail.de", "wegwerfmail.net", "wegwerfmail.org", "wetrainbayarea.com",
  "wh4f.org", "whyspam.me", "willselfdestruct.com", "winemaven.info", "wronghead.com", "wuzup.net",
  "wuzupmail.net", "www.e4ward.com", "www.gishpuppy.com", "www.mailinator.com", "wwwnew.eu",
  "xagloo.com", "xemaps.com", "xents.com", "xmaily.com", "xoxy.net", "yep.it", "yogamaven.com",
  "yopmail.com", "yopmail.fr", "yopmail.net", "yuurok.com", "zehnminutenmail.de", "zippymail.info",
  "zoaxe.com", "zoemail.org"
]);

function jsonRes(data: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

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

function sbSecretKey(): string | undefined {
  try {
    const key = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}")["default"];
    if (key) return key;
  } catch { /* fallback */ }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
}

function getPepper(): string {
  const p = Deno.env.get("EMAIL_CODE_PEPPER") || Deno.env.get("TG_AUTH_SECRET") || sbSecretKey();
  if (!p) throw new Error("Server secret pepper is not configured");
  return p;
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function randomDigits(len = 6): string {
  const bytes = new Uint8Array(len * 2);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < bytes.length && out.length < len; i++) {
    if (bytes[i] < 250) out += String(bytes[i] % 10);
  }
  while (out.length < len) {
    const b = new Uint8Array(1);
    crypto.getRandomValues(b);
    if (b[0] < 250) out += String(b[0] % 10);
  }
  return out;
}

function randomTokenHex(byteLen = 16): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}

function normalizeEmail(raw: unknown): string {
  return String(raw ?? "").trim().toLowerCase();
}

function normalizePhoneBY(raw: unknown): string | null {
  const clean = String(raw ?? "").replace(/[\s()-]/g, "");
  if (/^\+375\d{9}$/.test(clean)) return clean;
  if (/^375\d{9}$/.test(clean)) return "+" + clean;
  if (/^80\d{9}$/.test(clean)) return "+375" + clean.slice(2);
  return null;
}

function escapeLike(val: string): string {
  return val.replace(/[\\%_]/g, (ch) => "\\" + ch);
}

// Кэш MX-проверок доменов (10 минут, макс. 500 записей) для защиты от DNS-флуда
const mxCache = new Map<string, { ok: boolean; ts: number }>();
const MX_CACHE_TTL = 10 * 60_000;

function getMxCached(domain: string): boolean | null {
  const hit = mxCache.get(domain);
  if (!hit) return null;
  if (Date.now() - hit.ts > MX_CACHE_TTL) {
    mxCache.delete(domain);
    return null;
  }
  return hit.ok;
}

function setMxCached(domain: string, ok: boolean) {
  if (mxCache.size > 500) {
    const firstKey = mxCache.keys().next().value;
    if (firstKey) mxCache.delete(firstKey);
  }
  mxCache.set(domain, { ok, ts: Date.now() });
}

function isDisposableDomain(domain: string): boolean {
  const d = domain.toLowerCase();
  if (DISPOSABLE_DOMAINS.has(d)) return true;
  const parts = d.split(".");
  for (let i = 1; i < parts.length - 1; i++) {
    const parent = parts.slice(i).join(".");
    if (DISPOSABLE_DOMAINS.has(parent)) return true;
  }
  return false;
}

async function validatePrimaryEmail(rawEmail: unknown): Promise<{ ok: true; email: string; domain: string } | { ok: false; code: string; error: string }> {
  const email = normalizeEmail(rawEmail);
  if (!email || email.length > 254) {
    return { ok: false, code: "invalid_format", error: "Укажите корректный адрес электронной почты." };
  }
  if (email.endsWith("@icelogix.by")) {
    return { ok: false, code: "reserved_email", error: "Этот служебный домен нельзя использовать для личной почты." };
  }
  // Строгий ASCII email (без пробелов, двойных точек и кириллицы)
  const emailRe = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
  if (!emailRe.test(email) || email.includes("..")) {
    return { ok: false, code: "invalid_format", error: "Проверьте написание почты — в адресе ошибка." };
  }
  const [local, domain] = email.split("@");
  if (!local || local.length > 64 || local.startsWith(".") || local.endsWith(".")) {
    return { ok: false, code: "invalid_format", error: "Проверьте написание почты — в адресе ошибка." };
  }
  if (isDisposableDomain(domain)) {
    return {
      ok: false,
      code: "disposable_email",
      error: "Временные и одноразовые почты не подходят. Укажите вашу основную почту — на неё будут приходить статусы заказов и чеки.",
    };
  }

  // Проверка DNS MX (реальный почтовый сервер у домена) с TTL-кэшем
  const cachedMx = getMxCached(domain);
  if (cachedMx === false) {
    return {
      ok: false,
      code: "no_mx",
      error: "Домен этой почты не принимает письма. Проверьте, нет ли опечатки в адресе.",
    };
  }
  if (cachedMx !== true) {
    try {
      let timerId: number | undefined;
      const timeout = new Promise<never>((_, reject) => {
        timerId = setTimeout(() => reject(new Error("DNS_TIMEOUT")), 2500);
      });
      const mx = await Promise.race([Deno.resolveDns(domain, "MX"), timeout]).finally(() => {
        if (timerId !== undefined) clearTimeout(timerId);
      });
      if (!mx || mx.length === 0) {
        setMxCached(domain, false);
        return {
          ok: false,
          code: "no_mx",
          error: "Домен этой почты не принимает письма. Проверьте, нет ли опечатки в адресе.",
        };
      }
      setMxCached(domain, true);
    } catch (err: any) {
      const name = String(err?.name || "");
      const msg = String(err?.message || "").toLowerCase();
      if (name === "NotFound" || msg.includes("no records") || msg.includes("nxdomain") || msg.includes("not found")) {
        setMxCached(domain, false);
        return {
          ok: false,
          code: "no_mx",
          error: "Домен этой почты не существует или не принимает письма. Проверьте адрес.",
        };
      }
      console.warn("[web-auth] DNS MX check transient error for", domain, err?.message || err);
    }
  }

  return { ok: true, email, domain };
}

async function resolveAuthAndProfile(req: Request, admin: any) {
  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    throw new Error("Требуется авторизация");
  }
  const token = authHeader.slice(7).trim();
  if (!token) throw new Error("Пустой токен авторизации");

  const { data: { user }, error: userError } = await admin.auth.getUser(token);
  if (userError || !user) {
    throw new Error("Сессия истекла — войдите заново");
  }

  // Сначала ищем в user_auth_links, затем в users.auth_id
  let profile: any = null;
  const { data: link } = await admin.from("user_auth_links")
    .select("user_id")
    .eq("auth_id", user.id)
    .maybeSingle();

  const cols = "user_id, auth_id, telegram_id, telegram_linked, telegram_username, email, email_verified_at, email_bounced_at, phone, phone_verified_at, notify_channels, full_name, role";
  if (link?.user_id) {
    const { data } = await admin.from("users").select(cols).eq("user_id", link.user_id).maybeSingle();
    profile = data;
  }
  if (!profile) {
    const { data } = await admin.from("users").select(cols).eq("auth_id", user.id).maybeSingle();
    profile = data;
  }
  if (!profile) {
    throw new Error("Профиль пользователя не найден");
  }
  return { authUser: user, profile };
}

async function verifyTelegramWidgetData(widgetData: any, botToken: string): Promise<any> {
  if (!widgetData || typeof widgetData !== "object") return null;
  const { hash, ...data } = widgetData;
  if (typeof hash !== "string" || !hash) return null;
  const authDate = Number(data.auth_date);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || authDate < nowSec - 86400 || authDate > nowSec + 300) {
    return null;
  }
  const keys = Object.keys(data).filter(k => data[k] !== undefined && data[k] !== null).sort();
  const dataCheckString = keys.map(k => `${k}=${data[k]}`).join("\n");

  const secretKeyHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(botToken));
  const secretKey = await crypto.subtle.importKey(
    "raw",
    secretKeyHash,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", secretKey, new TextEncoder().encode(dataCheckString));
  const hashHex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
  return constantTimeEqual(hashHex, hash.toLowerCase()) ? data : null;
}

async function verifyTelegramWebAppData(initData: string, botToken: string): Promise<any> {
  const urlParams = new URLSearchParams(initData);
  const hash = urlParams.get("hash");
  if (!hash) return null;
  const authDate = Number(urlParams.get("auth_date"));
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(authDate) || authDate < nowSec - 86400 || authDate > nowSec + 300) {
    return null;
  }
  urlParams.delete("hash");
  const keys = Array.from(urlParams.keys()).sort();
  const dataCheckString = keys.map(k => `${k}=${urlParams.get(k)}`).join("\n");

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
  const sig = await crypto.subtle.sign("HMAC", finalKey, new TextEncoder().encode(dataCheckString));
  const hashHex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
  if (constantTimeEqual(hashHex, hash.toLowerCase())) {
    try {
      const parsed = JSON.parse(urlParams.get("user") || "null");
      return parsed && Number.isSafeInteger(Number(parsed.id)) ? parsed : null;
    } catch {
      return null;
    }
  }
  return null;
}

// Проверка подписи Svix для Resend Webhooks
async function verifySvixSignature(req: Request, rawBody: string, secret: string): Promise<boolean> {
  const svixId = req.headers.get("svix-id");
  const svixTs = req.headers.get("svix-timestamp");
  const svixSig = req.headers.get("svix-signature");
  if (!svixId || !svixTs || !svixSig) return false;

  const ts = Number(svixTs);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > 300) return false;

  let keyBytes: Uint8Array;
  try {
    const cleanSecret = secret.startsWith("whsec_") ? secret.slice(6) : secret;
    const binStr = atob(cleanSecret);
    keyBytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) keyBytes[i] = binStr.charCodeAt(i);
  } catch {
    return false;
  }

  const hmacKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const toSign = `${svixId}.${svixTs}.${rawBody}`;
  const sigBuf = await crypto.subtle.sign("HMAC", hmacKey, new TextEncoder().encode(toSign));
  const expectedB64 = btoa(String.fromCharCode(...new Uint8Array(sigBuf)));

  const candidates = svixSig.split(/\s+/);
  for (const part of candidates) {
    const [ver, sig] = part.split(",");
    if (ver === "v1" && sig && constantTimeEqual(sig, expectedB64)) {
      return true;
    }
  }
  return false;
}

function buildVerificationEmailHtml(code: string, purpose: string): string {
  const heading = purpose === "link_email"
    ? "Привязка почты к аккаунту ICE LOGIX"
    : "Подтвердите вашу основную почту";
  const subtext = "На этот адрес будут приходить статусы заказов, фотоотчёты со склада и чеки. Введите код ниже на сайте ICE LOGIX:";
  return `<!DOCTYPE html>
<html lang="ru">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;background:#0a0d12;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f1f5f9;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:460px;margin:0 auto;background:#131720;border:1px solid rgba(255,255,255,0.08);border-radius:18px;overflow:hidden;">
    <tr>
      <td style="padding:28px 28px 16px;text-align:center;">
        <div style="display:inline-block;padding:6px 14px;border-radius:999px;background:rgba(56,189,248,0.12);color:#7dd3fc;font-size:12px;font-weight:700;letter-spacing:0.08em;">ICE LOGIX</div>
        <h1 style="margin:16px 0 8px;font-size:21px;line-height:1.3;color:#ffffff;">${heading}</h1>
        <p style="margin:0;font-size:14px;line-height:1.55;color:#94a3b8;">${subtext}</p>
      </td>
    </tr>
    <tr>
      <td style="padding:12px 28px 20px;text-align:center;">
        <div style="display:inline-block;padding:16px 28px;border-radius:14px;background:#0a0d12;border:1px solid rgba(56,189,248,0.35);font-size:32px;font-weight:800;letter-spacing:0.28em;color:#ffffff;font-family:'SF Mono',Consolas,monospace;">${code}</div>
        <p style="margin:14px 0 0;font-size:12px;color:#64748b;">Код действует 15 минут. Никому его не сообщайте.</p>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px 24px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;font-size:12px;color:#64748b;">
        Если вы не запрашивали этот код, просто проигнорируйте письмо.<br>
        <a href="https://icelogix.by" style="color:#7dd3fc;text-decoration:none;">icelogix.by</a>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendResendEmail(to: string, subject: string, html: string, text: string) {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) {
    return { ok: false as const, notConfigured: true, error: "RESEND_API_KEY is not set" };
  }
  const from = Deno.env.get("RESEND_FROM") || DEFAULT_FROM_EMAIL;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false as const, notConfigured: false, error: data?.message || `Resend HTTP ${res.status}` };
    }
    return { ok: true as const, id: String(data?.id || "") };
  } catch (err: any) {
    return { ok: false as const, notConfigured: false, error: err?.message || String(err) };
  }
}

async function sendSmsBY(phone: string, text: string): Promise<{ ok: true } | { ok: false; notConfigured?: boolean; error: string }> {
  const provider = (Deno.env.get("SMS_PROVIDER") || "").trim().toLowerCase();
  const apiKey = Deno.env.get("SMS_API_KEY") || "";
  const login = Deno.env.get("SMS_API_LOGIN") || "";
  if (!provider || !apiKey || (provider === "rocketsms" && !login)) {
    return { ok: false, notConfigured: true, error: "SMS provider not configured" };
  }
  const sender = Deno.env.get("SMS_SENDER") || "ICELOGIX";
  const digits = phone.replace(/\D/g, "");
  if (!digits) return { ok: false, error: "Некорректный номер телефона" };
  try {
    if (provider === "rocketsms") {
      const params = new URLSearchParams({
        username: login,
        password: apiKey,
        phone: digits,
        text,
        sender,
      });
      const res = await fetch("https://api.rocketsms.by/simple/send", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.error) {
        return { ok: false, error: data?.error || `RocketSMS HTTP ${res.status}` };
      }
      return { ok: true };
    }
    if (provider === "smsby") {
      const params = new URLSearchParams({
        token: apiKey,
        phone: digits,
        message: text,
      });
      if (sender) params.set("alphaname_id", sender);
      const res = await fetch("https://app.sms.by/api/v1/sendQuickSMS", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: params.toString(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.error) {
        return { ok: false, error: data?.error || `SMS.by HTTP ${res.status}` };
      }
      return { ok: true };
    }
    return { ok: false, notConfigured: true, error: "Unknown SMS_PROVIDER" };
  } catch (err: any) {
    return { ok: false, error: err?.message || String(err) };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = sbSecretKey()!;
    const admin = createClient(supabaseUrl, supabaseServiceKey);

    const url = new URL(req.url);
    const queryAction = url.searchParams.get("action") || "";
    const rawBody = await req.text();

    // --- Resend Webhook (Svix signature verification on rawBody) ---
    if (queryAction === "resend-webhook" || req.headers.has("svix-signature")) {
      const webhookSecret = Deno.env.get("RESEND_WEBHOOK_SECRET");
      if (!webhookSecret) {
        return jsonRes({ ok: false, error: "RESEND_WEBHOOK_SECRET not configured" }, 503);
      }
      const valid = await verifySvixSignature(req, rawBody, webhookSecret);
      if (!valid) {
        return jsonRes({ ok: false, error: "Invalid webhook signature" }, 401);
      }

      let evt: any;
      try {
        evt = JSON.parse(rawBody || "{}");
      } catch {
        return jsonRes({ ok: false, error: "Invalid JSON payload" }, 400);
      }
      const evtType = String(evt?.type || "");
      if (evtType === "email.bounced" || evtType === "email.complained") {
        const recipients: string[] = Array.isArray(evt?.data?.to)
          ? evt.data.to.map((e: unknown) => normalizeEmail(e)).filter(Boolean)
          : [];
        const nowIso = new Date().toISOString();
        for (const addr of recipients) {
          const { data: matchedUsers } = await admin.from("users")
            .select("user_id, email, notify_channels")
            .ilike("email", escapeLike(addr));
          for (const u of matchedUsers || []) {
            if (normalizeEmail(u.email) !== addr) continue;
            const ch = { ...(u.notify_channels || { telegram: false, email: false }), email: false };
            await admin.from("users").update({
              email_bounced_at: nowIso,
              email_verified_at: null,
              notify_channels: ch,
            }).eq("user_id", u.user_id);
          }
        }
      }
      return jsonRes({ ok: true });
    }

    let body: Record<string, any> = {};
    if (rawBody) {
      try {
        const parsed = JSON.parse(rawBody);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          return jsonRes({ ok: false, error: "Invalid JSON body" }, 400);
        }
        body = parsed;
      } catch {
        return jsonRes({ ok: false, error: "Malformed JSON body" }, 400);
      }
    }
    const action = String(body.action || queryAction || "");

    // --- 1. check-email (публичная предварительная проверка: формат + disposable + DNS MX) ---
    if (action === "check-email") {
      const check = await validatePrimaryEmail(body.email);
      if (!check.ok) {
        return jsonRes({ ok: false, code: check.code, error: check.error });
      }
      return jsonRes({ ok: true, email: check.email, domain: check.domain, mx_ok: true });
    }

    // Все остальные actions требуют авторизации по JWT
    const { authUser, profile } = await resolveAuthAndProfile(req, admin);

    // --- 2. get-auth-state ---
    if (action === "get-auth-state") {
      const smsAvailable = Boolean(Deno.env.get("SMS_PROVIDER") && Deno.env.get("SMS_API_KEY"));
      const resendAvailable = Boolean(Deno.env.get("RESEND_API_KEY"));
      return jsonRes({
        ok: true,
        user_id: profile.user_id,
        email: profile.email || null,
        email_verified: Boolean(profile.email_verified_at && !profile.email_bounced_at),
        email_verified_at: profile.email_verified_at || null,
        email_bounced: Boolean(profile.email_bounced_at),
        phone: profile.phone || null,
        phone_verified: Boolean(profile.phone_verified_at),
        phone_verified_at: profile.phone_verified_at || null,
        telegram_id: profile.telegram_id || null,
        telegram_linked: Boolean(profile.telegram_id && profile.telegram_linked !== false),
        telegram_username: profile.telegram_username || null,
        notify_channels: profile.notify_channels || { telegram: Boolean(profile.telegram_id), email: false },
        role: profile.role || "user",
        sms_available: smsAvailable,
        resend_available: resendAvailable,
      });
    }

    // --- 3. send-email-code ---
    if (action === "send-email-code") {
      const purpose = body.purpose === "link_email" ? "link_email" : "verify_email";
      const authEmail = (authUser.email && !authUser.email.startsWith("tg_")) ? normalizeEmail(authUser.email) : "";
      const targetRaw = body.email ? body.email : (profile.email || authEmail);

      const check = await validatePrimaryEmail(targetRaw);
      if (!check.ok) {
        return jsonRes({ ok: false, code: check.code, error: check.error });
      }

      // Не позволяем захватить уже подтверждённую чужую почту
      const { data: emailOwners } = await admin.from("users")
        .select("user_id, email")
        .ilike("email", escapeLike(check.email))
        .not("email_verified_at", "is", null)
        .neq("user_id", profile.user_id)
        .limit(5);
      const emailOwner = (emailOwners || []).find((u: any) => normalizeEmail(u.email) === check.email);
      if (emailOwner) {
        return jsonRes({
          ok: false,
          code: "email_taken",
          error: "Эта почта уже привязана к другому аккаунту ICE LOGIX.",
        });
      }

      // Rate limit: 45 сек между отправками и макс. 5 в час на пользователя / 8 в час на email
      const now = Date.now();
      const hourAgo = new Date(now - 3_600_000).toISOString();

      const { data: recentUser } = await admin.from("email_verifications")
        .select("id, created_at")
        .eq("user_id", profile.user_id)
        .gte("created_at", hourAgo)
        .order("created_at", { ascending: false });

      if (recentUser && recentUser.length > 0) {
        const lastTs = Date.parse(recentUser[0].created_at);
        if (Number.isFinite(lastTs) && lastTs >= now - 45_000) {
          return jsonRes({
            ok: false,
            code: "cooldown",
            error: "Подождите 45 секунд перед повторной отправкой кода.",
          });
        }
        if (recentUser.length >= 5) {
          return jsonRes({
            ok: false,
            code: "rate_limited",
            error: "Слишком много запросов кода. Попробуйте через час.",
          });
        }
      }

      const { count: emailHourCount } = await admin.from("email_verifications")
        .select("id", { count: "exact", head: true })
        .eq("email", check.email)
        .gte("created_at", hourAgo);
      if ((emailHourCount || 0) >= 8) {
        return jsonRes({
          ok: false,
          code: "rate_limited",
          error: "На эту почту отправлено слишком много кодов. Попробуйте позже.",
        });
      }

      const code = randomDigits(6);
      const codeHash = await sha256Hex(`${code}:${getPepper()}`);
      const expiresAt = new Date(now + 15 * 60_000).toISOString();

      const { data: inserted, error: insErr } = await admin.from("email_verifications")
        .insert({
          user_id: profile.user_id,
          auth_id: authUser.id,
          email: check.email,
          purpose,
          code_hash: codeHash,
          expires_at: expiresAt,
        })
        .select("id")
        .single();
      if (insErr || !inserted) {
        throw new Error("Не удалось создать код подтверждения: " + (insErr?.message || ""));
      }

      const subject = `Код подтверждения ICE LOGIX: ${code}`;
      const html = buildVerificationEmailHtml(code, purpose);
      const text = `Ваш код подтверждения ICE LOGIX: ${code}\n\nКод действует 15 минут. Если вы не запрашивали код, проигнорируйте это письмо.`;
      const sent = await sendResendEmail(check.email, subject, html, text);

      if (!sent.ok) {
        // Аннулируем запись, если письмо не ушло
        await admin.from("email_verifications")
          .update({ used_at: new Date().toISOString() })
          .eq("id", inserted.id);
        if (sent.notConfigured) {
          return jsonRes({
            ok: false,
            code: "resend_not_configured",
            error: "Отправка писем сейчас подключается. Пока вы можете войти через Telegram или попробовать позже.",
          });
        }
        return jsonRes({
          ok: false,
          code: "send_failed",
          error: "Не удалось отправить письмо на этот адрес. Проверьте почту и попробуйте снова.",
        });
      }

      if (sent.id) {
        await admin.from("email_verifications")
          .update({ resend_id: sent.id })
          .eq("id", inserted.id);
      }

      return jsonRes({
        ok: true,
        verification_id: inserted.id,
        email: check.email,
        expires_in: 900,
        cooldown: 45,
      });
    }

    // --- 4. verify-email-code ---
    if (action === "verify-email-code") {
      const code = String(body.code || "").replace(/\s+/g, "");
      if (!/^\d{6}$/.test(code)) {
        return jsonRes({ ok: false, code: "invalid_code", error: "Введите 6-значный код из письма." });
      }

      let verificationId = String(body.verification_id || "").trim();
      if (!verificationId) {
        const emailFilter = body.email ? normalizeEmail(body.email) : null;
        let q = admin.from("email_verifications")
          .select("id")
          .eq("user_id", profile.user_id)
          .eq("auth_id", authUser.id)
          .is("used_at", null)
          .order("created_at", { ascending: false })
          .limit(1);
        if (emailFilter) q = q.eq("email", emailFilter);
        const { data: latest } = await q.maybeSingle();
        verificationId = latest?.id || "";
      } else {
        // Защита от IDOR-сжигания чужих попыток ДО вызова атомарной RPC
        const { data: owned } = await admin.from("email_verifications")
          .select("id")
          .eq("id", verificationId)
          .eq("user_id", profile.user_id)
          .eq("auth_id", authUser.id)
          .maybeSingle();
        if (!owned) {
          return jsonRes({ ok: false, code: "not_found", error: "Код не найден или уже истёк. Запросите новый код." });
        }
      }
      if (!verificationId) {
        return jsonRes({ ok: false, code: "not_found", error: "Код не найден или уже истёк. Запросите новый код." });
      }

      // Атомарное списание попытки (защита от параллельного брутфорса)
      const { data: rows, error: rpcErr } = await admin.rpc("email_verification_take_attempt", {
        p_id: verificationId,
      });
      if (rpcErr) throw new Error(rpcErr.message);
      const row = Array.isArray(rows) ? rows[0] : rows;
      if (!row || Number(row.user_id) !== Number(profile.user_id) || row.auth_id !== authUser.id) {
        return jsonRes({ ok: false, code: "expired_or_locked", error: "Код истёк или исчерпаны попытки. Запросите новый." });
      }

      const expectedHash = await sha256Hex(`${code}:${getPepper()}`);
      if (!constantTimeEqual(expectedHash, String(row.code_hash))) {
        const left = Math.max(0, Number(row.max_attempts) - Number(row.attempts));
        return jsonRes({
          ok: false,
          code: "invalid_code",
          attempts_left: left,
          error: left > 0
            ? `Неверный код. Осталось попыток: ${left}.`
            : "Попытки исчерпаны. Запросите новый код.",
        });
      }

      // Повторно убеждаемся, что email не занят другим пользователем
      const { data: clashes } = await admin.from("users")
        .select("user_id, email")
        .ilike("email", escapeLike(row.email))
        .not("email_verified_at", "is", null)
        .neq("user_id", profile.user_id)
        .limit(5);
      const clash = (clashes || []).find((u: any) => normalizeEmail(u.email) === normalizeEmail(row.email));
      if (clash) {
        return jsonRes({ ok: false, code: "email_taken", error: "Эта почта уже привязана к другому аккаунту." });
      }

      const nowIso = new Date().toISOString();
      await admin.from("email_verifications").update({ used_at: nowIso }).eq("id", row.id);

      const prevCh = profile.notify_channels || { telegram: Boolean(profile.telegram_id), email: false };
      const nextCh = {
        telegram: Boolean(profile.telegram_id && prevCh.telegram !== false),
        email: true,
      };

      const { error: updErr } = await admin.from("users").update({
        email: row.email,
        email_verified_at: nowIso,
        email_bounced_at: null,
        notify_channels: nextCh,
      }).eq("user_id", profile.user_id);

      if (updErr) {
        if (String(updErr.message || "").includes("users_email_unique")) {
          return jsonRes({ ok: false, code: "email_taken", error: "Эта почта уже привязана к другому аккаунту." });
        }
        throw new Error(updErr.message);
      }

      return jsonRes({
        ok: true,
        email: row.email,
        email_verified_at: nowIso,
        notify_channels: nextCh,
      });
    }

    // --- 5. phone-token-create (ссылка на Telegram-бота для подтверждения +375) ---
    if (action === "phone-token-create") {
      const token = randomTokenHex(16); // 32 hex chars -> start=phone_<32> = 38 chars (<64)
      const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
      const { error: insErr } = await admin.from("phone_link_tokens").insert({
        token,
        user_id: profile.user_id,
        auth_id: authUser.id,
        channel: "telegram_bot",
        expires_at: expiresAt,
      });
      if (insErr) throw new Error(insErr.message);

      return jsonRes({
        ok: true,
        token,
        bot_url: `https://t.me/${BOT_USERNAME}?start=phone_${token}`,
        expires_in: 900,
      });
    }

    // --- 6. phone-status (быстрая проверка, подтверждён ли номер через бота) ---
    if (action === "phone-status") {
      return jsonRes({
        ok: true,
        phone: profile.phone || null,
        phone_verified: Boolean(profile.phone_verified_at),
        phone_verified_at: profile.phone_verified_at || null,
      });
    }

    // --- 7. phone-sms-send ---
    if (action === "phone-sms-send") {
      const phone = normalizePhoneBY(body.phone);
      if (!phone) {
        return jsonRes({
          ok: false,
          code: "invalid_phone",
          error: "Введите белорусский номер в формате +375 (XX) XXX-XX-XX.",
        });
      }

      if (!Deno.env.get("SMS_PROVIDER") || !Deno.env.get("SMS_API_KEY")) {
        return jsonRes({
          ok: false,
          code: "sms_not_configured",
          error: "Подтверждение по SMS скоро появится. Сейчас подтвердите номер за 10 секунд через Telegram-бота.",
        });
      }

      // Проверяем, не занят ли этот номер другим аккаунтом, до отправки SMS
      const { data: phoneOwner } = await admin.from("users")
        .select("user_id")
        .eq("phone", phone)
        .neq("user_id", profile.user_id)
        .limit(1)
        .maybeSingle();
      if (phoneOwner) {
        return jsonRes({
          ok: false,
          code: "phone_taken",
          error: "Этот номер уже привязан к другому аккаунту ICE LOGIX. Напишите в поддержку, если это ваш номер.",
        });
      }

      const now = Date.now();
      const hourAgo = new Date(now - 3_600_000).toISOString();

      const { data: recentSms } = await admin.from("phone_link_tokens")
        .select("token, created_at")
        .eq("user_id", profile.user_id)
        .eq("channel", "sms")
        .gte("created_at", hourAgo)
        .order("created_at", { ascending: false });

      if (recentSms && recentSms.length > 0) {
        const lastSmsTs = Date.parse(recentSms[0].created_at);
        if (Number.isFinite(lastSmsTs) && lastSmsTs >= now - 60_000) {
          return jsonRes({ ok: false, code: "cooldown", error: "Подождите 60 секунд перед повторной отправкой SMS." });
        }
        if (recentSms.length >= 4) {
          return jsonRes({ ok: false, code: "rate_limited", error: "Превышен лимит SMS в час. Подтвердите номер через бота." });
        }
      }

      const code = randomDigits(6);
      const token = randomTokenHex(16);
      const codeHash = await sha256Hex(`${code}:${getPepper()}`);
      const expiresAt = new Date(now + 10 * 60_000).toISOString();

      const { error: insErr } = await admin.from("phone_link_tokens").insert({
        token,
        user_id: profile.user_id,
        auth_id: authUser.id,
        channel: "sms",
        phone,
        code_hash: codeHash,
        expires_at: expiresAt,
      });
      if (insErr) throw new Error(insErr.message);

      const smsRes = await sendSmsBY(phone, `ICE LOGIX: код подтверждения ${code}. Никому не сообщайте.`);
      if (!smsRes.ok) {
        await admin.from("phone_link_tokens").update({ used_at: new Date().toISOString() }).eq("token", token);
        return jsonRes({
          ok: false,
          code: smsRes.notConfigured ? "sms_not_configured" : "sms_failed",
          error: smsRes.notConfigured
            ? "Подтверждение по SMS скоро появится. Сейчас подтвердите номер через Telegram-бота."
            : "Не удалось отправить SMS. Попробуйте подтвердить номер через Telegram-бота.",
        });
      }

      return jsonRes({ ok: true, token, phone, expires_in: 600, cooldown: 60 });
    }

    // --- 8. phone-sms-verify ---
    if (action === "phone-sms-verify") {
      const token = String(body.token || "").trim();
      const code = String(body.code || "").replace(/\s+/g, "");
      if (!token || !/^\d{6}$/.test(code)) {
        return jsonRes({ ok: false, code: "invalid_code", error: "Введите 6-значный код из SMS." });
      }

      // Защита от IDOR-сжигания чужих попыток ДО вызова атомарной RPC
      const { data: ownedSms } = await admin.from("phone_link_tokens")
        .select("token")
        .eq("token", token)
        .eq("user_id", profile.user_id)
        .eq("auth_id", authUser.id)
        .eq("channel", "sms")
        .maybeSingle();
      if (!ownedSms) {
        return jsonRes({ ok: false, code: "expired_or_locked", error: "Код истёк или исчерпаны попытки. Запросите новый." });
      }

      const { data: rows, error: rpcErr } = await admin.rpc("phone_sms_take_attempt", { p_token: token });
      if (rpcErr) throw new Error(rpcErr.message);
      const row = Array.isArray(rows) ? rows[0] : rows;
      if (!row || Number(row.user_id) !== Number(profile.user_id) || row.auth_id !== authUser.id) {
        return jsonRes({ ok: false, code: "expired_or_locked", error: "Код истёк или исчерпаны попытки. Запросите новый." });
      }

      const expectedHash = await sha256Hex(`${code}:${getPepper()}`);
      if (!constantTimeEqual(expectedHash, String(row.code_hash))) {
        const left = Math.max(0, Number(row.max_attempts) - Number(row.attempts));
        return jsonRes({
          ok: false,
          code: "invalid_code",
          attempts_left: left,
          error: left > 0 ? `Неверный код. Осталось попыток: ${left}.` : "Попытки исчерпаны. Запросите новый код.",
        });
      }

      const nowIso = new Date().toISOString();
      const { error: updPhoneErr } = await admin.from("users").update({
        phone: row.phone,
        phone_verified_at: nowIso,
      }).eq("user_id", profile.user_id);
      if (updPhoneErr) {
        const msg = String(updPhoneErr.message || "");
        if (msg.includes("duplicate") || msg.includes("unique")) {
          return jsonRes({
            ok: false,
            code: "phone_taken",
            error: "Этот номер уже привязан к другому аккаунту ICE LOGIX. Напишите в поддержку.",
          });
        }
        throw new Error(msg);
      }
      await admin.from("phone_link_tokens").update({ used_at: nowIso }).eq("token", token);

      return jsonRes({ ok: true, phone: row.phone, phone_verified_at: nowIso });
    }

    // --- 9. link-telegram-token-create (привязка Telegram через переход в бота) ---
    if (action === "link-telegram-token-create") {
      const token = randomTokenHex(16);
      const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
      const { error: insErr } = await admin.from("account_link_tokens").insert({
        token,
        user_id: profile.user_id,
        auth_id: authUser.id,
        purpose: "link_telegram",
        expires_at: expiresAt,
      });
      if (insErr) throw new Error(insErr.message);

      return jsonRes({
        ok: true,
        token,
        bot_url: `https://t.me/${BOT_USERNAME}?start=link_${token}`,
        expires_in: 900,
      });
    }

    // --- 10. link-telegram (привязка через Telegram Login Widget / Mini App initData) ---
    if (action === "link-telegram") {
      const botToken = Deno.env.get("BOT_TOKEN");
      if (!botToken) throw new Error("BOT_TOKEN не настроен на сервере");

      let tgUser: any = null;
      if (body.widgetData) {
        tgUser = await verifyTelegramWidgetData(body.widgetData, botToken);
      } else if (body.initData) {
        tgUser = await verifyTelegramWebAppData(String(body.initData), botToken);
      }
      if (!tgUser || !tgUser.id) {
        return jsonRes({ ok: false, code: "invalid_telegram", error: "Не удалось проверить подпись Telegram. Попробуйте ещё раз." });
      }

      const tgId = Number(tgUser.id);
      if (!Number.isFinite(tgId) || tgId <= 0) {
        return jsonRes({ ok: false, code: "invalid_telegram", error: "Некорректный ID Telegram." });
      }

      if (profile.telegram_id && Number(profile.telegram_id) === tgId) {
        return jsonRes({ ok: true, already_linked: true, telegram_id: tgId, notify_channels: profile.notify_channels });
      }
      if (profile.telegram_id && Number(profile.telegram_id) !== tgId) {
        return jsonRes({ ok: false, code: "already_has_telegram", error: "К вашему аккаунту уже привязан другой Telegram." });
      }

      // Проверяем, не занят ли этот Telegram другим профилем (строго по telegram_id или legacy-строке без auth_id)
      const { data: otherByTg } = await admin.from("users")
        .select("user_id")
        .eq("telegram_id", tgId)
        .neq("user_id", profile.user_id)
        .limit(1)
        .maybeSingle();
      const { data: otherLegacy } = otherByTg ? { data: null } : await admin.from("users")
        .select("user_id")
        .eq("user_id", tgId)
        .is("telegram_id", null)
        .is("auth_id", null)
        .neq("user_id", profile.user_id)
        .limit(1)
        .maybeSingle();
      if (otherByTg || otherLegacy) {
        return jsonRes({
          ok: false,
          code: "telegram_already_used",
          error: "Этот Telegram уже используется в другом аккаунте ICE LOGIX. Войдите через Telegram и привяжите почту в Настройках.",
        });
      }

      const prevCh = profile.notify_channels || { telegram: false, email: Boolean(profile.email_verified_at) };
      const nextCh = { ...prevCh, telegram: true };

      const patch: Record<string, unknown> = {
        telegram_id: tgId,
        telegram_linked: true,
        notify_channels: nextCh,
      };
      if (tgUser.username) patch.telegram_username = String(tgUser.username);

      const { error: updErr } = await admin.from("users").update(patch).eq("user_id", profile.user_id);
      if (updErr) throw new Error(updErr.message);

      // Если у этого Telegram уже была техническая auth-учётка tg_<id>@icelogix.by — безопасно линкуем её в user_auth_links
      const tgEmail = `tg_${tgId}@icelogix.by`;
      for (let page = 1; page <= 20; page++) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
        if (error || !data?.users?.length) break;
        const hit = data.users.find((u: any) => u.email === tgEmail);
        if (hit) {
          const { data: existingLink } = await admin.from("user_auth_links")
            .select("user_id")
            .eq("auth_id", hit.id)
            .maybeSingle();
          if (existingLink && Number(existingLink.user_id) !== Number(profile.user_id)) {
            return jsonRes({
              ok: false,
              code: "telegram_already_used",
              error: "Этот Telegram уже связан с другим аккаунтом ICE LOGIX.",
            }, 409);
          }
          await admin.from("user_auth_links").upsert(
            { auth_id: hit.id, user_id: profile.user_id, provider: "telegram" },
            { onConflict: "auth_id" }
          );
          break;
        }
        if (data.users.length < 200) break;
      }

      return jsonRes({
        ok: true,
        telegram_id: tgId,
        telegram_username: tgUser.username ? String(tgUser.username) : null,
        notify_channels: nextCh,
      });
    }

    // --- 11. update-notify-channels ---
    if (action === "update-notify-channels") {
      const hasTg = Boolean(profile.telegram_id && profile.telegram_linked !== false);
      const hasEmail = Boolean(profile.email && profile.email_verified_at && !profile.email_bounced_at);

      const prev = profile.notify_channels || { telegram: hasTg, email: false };
      let wantTg = typeof body.telegram === "boolean" ? body.telegram : Boolean(prev.telegram);
      let wantEmail = typeof body.email === "boolean" ? body.email : Boolean(prev.email);

      if (wantTg && !hasTg) {
        return jsonRes({ ok: false, code: "no_telegram", error: "Сначала привяжите Telegram в настройках аккаунта." });
      }
      if (wantEmail && !hasEmail) {
        return jsonRes({ ok: false, code: "no_verified_email", error: "Сначала подтвердите основную почту кодом из письма." });
      }
      if (!wantTg && !wantEmail && (hasTg || hasEmail)) {
        return jsonRes({ ok: false, code: "at_least_one", error: "Оставьте хотя бы один канал, чтобы получать статусы заказов." });
      }

      const nextCh = { telegram: wantTg, email: wantEmail };
      const { error: updErr } = await admin.from("users")
        .update({ notify_channels: nextCh })
        .eq("user_id", profile.user_id);
      if (updErr) throw new Error(updErr.message);

      return jsonRes({ ok: true, notify_channels: nextCh });
    }

    return jsonRes({ ok: false, error: `Unknown action: ${action}` }, 400);
  } catch (err: any) {
    return jsonRes({ ok: false, error: err?.message || String(err) }, 400);
  }
});
