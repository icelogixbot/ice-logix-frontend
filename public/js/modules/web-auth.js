// ============================================================
// ICE LOGIX: Web Dual Auth Module (Telegram / Google / Email)
// - Гостевой режим на сайте (витрина + калькулятор открыты)
// - Тройная проверка основной почты (check-email + 6-значный код Resend)
// - Обязательное подтверждение почты даже после Google OAuth
// - Обязательное подтверждение +375 через PhoneGate
// - Привязка Telegram <-> Email в «Настройки -> Аккаунт»
// ============================================================
(function () {
  'use strict';

  const SUPABASE_URL = (window.ICELOGIX_API_URL || 'https://vrvwdagjpttvfvjanbwq.supabase.co').replace(/\/+$/, '');
  const WEB_AUTH_URL = SUPABASE_URL + '/functions/v1/web-auth';
  const TG_AUTH_URL = SUPABASE_URL + '/functions/v1/telegram-auth';
  const BOT_USERNAME = 'icelogix_app';
  const STAFF = ['owner', 'admin', 'support'];

  let _state = null;
  let _pendingSuccess = null;
  let _postLoginRunning = false;

  const esc = (s) => (typeof window._esc === 'function' ? window._esc(String(s ?? '')) : String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])));

  async function getAccessToken() {
    if (!window.supabaseClient) return null;
    try {
      const { data } = await window.supabaseClient.auth.getSession();
      return data?.session?.access_token || null;
    } catch (_) {
      return null;
    }
  }

  async function callApi(action, payload) {
    const headers = { 'Content-Type': 'application/json' };
    if (action !== 'check-email') {
      const token = await getAccessToken();
      if (!token) throw new Error('Сессия не найдена. Войдите заново.');
      headers['Authorization'] = 'Bearer ' + token;
    }
    const res = await fetch(WEB_AUTH_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(Object.assign({ action }, payload || {})),
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'Некорректный ответ сервера' }));
    return data;
  }

  async function fetchState(force) {
    if (_state && !force) return _state;
    const token = await getAccessToken();
    if (!token) { _state = null; return null; }
    try {
      const res = await callApi('get-auth-state', {});
      if (res && res.ok) {
        _state = res;
        window.WebAuth.state = res;
        return res;
      }
    } catch (e) {
      console.warn('[WebAuth] get-auth-state failed:', e);
    }
    return null;
  }

  function closeModalById(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }

  function syncHeaderAfterAuth(isAuth) {
    try {
      const userCard = document.getElementById('userCard');
      const balanceIsland = document.getElementById('balanceIsland');
      const loginBtn = document.getElementById('loginBtn');
      const notifBtn = document.getElementById('notificationsBtn');
      const settBtn = document.getElementById('settingsBtn');
      const searchBtn = document.getElementById('globalSearchBtn');
      if (userCard) userCard.style.display = isAuth ? '' : 'none';
      if (balanceIsland) balanceIsland.style.display = isAuth ? '' : 'none';
      if (loginBtn) loginBtn.style.display = isAuth ? 'none' : 'inline-flex';
      if (notifBtn) notifBtn.style.display = isAuth ? '' : 'none';
      if (settBtn) settBtn.style.display = isAuth ? '' : 'none';
      if (searchBtn) searchBtn.style.display = (isAuth || window.isWebMode) ? '' : 'none';
    } catch (_) {}
  }

  // ─── Единая пост-логин проверка: Email-код (для Email/Google) + номер +375 ───
  async function postLoginFlow(opts) {
    if (_postLoginRunning) return;
    _postLoginRunning = true;
    const o = opts || {};
    const onComplete = typeof o.onComplete === 'function' ? o.onComplete : _pendingSuccess;
    _pendingSuccess = null;

    try {
      if (!window.supabaseClient) return;
      const { data: { session } } = await window.supabaseClient.auth.getSession();
      if (!session) return;

      try { localStorage.removeItem('ice_logged_out'); } catch (_) {}

      const st = await fetchState(true);
      if (st && st.user_id) {
        window.userId = st.user_id;
        window.isRegistered = true;
        if (typeof isRegistered !== 'undefined') { try { isRegistered = true; } catch (_) {} }
      }
      syncHeaderAfterAuth(true);

      if (typeof window.loadUserData === 'function') {
        try { await window.loadUserData(); } catch (_) {}
      }

      if (!st) {
        if (typeof onComplete === 'function') onComplete();
        return;
      }

      const authEmail = session.user && session.user.email ? String(session.user.email).toLowerCase() : '';
      const isTgSynthetic = authEmail.startsWith('tg_') && authEmail.endsWith('@icelogix.by');
      const needsEmailVerify = (!isTgSynthetic && (!st.email_verified || st.email_bounced));
      const isStaff = STAFF.includes(st.role);
      const needsPhoneVerify = (!isStaff && !st.phone_verified);

      const continueToPhoneOrFinish = () => {
        if (needsPhoneVerify && window.PhoneGate && typeof window.PhoneGate.openWebGate === 'function') {
          window.PhoneGate.openWebGate({
            allowClose: false,
            smsAvailable: !!st.sms_available,
            onDone: async () => {
              await fetchState(true);
              if (typeof onComplete === 'function') onComplete();
              else if (typeof window.renderCurrentScreen === 'function') window.renderCurrentScreen();
            },
          });
        } else {
          if (typeof onComplete === 'function') onComplete();
          else if (typeof window.renderCurrentScreen === 'function') window.renderCurrentScreen();
        }
      };

      if (needsEmailVerify) {
        openEmailVerifyModal({
          email: st.email || authEmail,
          purpose: 'verify_email',
          mandatory: true,
          bounced: !!st.email_bounced,
          resendAvailable: st.resend_available !== false,
          onVerified: async () => {
            await fetchState(true);
            continueToPhoneOrFinish();
          },
        });
        return;
      }

      continueToPhoneOrFinish();
    } finally {
      _postLoginRunning = false;
    }
  }

  // ─── Модальное окно входа / регистрации (Telegram | Почта и Google) ───
  function openAuthModal(opts) {
    const o = opts || {};
    if (typeof o.onSuccess === 'function') _pendingSuccess = o.onSuccess;
    closeModalById('iceWebAuthModal');

    let activeTab = o.initialTab === 'email' ? 'email' : 'telegram';
    let emailMode = 'login'; // 'login' | 'signup'
    let emailCheckTimer = null;
    let lastCheckedEmail = '';
    let lastCheckOk = false;

    const reasonText = o.reason || 'Выберите удобный способ входа. Заказы, баланс и бонусы синхронизируются между сайтом и Telegram.';

    const overlay = document.createElement('div');
    overlay.id = 'iceWebAuthModal';
    overlay.className = 'wa-overlay';
    overlay.innerHTML =
      '<div class="wa-card" role="dialog" aria-modal="true" aria-labelledby="waAuthTitle">' +
        '<div class="wa-head">' +
          '<div>' +
            '<h2 class="wa-title" id="waAuthTitle">Вход в ICE LOGIX</h2>' +
            '<p class="wa-sub">' + esc(reasonText) + '</p>' +
          '</div>' +
          '<button type="button" class="wa-close" id="waAuthClose" aria-label="Закрыть">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
          '</button>' +
        '</div>' +

        '<div class="wa-seg" role="tablist">' +
          '<button type="button" class="wa-seg-btn ' + (activeTab === 'telegram' ? 'is-active' : '') + '" data-wa-tab="telegram">Telegram</button>' +
          '<button type="button" class="wa-seg-btn ' + (activeTab === 'email' ? 'is-active' : '') + '" data-wa-tab="email">Почта / Google</button>' +
        '</div>' +

        '<div id="waPaneTelegram" style="display:' + (activeTab === 'telegram' ? '' : 'none') + ';" class="wa-stack">' +
          '<div class="wa-tg-box" id="waTgWidgetWrap">' +
            '<div style="font-size:13px;color:var(--rd-tx2);">Загружаем кнопку входа Telegram…</div>' +
          '</div>' +
          '<div class="wa-info">Уведомления о заказах, фото со склада и чеки будут приходить в бота @icelogix_app. После входа понадобится подтвердить номер +375.</div>' +
          '<a class="rd-btn rd-btn-tonal rd-btn-block" href="https://t.me/' + BOT_USERNAME + '" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">Открыть Mini App в Telegram</a>' +
        '</div>' +

        '<div id="waPaneEmail" style="display:' + (activeTab === 'email' ? '' : 'none') + ';" class="wa-stack">' +
          '<button type="button" class="wa-oauth-btn" id="waGoogleBtn">' +
            '<svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>' +
            '<span>Продолжить с Google</span>' +
          '</button>' +

          '<div class="wa-divider">или по основной почте</div>' +

          '<form id="waEmailForm" class="wa-stack" novalidate>' +
            '<div id="waNameGroup" style="display:none;">' +
              '<label class="rd-label" for="waNameInput">Ваше имя</label>' +
              '<div class="rd-field"><input id="waNameInput" type="text" autocomplete="name" placeholder="Например, Алексей"></div>' +
            '</div>' +
            '<div>' +
              '<label class="rd-label" for="waEmailInput">Основная почта</label>' +
              '<div class="rd-field"><input id="waEmailInput" type="email" autocomplete="email" placeholder="name@gmail.com" required></div>' +
              '<div class="wa-field-hint" id="waEmailHint">На неё придут код подтверждения, статусы заказов и чеки.</div>' +
            '</div>' +
            '<div>' +
              '<label class="rd-label" for="waPassInput">Пароль</label>' +
              '<div class="rd-field"><input id="waPassInput" type="password" autocomplete="current-password" placeholder="Минимум 6 символов" required></div>' +
            '</div>' +
            '<div class="wa-err" id="waAuthErr"></div>' +
            '<button type="submit" class="rd-btn rd-btn-block" id="waSubmitBtn">Войти по почте</button>' +
          '</form>' +

          '<div class="wa-row-between" style="margin-top:2px;">' +
            '<button type="button" class="rd-link" id="waToggleModeBtn">Нет аккаунта? Зарегистрироваться</button>' +
            '<button type="button" class="rd-link" id="waResetPassBtn">Забыли пароль?</button>' +
          '</div>' +
        '</div>' +

        '<div class="wa-err" id="waTgErr" style="margin-top:10px;"></div>' +
        '<p class="wa-note">Продолжая, вы соглашаетесь с правилами сервиса ICE LOGIX. Временные почты не принимаются.</p>' +
      '</div>';

    document.body.appendChild(overlay);

    const close = () => overlay.remove();
    overlay.querySelector('#waAuthClose').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

    const tgErr = overlay.querySelector('#waTgErr');
    const authErr = overlay.querySelector('#waAuthErr');
    const setErr = (msg) => {
      if (activeTab === 'telegram') { tgErr.textContent = msg || ''; authErr.textContent = ''; }
      else { authErr.textContent = msg || ''; tgErr.textContent = ''; }
    };

    // Подгрузка Telegram Login Widget (на локальном хосте без /setdomain не показываем белый Bot domain invalid)
    function mountTelegramWidget() {
      const wrap = overlay.querySelector('#waTgWidgetWrap');
      if (!wrap || wrap.dataset.mounted === '1') return;
      wrap.dataset.mounted = '1';
      wrap.innerHTML = '';
      const host = (window.location && window.location.hostname) || '';
      if (!host || host === 'localhost' || host === '127.0.0.1' || host === '::1') {
        wrap.innerHTML = '<div style="font-size:13px;color:var(--rd-tx2);line-height:1.45;">Кнопка быстрого входа через Telegram работает на домене <strong>icelogix.by</strong>.</div>';
        return;
      }
      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://telegram.org/js/telegram-widget.js?22';
      script.setAttribute('data-telegram-login', BOT_USERNAME);
      script.setAttribute('data-size', 'large');
      script.setAttribute('data-radius', '12');
      script.setAttribute('data-onauth', 'onTelegramAuth(user)');
      script.setAttribute('data-request-access', 'write');
      script.onerror = function () {
        wrap.innerHTML = '<div style="font-size:13px;color:var(--rd-tx2);">Виджет Telegram недоступен в этом браузере. Войдите через Google, почту или откройте Mini App.</div>';
      };
      wrap.appendChild(script);
    }
    mountTelegramWidget();

    // Вкладки Telegram / Почта
    overlay.querySelectorAll('[data-wa-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-wa-tab');
        overlay.querySelectorAll('[data-wa-tab]').forEach((b) => b.classList.toggle('is-active', b === btn));
        overlay.querySelector('#waPaneTelegram').style.display = activeTab === 'telegram' ? '' : 'none';
        overlay.querySelector('#waPaneEmail').style.display = activeTab === 'email' ? '' : 'none';
        setErr('');
      });
    });

    // Переключение Вход / Регистрация по почте
    const nameGroup = overlay.querySelector('#waNameGroup');
    const nameInput = overlay.querySelector('#waNameInput');
    const emailInput = overlay.querySelector('#waEmailInput');
    const emailHint = overlay.querySelector('#waEmailHint');
    const passInput = overlay.querySelector('#waPassInput');
    const submitBtn = overlay.querySelector('#waSubmitBtn');
    const toggleModeBtn = overlay.querySelector('#waToggleModeBtn');
    const resetPassBtn = overlay.querySelector('#waResetPassBtn');

    function syncEmailMode() {
      const isSignup = emailMode === 'signup';
      nameGroup.style.display = isSignup ? '' : 'none';
      submitBtn.textContent = isSignup ? 'Создать аккаунт' : 'Войти по почте';
      toggleModeBtn.textContent = isSignup ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться';
      passInput.setAttribute('autocomplete', isSignup ? 'new-password' : 'current-password');
      resetPassBtn.style.display = isSignup ? 'none' : '';
      setErr('');
    }
    toggleModeBtn.addEventListener('click', () => {
      emailMode = emailMode === 'login' ? 'signup' : 'login';
      syncEmailMode();
    });

    // Живая проверка основной почты через web-auth (check-email)
    async function runLiveEmailCheck(emailRaw) {
      const email = String(emailRaw || '').trim().toLowerCase();
      if (!email || !email.includes('@')) {
        lastCheckedEmail = '';
        lastCheckOk = false;
        emailHint.className = 'wa-field-hint';
        emailHint.textContent = 'На неё придут код подтверждения, статусы заказов и чеки.';
        return { ok: false };
      }
      if (email === lastCheckedEmail) return { ok: lastCheckOk };
      emailHint.className = 'wa-field-hint';
      emailHint.textContent = 'Проверяем почтовый домен…';
      try {
        const res = await callApi('check-email', { email });
        lastCheckedEmail = email;
        lastCheckOk = !!res.ok;
        if (res.ok) {
          emailHint.className = 'wa-field-hint is-ok';
          emailHint.textContent = 'Основная почта подходит.';
        } else {
          emailHint.className = 'wa-field-hint is-bad';
          emailHint.textContent = res.error || 'Укажите другую основную почту.';
        }
        return res;
      } catch (_) {
        emailHint.className = 'wa-field-hint';
        emailHint.textContent = 'Не удалось проверить домен — попробуем при отправке.';
        return { ok: true };
      }
    }

    emailInput.addEventListener('input', () => {
      lastCheckedEmail = '';
      if (emailCheckTimer) clearTimeout(emailCheckTimer);
      const val = emailInput.value.trim();
      if (val.includes('@') && val.includes('.')) {
        emailCheckTimer = setTimeout(() => runLiveEmailCheck(val), 550);
      }
    });
    emailInput.addEventListener('blur', () => {
      if (emailInput.value.trim()) runLiveEmailCheck(emailInput.value.trim());
    });

    // Вход через Google OAuth
    overlay.querySelector('#waGoogleBtn').addEventListener('click', async () => {
      setErr('');
      if (!window.supabaseClient) { setErr('Не удалось подключиться к серверу.'); return; }
      try {
        // Сохраняем текущий экран, чтобы вернуться после редиректа Google
        try { sessionStorage.setItem('ice_oauth_return', '1'); } catch (_) {}
        const redirectTo = window.location.origin + '/';
        const { error } = await window.supabaseClient.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo },
        });
        if (error) throw error;
      } catch (e) {
        setErr(e.message || 'Вход через Google временно недоступен. Попробуйте почту или Telegram.');
      }
    });

    // Сброс пароля
    resetPassBtn.addEventListener('click', async () => {
      setErr('');
      const email = emailInput.value.trim().toLowerCase();
      if (!email || !email.includes('@')) {
        setErr('Сначала введите вашу почту в поле выше.');
        emailInput.focus();
        return;
      }
      try {
        const { error } = await window.supabaseClient.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + '/',
        });
        if (error) throw error;
        if (typeof window.glassToast === 'function') window.glassToast('Письмо для сброса пароля отправлено на ' + email, { kind: 'success' });
      } catch (e) {
        setErr(e.message || 'Не удалось отправить письмо для сброса пароля.');
      }
    });

    // Отправка формы Email + Пароль
    overlay.querySelector('#waEmailForm').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      setErr('');
      const email = emailInput.value.trim().toLowerCase();
      const password = passInput.value;
      const fullName = (nameInput.value || '').trim();

      if (!email || !password) { setErr('Введите почту и пароль.'); return; }
      if (password.length < 6) { setErr('Пароль должен быть не короче 6 символов.'); return; }

      submitBtn.disabled = true;
      submitBtn.textContent = emailMode === 'signup' ? 'Проверяем почту…' : 'Входим…';

      try {
        const chk = await runLiveEmailCheck(email);
        if (chk && chk.ok === false) {
          throw new Error(chk.error || 'Эта почта не подходит.');
        }

        if (emailMode === 'signup') {
          const { data, error } = await window.supabaseClient.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName || email.split('@')[0] } },
          });
          if (error) {
            if (/already registered|already exists/i.test(error.message || '')) {
              emailMode = 'login';
              syncEmailMode();
              throw new Error('Аккаунт с этой почтой уже есть — введите пароль для входа.');
            }
            throw error;
          }
          let session = data?.session || null;
          if (!session) {
            const signRes = await window.supabaseClient.auth.signInWithPassword({ email, password });
            session = signRes.data?.session || null;
          }
          if (!session) {
            throw new Error('Подтвердите регистрацию по ссылке из письма, затем войдите в аккаунт.');
          }
        } else {
          const { data, error } = await window.supabaseClient.auth.signInWithPassword({ email, password });
          if (error) {
            if (/invalid login credentials/i.test(error.message || '')) {
              throw new Error('Неверная почта или пароль.');
            }
            throw error;
          }
          if (!data?.session) throw new Error('Не удалось создать сессию входа.');
        }

        close();
        await postLoginFlow();
      } catch (e) {
        submitBtn.disabled = false;
        syncEmailMode();
        setErr(e.message || 'Не удалось выполнить вход.');
      }
    });
  }

  // ─── Обязательный экран проверки основной почты 6-значным кодом (Resend) ───
  function openEmailVerifyModal(opts) {
    const o = opts || {};
    const purpose = o.purpose === 'link_email' ? 'link_email' : 'verify_email';
    const mandatory = !!o.mandatory;
    const initialEmail = String(o.email || '').trim().toLowerCase();
    const onVerified = typeof o.onVerified === 'function' ? o.onVerified : function () {};

    closeModalById('iceEmailVerifyModal');

    let verificationId = '';
    let cooldown = 0;
    let cdTimer = null;

    const overlay = document.createElement('div');
    overlay.id = 'iceEmailVerifyModal';
    overlay.className = 'wa-overlay';
    overlay.innerHTML =
      '<div class="wa-card" role="dialog" aria-modal="true">' +
        '<div class="wa-head">' +
          '<div>' +
            '<h2 class="wa-title">' + (purpose === 'link_email' ? 'Привязка основной почты' : 'Подтвердите основную почту') + '</h2>' +
            '<p class="wa-sub">' + (o.bounced
              ? 'Прошлое письмо на вашу почту не дошло (ящик недоступен или переполнен). Укажите рабочую основную почту.'
              : 'Мы отправим 6-значный код с no-reply@icelogix.by, чтобы убедиться, что письма со статусами заказов и чеками точно доходят во «Входящие».') +
            '</p>' +
          '</div>' +
          (!mandatory
            ? '<button type="button" class="wa-close" id="waEvClose" aria-label="Закрыть"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>'
            : '') +
        '</div>' +

        '<div class="wa-stack">' +
          '<div>' +
            '<label class="rd-label" for="waEvEmail">Адрес основной почты</label>' +
            '<div class="rd-field"><input id="waEvEmail" type="email" value="' + esc(initialEmail) + '" placeholder="name@gmail.com"></div>' +
            '<div class="wa-field-hint" id="waEvHint">Временные почты не принимаются.</div>' +
          '</div>' +

          '<button type="button" class="rd-btn rd-btn-block" id="waEvSendBtn">Отправить 6-значный код</button>' +

          '<div id="waEvCodeBlock" style="display:none;" class="wa-stack">' +
            '<label class="rd-label" for="waEvCode">Код из письма</label>' +
            '<input id="waEvCode" class="wa-code-input" type="text" inputmode="numeric" maxlength="6" placeholder="000000" autocomplete="one-time-code">' +
            '<button type="button" class="rd-btn rd-btn-block" id="waEvVerifyBtn">Подтвердить почту</button>' +
          '</div>' +

          '<div class="wa-err" id="waEvErr"></div>' +
          (mandatory
            ? '<button type="button" class="rd-btn rd-btn-tonal rd-btn-block" id="waEvLogoutBtn">Выйти и выбрать другой способ</button>'
            : '') +
        '</div>' +
        '<p class="wa-note">Не нашли письмо? Проверьте папку «Спам» и отметьте no-reply@icelogix.by как важное.</p>' +
      '</div>';

    document.body.appendChild(overlay);

    const emailEl = overlay.querySelector('#waEvEmail');
    const hintEl = overlay.querySelector('#waEvHint');
    const sendBtn = overlay.querySelector('#waEvSendBtn');
    const codeBlock = overlay.querySelector('#waEvCodeBlock');
    const codeEl = overlay.querySelector('#waEvCode');
    const verifyBtn = overlay.querySelector('#waEvVerifyBtn');
    const errEl = overlay.querySelector('#waEvErr');

    const cleanup = () => { if (cdTimer) { clearInterval(cdTimer); cdTimer = null; } };
    const close = () => { cleanup(); overlay.remove(); };

    const closeBtn = overlay.querySelector('#waEvClose');
    if (closeBtn) closeBtn.addEventListener('click', close);

    const logoutBtn = overlay.querySelector('#waEvLogoutBtn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        close();
        try { localStorage.setItem('ice_logged_out', 'true'); localStorage.removeItem('ice_cached_user'); } catch (_) {}
        if (window.supabaseClient) await window.supabaseClient.auth.signOut();
        location.reload();
      });
    }

    const startCooldown = (sec) => {
      cooldown = sec;
      if (cdTimer) clearInterval(cdTimer);
      sendBtn.disabled = true;
      sendBtn.textContent = 'Отправить повторно через ' + cooldown + ' с';
      cdTimer = setInterval(() => {
        cooldown--;
        if (cooldown <= 0) {
          clearInterval(cdTimer);
          cdTimer = null;
          sendBtn.disabled = false;
          sendBtn.textContent = 'Отправить код повторно';
        } else {
          sendBtn.textContent = 'Отправить повторно через ' + cooldown + ' с';
        }
      }, 1000);
    };

    async function sendCode() {
      errEl.textContent = '';
      const targetEmail = emailEl.value.trim().toLowerCase();
      if (!targetEmail || !targetEmail.includes('@')) {
        errEl.textContent = 'Укажите корректный адрес почты.';
        return;
      }
      sendBtn.disabled = true;
      sendBtn.textContent = 'Отправляем письмо…';
      try {
        const res = await callApi('send-email-code', { email: targetEmail, purpose });
        if (!res.ok) {
          throw new Error(res.error || 'Не удалось отправить код');
        }
        verificationId = res.verification_id || '';
        hintEl.className = 'wa-field-hint is-ok';
        hintEl.textContent = 'Код отправлен на ' + res.email + '. Проверьте «Входящие».';
        codeBlock.style.display = 'flex';
        codeEl.focus();
        startCooldown(res.cooldown || 45);
      } catch (e) {
        sendBtn.disabled = false;
        sendBtn.textContent = 'Отправить 6-значный код';
        errEl.textContent = e.message || 'Ошибка отправки письма.';
      }
    }

    sendBtn.addEventListener('click', sendCode);

    verifyBtn.addEventListener('click', async () => {
      errEl.textContent = '';
      const code = (codeEl.value || '').replace(/\D/g, '');
      if (code.length !== 6) {
        errEl.textContent = 'Введите 6 цифр из письма.';
        return;
      }
      verifyBtn.disabled = true;
      verifyBtn.textContent = 'Проверяем код…';
      try {
        const res = await callApi('verify-email-code', {
          code,
          verification_id: verificationId,
          email: emailEl.value.trim().toLowerCase(),
        });
        if (!res.ok) throw new Error(res.error || 'Неверный код');
        close();
        if (typeof window.glassToast === 'function') window.glassToast('Почта ' + res.email + ' подтверждена', { kind: 'success' });
        await onVerified(res);
      } catch (e) {
        verifyBtn.disabled = false;
        verifyBtn.textContent = 'Подтвердить почту';
        errEl.textContent = e.message || 'Неверный код.';
      }
    });

    // Если почта уже заполнена (после Google OAuth / регистрации) и Resend настроен — сразу отправляем код
    if (mandatory && initialEmail && !o.bounced && o.resendAvailable !== false) {
      setTimeout(() => { if (document.getElementById('iceEmailVerifyModal')) sendCode(); }, 350);
    }
  }

  // ─── Привязка Telegram к существующему веб-аккаунту (из Настроек) ───
  function openLinkTelegramModal(opts) {
    const o = opts || {};
    const onLinked = typeof o.onLinked === 'function' ? o.onLinked : function () {};
    closeModalById('iceLinkTgModal');

    let pollTimer = null;
    const overlay = document.createElement('div');
    overlay.id = 'iceLinkTgModal';
    overlay.className = 'wa-overlay';
    overlay.innerHTML =
      '<div class="wa-card" role="dialog" aria-modal="true">' +
        '<div class="wa-head">' +
          '<div>' +
            '<h2 class="wa-title">Привязать Telegram</h2>' +
            '<p class="wa-sub">Получайте статусы заказов, фотоотчёты со склада и чеки прямо в бота @icelogix_app и заходите в Mini App в один клик.</p>' +
          '</div>' +
          '<button type="button" class="wa-close" id="waLtClose" aria-label="Закрыть"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>' +
        '</div>' +
        '<div class="wa-stack">' +
          '<button type="button" class="rd-btn rd-btn-block" id="waLtBotBtn">Привязать через Telegram-бота</button>' +
          '<div id="waLtStatus" class="wa-field-hint" style="text-align:center;"></div>' +
          '<div class="wa-divider">или через виджет на сайте</div>' +
          '<div class="wa-tg-box" id="waLtWidget"></div>' +
          '<div class="wa-err" id="waLtErr"></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(overlay);
    const cleanup = () => { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } };
    const close = () => { cleanup(); overlay.remove(); };
    overlay.querySelector('#waLtClose').addEventListener('click', close);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

    const errEl = overlay.querySelector('#waLtErr');
    const stEl = overlay.querySelector('#waLtStatus');
    const botBtn = overlay.querySelector('#waLtBotBtn');

    // Глобальный колбэк для Telegram Widget в режиме привязки
    window.onTelegramLinkAuth = async function (tgUser) {
      errEl.textContent = '';
      try {
        const res = await callApi('link-telegram', { widgetData: tgUser });
        if (!res.ok) throw new Error(res.error || 'Не удалось привязать Telegram');
        close();
        await fetchState(true);
        if (typeof window.glassToast === 'function') window.glassToast('Telegram успешно привязан', { kind: 'success' });
        await onLinked(res);
      } catch (e) {
        errEl.textContent = e.message || 'Ошибка привязки Telegram';
      }
    };

    const wrap = overlay.querySelector('#waLtWidget');
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://telegram.org/js/telegram-widget.js?22';
    script.setAttribute('data-telegram-login', BOT_USERNAME);
    script.setAttribute('data-size', 'large');
    script.setAttribute('data-radius', '12');
    script.setAttribute('data-onauth', 'onTelegramLinkAuth(user)');
    script.setAttribute('data-request-access', 'write');
    wrap.appendChild(script);

    botBtn.addEventListener('click', async () => {
      errEl.textContent = '';
      botBtn.disabled = true;
      botBtn.textContent = 'Готовим ссылку…';
      try {
        const res = await callApi('link-telegram-token-create', {});
        if (!res.ok || !res.bot_url) throw new Error(res.error || 'Не удалось создать ссылку');
        window.open(res.bot_url, '_blank', 'noopener,noreferrer');
        botBtn.disabled = false;
        botBtn.textContent = 'Открыть бота ещё раз';
        stEl.className = 'wa-field-hint is-ok';
        stEl.textContent = 'Нажмите «Start» в боте @icelogix_app — статус обновится автоматически…';

        if (pollTimer) clearInterval(pollTimer);
        let ticks = 0;
        pollTimer = setInterval(async () => {
          ticks++;
          if (ticks > 120 || !document.getElementById('iceLinkTgModal')) { cleanup(); return; }
          const st = await fetchState(true);
          if (st && st.telegram_linked) {
            close();
            if (typeof window.glassToast === 'function') window.glassToast('Telegram успешно привязан', { kind: 'success' });
            await onLinked(st);
          }
        }, 2500);
      } catch (e) {
        botBtn.disabled = false;
        botBtn.textContent = 'Привязать через Telegram-бота';
        errEl.textContent = e.message || 'Ошибка привязки';
      }
    });
  }

  // ─── Перехват Telegram Login Widget (вход) ───
  async function handleTelegramWidgetLogin(tgUser) {
    const errEl = document.getElementById('waTgErr') || document.getElementById('authErrorMsg');
    if (errEl) errEl.textContent = '';
    try {
      const res = await fetch(TG_AUTH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ widgetData: tgUser }),
      });
      const data = await res.json();
      if (!data.ok || !data.session) throw new Error(data.error || 'Ошибка входа через Telegram');
      await window.supabaseClient.auth.setSession({
        access_token: data.session.access_token,
        refresh_token: data.session.refresh_token,
      });
      closeModalById('iceWebAuthModal');
      await postLoginFlow();
    } catch (e) {
      if (errEl) {
        errEl.textContent = e.message || 'Ошибка Telegram Widget';
        errEl.classList.remove('hidden');
      } else if (window.tgUtil) {
        window.tgUtil.alert(e.message || 'Ошибка Telegram Widget');
      }
    }
  }

  function requireAuth(opts) {
    if (window.isRegistered) {
      if (opts && typeof opts.onSuccess === 'function') opts.onSuccess();
      return true;
    }
    openAuthModal(opts || {});
    return false;
  }

  // ─── Автопроверка после загрузки страницы на сайте (в т.ч. возврат после Google OAuth) ───
  async function bootWebAuthWatcher() {
    if (!window.isWebMode) return;
    // Ждём инициализации supabaseClient из app-core.js
    for (let i = 0; i < 60; i++) {
      if (window.supabaseClient) break;
      await new Promise((r) => setTimeout(r, 150));
    }
    if (!window.supabaseClient) return;

    // Переопределяем глобальный колбэк Telegram Widget
    window.onTelegramAuth = handleTelegramWidgetLogin;

    // Проверяем активную сессию на сайте (например, сразу после редиректа Google OAuth или обновления вкладки)
    try {
      const { data: { session } } = await window.supabaseClient.auth.getSession();
      if (session) {
        await postLoginFlow();
      }
    } catch (_) {}

    // Слушаем смену авторизации (Google OAuth hash/PKCE)
    try {
      window.supabaseClient.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' && session) {
          setTimeout(() => { postLoginFlow(); }, 250);
        }
      });
    } catch (_) {}
  }

  window.WebAuth = {
    state: null,
    callApi,
    fetchState,
    openAuthModal,
    openEmailVerifyModal,
    openLinkTelegramModal,
    requireAuth,
    postLoginFlow,
    syncHeaderAfterAuth,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(bootWebAuthWatcher, 300));
  } else {
    setTimeout(bootWebAuthWatcher, 300);
  }
})();
