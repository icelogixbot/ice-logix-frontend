// ============================================================
// ICE LOGIX: подтверждение белорусского номера (+375)
// - В Telegram Mini App: нативный requestContact → бот → users.phone
// - На сайте (браузер): через Telegram-бота (start=phone_<token> + авто-опрос)
//   ИЛИ по SMS-коду (RocketSMS / SMS.by через Edge Function web-auth).
// Персонал (owner/admin/support) проходит без номера.
// ============================================================
(function () {
  'use strict';

  const STAFF = ['owner', 'admin', 'support'];
  const ICON = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.6 3h3l1.6 4.2-2 1.4a11 11 0 0 0 5.2 5.2l1.4-2L21 13.4v3a2.6 2.6 0 0 1-2.8 2.6A16.6 16.6 0 0 1 4 4.8 2.6 2.6 0 0 1 6.6 3z"/></svg>';

  const OK_KEY = 'pg_ok';
  function cover(on) { document.documentElement.classList.toggle('pg-wait', !!on); }
  (function () {
    const st = document.createElement('style');
    st.textContent = 'html.pg-wait::after{content:"";position:fixed;inset:0;z-index:2147483500;background:#000;}';
    document.head.appendChild(st);
    const app = window.Telegram && window.Telegram.WebApp;
    const u = app && app.initDataUnsafe && app.initDataUnsafe.user;
    let ok = null;
    try { ok = localStorage.getItem(OK_KEY); } catch (_) {}
    if (app && app.initData && !(u && String(u.id) === ok)) cover(true);
  })();
  function markOk(userId) { try { localStorage.setItem(OK_KEY, String(userId)); } catch (_) {} cover(false); }

  function tg() { return window.Telegram && window.Telegram.WebApp; }
  function tgUserId() { const u = tg() && tg().initDataUnsafe && tg().initDataUnsafe.user; return u ? u.id : null; }
  function validPhone(p) { return typeof p === 'string' && /^\+375\d{9}$/.test(p.replace(/[\s()-]/g, '')); }
  const REASONS = {
    not_by: 'Нужен белорусский номер +375. Другие номера мы не принимаем.',
    other_phone: 'К этому аккаунту уже привязан другой номер. Для замены напишите в поддержку.',
    taken: 'Этот номер уже занят другим аккаунтом. Если это ваш номер, напишите в поддержку.'
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function readProfile(userId) {
    try {
      const { data } = await window.supabaseClient.from('users').select('role, phone, phone_verified_at, settings').eq('user_id', userId).maybeSingle();
      return data || null;
    } catch (_) { return null; }
  }

  function injectStyle() {
    if (document.getElementById('pgStyle')) return;
    const st = document.createElement('style');
    st.id = 'pgStyle';
    st.textContent =
      '#phoneGate{position:fixed;inset:0;z-index:2147483620;background:rgba(0,0,0,0.82);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);display:flex;align-items:center;justify-content:center;padding:20px;overflow-y:auto;}' +
      'html.light-theme #phoneGate{background:rgba(11,18,32,0.52);}' +
      '#phoneGate .pg-card{width:100%;max-width:410px;background:var(--rd-s1);border:1px solid var(--rd-line-2);border-radius:var(--rd-r22);padding:26px 22px 22px;text-align:center;color:var(--rd-tx);box-shadow:0 24px 60px rgba(0,0,0,0.5);}' +
      '#phoneGate .pg-ico{width:58px;height:58px;margin:0 auto 14px;border-radius:18px;background:var(--rd-tint);display:flex;align-items:center;justify-content:center;color:var(--rd-b400);}' +
      '#phoneGate h2{margin:0 0 8px;font-family:var(--rd-font-display);font-size:20px;font-weight:800;color:var(--rd-tx);}' +
      '#phoneGate .pg-desc{margin:0 0 18px;font-size:13.5px;line-height:1.5;color:var(--rd-tx2);}' +
      '#phoneGate .pg-help{margin-top:10px;background:transparent;border:1px solid var(--rd-line-2);color:var(--rd-tx2);}' +
      '#phoneGate .pg-note{margin:12px 0 0;font-size:12px;color:var(--rd-tx3);line-height:1.45;}' +
      '#phoneGate .pg-err{margin:12px 0 0;font-size:13px;color:var(--rd-bad);min-height:0;line-height:1.4;}' +
      '#phoneGate .pg-status{margin:10px 0 0;font-size:13px;color:var(--rd-b300);line-height:1.4;}' +
      '#phoneGate .pg-bot-link{display:inline-block;margin-top:10px;font-size:13px;font-weight:600;color:var(--rd-b400);text-decoration:underline;}' +
      '#phoneGate .pg-left{text-align:left;}';
    document.head.appendChild(st);
  }

  // ─── Режим Telegram Mini App ───
  function showMiniApp(userId) {
    if (document.getElementById('phoneGate')) return;
    injectStyle();
    const el = document.createElement('div');
    el.id = 'phoneGate';
    el.innerHTML =
      '<div class="pg-card">' +
        '<div class="pg-ico">' + ICON + '</div>' +
        '<h2>Подтвердите номер</h2>' +
        '<p class="pg-desc">Чтобы пользоваться ICE LOGIX, нужен белорусский номер +375. Это защищает ваш аккаунт и бонусы. Один номер — один аккаунт.</p>' +
        '<button class="rd-btn rd-btn-block" id="pgBtn" type="button">Поделиться номером</button>' +
        '<div class="pg-err" id="pgErr"></div>' +
        '<button class="rd-btn rd-btn-block pg-help" id="pgHelp" type="button">Не получается? Написать в поддержку</button>' +
        '<div class="pg-note">Номер видит только ICE LOGIX. Мы не звоним без вашего заказа.</div>' +
      '</div>';
    document.body.appendChild(el);
    cover(false);

    const help = el.querySelector('#pgHelp');
    help.addEventListener('click', () => {
      if (typeof window.openSupport === 'function') window.openSupport({ reason: 'phone' });
      else if (tg() && tg().openTelegramLink) tg().openTelegramLink('https://t.me/icelogix_support_bot?start=phone');
    });
    const btn = el.querySelector('#pgBtn');
    const err = el.querySelector('#pgErr');
    const say = (t) => { err.textContent = t || ''; };

    btn.addEventListener('click', async () => {
      const app = tg();
      if (!app || typeof app.requestContact !== 'function') {
        say('Обновите Telegram до последней версии и откройте приложение снова.');
        return;
      }
      say('');
      btn.disabled = true;
      const before = await readProfile(userId);
      const seenAt = before && before.settings && before.settings.phone_check ? before.settings.phone_check.at : 0;
      app.requestContact(async (sent) => {
        if (!sent) { btn.disabled = false; say('Без номера войти не получится. Нажмите кнопку ещё раз и разрешите.'); return; }
        btn.textContent = 'Проверяем номер…';
        let reason = '';
        for (let i = 0; i < 40 && !reason; i++) {
          await sleep(i < 6 ? 400 : 800);
          const p = await readProfile(userId);
          if (p && validPhone(p.phone)) { markOk(userId); el.remove(); try { app.HapticFeedback && app.HapticFeedback.notificationOccurred('success'); } catch (_) {} return; }
          const pc = p && p.settings && p.settings.phone_check;
          if (pc && pc.at !== seenAt) reason = pc.status;
        }
        btn.disabled = false;
        btn.textContent = 'Поделиться номером';
        say(REASONS[reason] || 'Номер не принят. Нужен белорусский +375, и на нём не должно быть другого аккаунта. Если это ваш номер, напишите в поддержку.');
      });
    });
  }

  // ─── Режим веб-сайта (Telegram-бот + SMS-код) ───
  function openWebGate(opts) {
    const o = opts || {};
    const onDone = typeof o.onDone === 'function' ? o.onDone : function () {};
    const allowClose = !!o.allowClose;
    const smsAvailable = !!o.smsAvailable;

    const prev = document.getElementById('phoneGate');
    if (prev) prev.remove();
    injectStyle();

    let activeTab = 'bot';
    let pollTimer = null;
    let smsToken = '';
    let smsCooldown = 0;
    let smsCooldownTimer = null;

    const el = document.createElement('div');
    el.id = 'phoneGate';
    el.innerHTML =
      '<div class="pg-card">' +
        '<div class="pg-ico">' + ICON + '</div>' +
        '<h2>Подтвердите номер +375</h2>' +
        '<p class="pg-desc">Белорусский номер нужен для оформления заказов, отслеживания посылок и защиты бонусов. Один номер — один аккаунт.</p>' +
        '<div class="wa-seg" role="tablist">' +
          '<button type="button" class="wa-seg-btn is-active" data-pg-tab="bot">Через Telegram</button>' +
          '<button type="button" class="wa-seg-btn" data-pg-tab="sms">По SMS-коду</button>' +
        '</div>' +
        '<div id="pgTabBot">' +
          '<button class="rd-btn rd-btn-block" id="pgBotBtn" type="button">Подтвердить в Telegram-боте</button>' +
          '<div class="pg-status" id="pgBotStatus"></div>' +
          '<div id="pgBotLinkWrap"></div>' +
        '</div>' +
        '<div id="pgTabSms" style="display:none;" class="pg-left">' +
          (smsAvailable
            ? '<div class="wa-stack">' +
                '<div>' +
                  '<label class="rd-label" for="pgSmsPhone">Белорусский номер</label>' +
                  '<div class="rd-field"><input id="pgSmsPhone" type="tel" autocomplete="tel" placeholder="+375 (29) 123-45-67" value="+375"></div>' +
                '</div>' +
                '<button class="rd-btn rd-btn-block" id="pgSmsSendBtn" type="button">Получить SMS-код</button>' +
                '<div id="pgSmsCodeWrap" style="display:none;" class="wa-stack">' +
                  '<label class="rd-label" for="pgSmsCode">Код из SMS (6 цифр)</label>' +
                  '<input id="pgSmsCode" class="wa-code-input" type="text" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code">' +
                  '<button class="rd-btn rd-btn-block" id="pgSmsVerifyBtn" type="button">Подтвердить номер</button>' +
                '</div>' +
              '</div>'
            : '<div class="wa-info" style="text-align:center;">Подтверждение по SMS скоро появится. Сейчас подтвердите номер за 10 секунд через Telegram-бота — без лишних затрат и ожидания.</div>' +
              '<button class="rd-btn rd-btn-block" style="margin-top:12px;" id="pgSwitchToBot" type="button">Подтвердить через Telegram</button>'
          ) +
        '</div>' +
        '<div class="pg-err" id="pgErr"></div>' +
        (allowClose
          ? '<button class="rd-btn rd-btn-block pg-help" id="pgCloseBtn" type="button">Позже</button>'
          : '<button class="rd-btn rd-btn-block pg-help" id="pgHelp" type="button">Написать в поддержку</button>') +
        '<div class="pg-note">Номер видит только ICE LOGIX. Мы не звоним без вашего заказа.</div>' +
      '</div>';

    document.body.appendChild(el);
    cover(false);

    const errEl = el.querySelector('#pgErr');
    const say = (t) => { if (errEl) errEl.textContent = t || ''; };
    const cleanup = () => {
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
      if (smsCooldownTimer) { clearInterval(smsCooldownTimer); smsCooldownTimer = null; }
    };
    const finishOk = (phone) => {
      cleanup();
      if (window.userId) markOk(window.userId);
      el.remove();
      if (typeof window.glassToast === 'function') window.glassToast('Номер ' + (phone || '+375') + ' подтверждён', { kind: 'success' });
      onDone(phone);
    };

    // Переключение вкладок
    el.querySelectorAll('[data-pg-tab]').forEach((b) => {
      b.addEventListener('click', () => {
        activeTab = b.getAttribute('data-pg-tab');
        el.querySelectorAll('[data-pg-tab]').forEach((x) => x.classList.toggle('is-active', x === b));
        el.querySelector('#pgTabBot').style.display = activeTab === 'bot' ? '' : 'none';
        el.querySelector('#pgTabSms').style.display = activeTab === 'sms' ? '' : 'none';
        say('');
      });
    });

    const swBtn = el.querySelector('#pgSwitchToBot');
    if (swBtn) swBtn.addEventListener('click', () => {
      const botTab = el.querySelector('[data-pg-tab="bot"]');
      if (botTab) botTab.click();
    });

    const closeBtn = el.querySelector('#pgCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', () => { cleanup(); el.remove(); });

    const helpBtn = el.querySelector('#pgHelp');
    if (helpBtn) helpBtn.addEventListener('click', () => {
      if (typeof window.openSupport === 'function') window.openSupport({ reason: 'phone' });
      else window.open('https://t.me/icelogix_support_bot?start=phone', '_blank', 'noopener,noreferrer');
    });

    // Вкладка 1: Подтверждение через Telegram-бота
    const botBtn = el.querySelector('#pgBotBtn');
    const botStatus = el.querySelector('#pgBotStatus');
    const botLinkWrap = el.querySelector('#pgBotLinkWrap');

    botBtn.addEventListener('click', async () => {
      if (!window.WebAuth || typeof window.WebAuth.callApi !== 'function') {
        say('Модуль авторизации ещё загружается. Попробуйте через секунду.');
        return;
      }
      say('');
      botBtn.disabled = true;
      botBtn.textContent = 'Готовим ссылку на бота…';
      try {
        const res = await window.WebAuth.callApi('phone-token-create', {});
        if (!res.ok || !res.bot_url) throw new Error(res.error || 'Не удалось создать ссылку');

        window.open(res.bot_url, '_blank', 'noopener,noreferrer');
        botBtn.disabled = false;
        botBtn.textContent = 'Открыть бота ещё раз';
        botStatus.textContent = 'В боте @icelogix_bot нажмите «Start» и затем «Поделиться номером». Окно обновится само…';
        botLinkWrap.innerHTML = '<a class="pg-bot-link" href="' + res.bot_url + '" target="_blank" rel="noopener noreferrer">Если Telegram не открылся, нажмите здесь</a>';

        if (pollTimer) clearInterval(pollTimer);
        let ticks = 0;
        pollTimer = setInterval(async () => {
          ticks++;
          if (ticks > 180 || !document.getElementById('phoneGate')) { cleanup(); return; }
          try {
            const st = await window.WebAuth.callApi('phone-status', {});
            if (st.ok && st.phone_verified && validPhone(st.phone)) {
              finishOk(st.phone);
            }
          } catch (_) {}
        }, 2500);
      } catch (e) {
        botBtn.disabled = false;
        botBtn.textContent = 'Подтвердить в Telegram-боте';
        say(e.message || 'Не удалось открыть бота.');
      }
    });

    // Вкладка 2: Подтверждение по SMS (если провайдер подключён)
    if (smsAvailable) {
      const phoneInput = el.querySelector('#pgSmsPhone');
      const sendBtn = el.querySelector('#pgSmsSendBtn');
      const codeWrap = el.querySelector('#pgSmsCodeWrap');
      const codeInput = el.querySelector('#pgSmsCode');
      const verifyBtn = el.querySelector('#pgSmsVerifyBtn');

      const startCooldown = (sec) => {
        smsCooldown = sec;
        if (smsCooldownTimer) clearInterval(smsCooldownTimer);
        sendBtn.disabled = true;
        sendBtn.textContent = 'Повторить через ' + smsCooldown + ' с';
        smsCooldownTimer = setInterval(() => {
          smsCooldown--;
          if (smsCooldown <= 0) {
            clearInterval(smsCooldownTimer);
            smsCooldownTimer = null;
            sendBtn.disabled = false;
            sendBtn.textContent = 'Отправить SMS ещё раз';
          } else {
            sendBtn.textContent = 'Повторить через ' + smsCooldown + ' с';
          }
        }, 1000);
      };

      sendBtn.addEventListener('click', async () => {
        say('');
        const phoneVal = (phoneInput.value || '').trim();
        if (!phoneVal) { say('Введите белорусский номер +375.'); return; }
        sendBtn.disabled = true;
        sendBtn.textContent = 'Отправляем SMS…';
        try {
          const res = await window.WebAuth.callApi('phone-sms-send', { phone: phoneVal });
          if (!res.ok) throw new Error(res.error || 'Не удалось отправить SMS');
          smsToken = res.token;
          codeWrap.style.display = 'flex';
          codeInput.focus();
          startCooldown(res.cooldown || 60);
        } catch (e) {
          sendBtn.disabled = false;
          sendBtn.textContent = 'Получить SMS-код';
          say(e.message || 'Ошибка отправки SMS');
        }
      });

      verifyBtn.addEventListener('click', async () => {
        say('');
        const codeVal = (codeInput.value || '').replace(/\D/g, '');
        if (codeVal.length !== 6) { say('Введите 6 цифр из SMS.'); return; }
        verifyBtn.disabled = true;
        verifyBtn.textContent = 'Проверяем…';
        try {
          const res = await window.WebAuth.callApi('phone-sms-verify', { token: smsToken, code: codeVal });
          if (!res.ok) throw new Error(res.error || 'Неверный код');
          finishOk(res.phone);
        } catch (e) {
          verifyBtn.disabled = false;
          verifyBtn.textContent = 'Подтвердить номер';
          say(e.message || 'Неверный код');
        }
      });
    }
  }

  async function runMiniApp() {
    for (let i = 0; i < 75; i++) {
      const userId = tgUserId();
      if (userId && window.supabaseClient) {
        const { data } = await window.supabaseClient.auth.getSession();
        if (data && data.session) {
          const p = await readProfile(userId);
          if (!p) { await sleep(800); continue; }
          if (STAFF.includes(p.role) || validPhone(p.phone)) { markOk(userId); return; }
          try { localStorage.removeItem(OK_KEY); } catch (_) {}
          showMiniApp(userId);
          return;
        }
      }
      await sleep(800);
    }
    cover(false);
  }

  window.PhoneGate = {
    openWebGate,
    validPhone,
    markOk,
  };

  if (tg() && tg().initData) runMiniApp();
})();
