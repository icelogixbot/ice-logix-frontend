// ============================================================
// ICE LOGIX · Встроенный ИИ-помощник в Mini App (Gemini API)
// Общая история с @icelogix_support_bot через Edge Function assistant-chat.
// Стили: .as-* в public/css/ice-screens.css и public/css/ice-light.css.
// ============================================================
(function () {
  'use strict';

  const ASSISTANT_URL = (window.ICELOGIX_FN_URL ? window.ICELOGIX_FN_URL('assistant-chat') : 'https://vrvwdagjpttvfvjanbwq.supabase.co/functions/v1/assistant-chat');
  const SUBSCREENS = new Set(['myOrders', 'marketplaces', 'faq', 'about', 'sizeGuides', 'productsCatalog']);

  const ACTION_ICONS = {
    calculator: 'calc',
    neworder: 'plus',
    marketplaces: 'store',
    myOrders: 'box',
    profile: 'user',
    finances: 'wallet',
    promo: 'gift',
    faq: 'help',
    legitcheck: 'shield',
    resale: 'tag',
    support: 'users',
  };

  const STARTERS = [
    {
      ico: 'truck',
      title: 'Сроки и тарифы',
      sub: 'Доставка из Китая в Беларусь',
      q: 'Сколько идёт доставка в Беларусь и от чего зависит цена?',
    },
    {
      ico: 'box',
      title: 'Где мой заказ',
      sub: 'Статус и этапы пути',
      q: 'Где сейчас мои заказы?',
    },
    {
      ico: 'card',
      title: 'Оплата и баланс',
      sub: 'ЕРИП, карты и комиссии',
      q: 'Как пополнить баланс и оплатить заказ?',
    },
    {
      ico: 'gift',
      title: 'Бонусы и скидки',
      sub: 'Кэшбэк и акции команды',
      q: 'Как работает ICE BONUS и промокоды?',
    },
  ];

  const state = {
    messages: [],
    activeTicket: null,
    orderContext: null,
    pendingQuery: '',
    loadingHistory: false,
    historyLoaded: false,
    sending: false,
    escalating: false,
  };

  let _kbCleanup = null;

  function U() {
    return window.UI;
  }

  function esc(s) {
    return U() ? U().esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function ico(name, size) {
    return U() ? U().icon(name, size || 20) : '';
  }

  function haptic(kind) {
    try { window.tgUtil && window.tgUtil.haptic(kind || 'light'); } catch (_) {}
  }

  function toast(msg, kind) {
    if (typeof window.glassToast === 'function') window.glassToast(msg, { kind: kind || 'info' });
  }

  function formatTime(ts) {
    if (!ts) return '';
    const d = new Date(ts > 1e12 ? ts : ts * 1000);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  }

  function formatDayLabel(ts) {
    if (!ts) return 'Сегодня';
    const d = new Date(ts > 1e12 ? ts : ts * 1000);
    if (isNaN(d.getTime())) return 'Сегодня';
    const now = new Date();
    const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    if (sameDay(d, now)) return 'Сегодня';
    const yest = new Date(now.getTime() - 86400000);
    if (sameDay(d, yest)) return 'Вчера';
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  }

  function formatReplyHtml(text) {
    let html = esc(String(text || '').trim());
    html = html.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    html = html.replace(/\*\*([\s\S]+?)\*\*/g, '<b>$1</b>');
    const sign = typeof window.bynSign === 'function' ? window.bynSign({ size: '0.84em' }) : 'Br';
    html = html.replace(/(\d)\s*Br\b/g, '$1\u2009' + sign).replace(/\bBr\b/g, sign);
    return html;
  }

  async function getAccessToken() {
    if (!window.supabaseClient) return null;
    try {
      const { data } = await window.supabaseClient.auth.getSession();
      return data?.session?.access_token || null;
    } catch (_) {
      return null;
    }
  }

  async function callAssistant(payload, timeoutMs) {
    const token = await getAccessToken();
    if (!token) {
      const err = new Error('Войдите в приложение, чтобы написать помощнику');
      err.code = 'NO_AUTH';
      throw err;
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs || 45000);
    try {
      const res = await fetch(ASSISTANT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      const json = await res.json().catch(() => ({ ok: false, error: 'Некорректный ответ сервера' }));
      if (!res.ok || json.ok === false) {
        throw new Error(json.error || `Помощник недоступен (${res.status})`);
      }
      return json;
    } catch (e) {
      if (e && e.name === 'AbortError') {
        throw new Error('Ответ занял слишком много времени. Попробуйте ещё раз или позовите оператора.');
      }
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }

  async function resolveOrderContext(orderId) {
    if (!orderId) return null;
    const rawId = String(orderId).trim();
    if (!rawId) return null;

    // 1. Быстрый поиск в кэше заказов пользователя
    try {
      const uid = window.userId;
      if (uid) {
        const cached = JSON.parse(localStorage.getItem('ice_cached_orders_' + uid) || '[]');
        const hit = Array.isArray(cached) && cached.find((o) => String(o.id) === rawId || String(o.public_number) === rawId);
        if (hit) {
          return {
            id: String(hit.id || rawId),
            number: hit.public_number || String(hit.id || rawId).slice(0, 8),
            title: (U() && U().orderTitle ? U().orderTitle(hit) : (hit.title || hit.product_name || 'Заказ')),
            statusText: (U() && U().orderStatus ? U().orderStatus(hit.status).text : ''),
          };
        }
      }
    } catch (_) {}

    // 2. Запрос к Supabase под сессией клиента (RLS)
    if (window.supabaseClient) {
      try {
        const { data } = await window.supabaseClient
          .from('orders')
          .select('id, public_number, title, product_name, status')
          .eq('id', rawId)
          .maybeSingle();
        if (data) {
          return {
            id: String(data.id),
            number: data.public_number || String(data.id).slice(0, 8),
            title: (U() && U().orderTitle ? U().orderTitle(data) : (data.title || data.product_name || 'Заказ')),
            statusText: (U() && U().orderStatus ? U().orderStatus(data.status).text : ''),
          };
        }
      } catch (_) {}
    }

    return {
      id: rawId,
      number: rawId.slice(0, 8),
      title: 'Вопрос по заказу',
      statusText: '',
    };
  }

  function renderOrderBanner() {
    const o = state.orderContext;
    if (!o) return '';
    const sub = [o.title, o.statusText].filter(Boolean).join(' — ');
    return `
      <div class="as-banner" id="asOrderBanner">
        <span class="as-banner-ico">${ico('box', 19)}</span>
        <div class="as-banner-body">
          <div class="as-banner-t">Заказ № ${esc(o.number)}</div>
          ${sub ? `<div class="as-banner-s">${esc(sub)}</div>` : ''}
        </div>
        <button type="button" class="as-banner-x" id="asClearOrderBtn" aria-label="Убрать заказ из контекста">${ico('x', 18)}</button>
      </div>
    `;
  }

  function renderTicketBanner() {
    const t = state.activeTicket;
    if (!t) return '';
    const sub = t.isWorkTime === false
      ? `Ответим в рабочие часы (${window.SUPPORT_HOURS_SHORT || '10:00–22:00'})`
      : 'Специалист команды уже получил резюме диалога';
    return `
      <div class="as-banner as-banner-ticket" id="asTicketBanner">
        <span class="as-banner-ico ok">${ico('checkCircle', 19)}</span>
        <div class="as-banner-body">
          <div class="as-banner-t">Обращение № ${esc(t.number)} открыто</div>
          <div class="as-banner-s">${esc(sub)}</div>
        </div>
        <button type="button" class="as-banner-cta" id="asOpenBotBtn"><span>В Telegram</span>${ico('external', 15)}</button>
      </div>
    `;
  }

  function renderHead(isChat) {
    return `
      <div class="as-head">
        <button type="button" class="rd-back" id="asBackBtn" aria-label="Назад">${ico('chevL', 22)}</button>
        <div class="rd-head-txt">
          <h1 class="rd-head-title">Помощник</h1>
          <p class="rd-head-sub">${state.sending ? 'Печатает...' : (isChat ? 'В сети' : 'Отвечает сразу')}</p>
        </div>
        ${isChat ? `
          <div class="as-head-actions">
            <button type="button" class="as-head-op" id="asOpBtn" ${state.escalating ? 'disabled' : ''}>${ico('users', 17)}<span>Оператор</span></button>
            <button type="button" class="as-head-btn" id="asClearBtn" aria-label="Новый диалог" title="Новый диалог">${ico('refresh', 19)}</button>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderWelcomeBody() {
    const hours = window.SUPPORT_HOURS || 'каждый день с 10:00 до 22:00';
    return `
      ${renderOrderBanner()}
      ${renderTicketBanner()}
      <div class="as-hero">
        <div class="as-hero-top">
          <span class="as-hero-ico">${ico('snow', 22)}</span>
          <h2 class="as-hero-title">Чем помочь сегодня?</h2>
        </div>
        <p class="as-hero-sub">Подскажем по доставке, площадкам, заказам и ICE BONUS. Оператор на связи ${esc(hours)}.</p>
      </div>

      <div class="as-starters">
        ${STARTERS.map((s) => `
          <button type="button" class="as-starter" data-q="${esc(s.q)}">
            <span class="as-starter-ico">${ico(s.ico, 20)}</span>
            <span>
              <span class="as-starter-t">${esc(s.title)}</span>
              <span class="as-starter-s">${esc(s.sub)}</span>
            </span>
          </button>
        `).join('')}
      </div>

      <div class="rd-card rd-list">
        <div class="rd-row" role="button" tabindex="0" id="asWelcomeHumanRow">
          <span class="rd-ico">${ico('users', 20)}</span>
          <span class="rd-row-body">
            <span class="rd-row-title">Позвать оператора</span>
            <span class="rd-row-text">Если вопрос личный или нужна помощь по конкретной оплате</span>
          </span>
          ${ico('chevR', 20, { cls: 'rd-chev' })}
        </div>
      </div>
    `;
  }

  function renderThreadBody() {
    let lastDay = '';
    const lastIdx = state.messages.length - 1;
    const chunks = state.messages.map((m, idx) => {
      const day = formatDayLabel(m.created_at);
      const dayHtml = day && day !== lastDay ? `<div class="as-day">${esc(day)}</div>` : '';
      lastDay = day;
      const time = formatTime(m.created_at);

      if (m.role === 'user') {
        return `${dayHtml}
          <div class="as-msg me">
            <div class="as-col">
              <div class="as-bubble">${esc(m.text)}</div>
              ${time ? `<span class="as-time">${esc(time)}</span>` : ''}
            </div>
          </div>`;
      }

      if (m.pending) {
        return `${dayHtml}
          <div class="as-msg bot" id="asPendingMsg">
            <span class="as-ava">${ico('snow', 16)}</span>
            <div class="as-col">
              <div class="as-bubble"><span class="as-typing" aria-label="Помощник печатает"><i></i><i></i><i></i></span></div>
            </div>
          </div>`;
      }

      const meta = m.meta || {};
      const actions = Array.isArray(meta.actions) ? meta.actions.slice(0, 2) : [];
      const actsHtml = actions.length
        ? `<div class="as-acts">${actions.map((a, aIdx) => {
            const tab = String(a.tab || '');
            const primary = tab === 'support' || aIdx === 0;
            const iconName = ACTION_ICONS[tab] || 'arrowR';
            return `<button type="button" class="as-act${primary ? ' primary' : ''}" data-tab="${esc(tab)}">${ico(iconName, 16)}<span>${esc(a.label || 'Открыть')}</span></button>`;
          }).join('')}</div>`
        : '';

      // Быстрые уточнения показываем только у последнего сообщения ассистента
      const qrs = idx === lastIdx && Array.isArray(meta.quick_replies) ? meta.quick_replies.slice(0, 3) : [];
      const qrsHtml = qrs.length
        ? `<div class="as-qrs">${qrs.map((q) => `<button type="button" class="as-qr" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>`
        : '';

      return `${dayHtml}
        <div class="as-msg bot">
          <span class="as-ava">${ico('snow', 16)}</span>
          <div class="as-col">
            <div class="as-bubble">${formatReplyHtml(m.text)}</div>
            ${actsHtml}
            ${time ? `<span class="as-time">${esc(time)}</span>` : ''}
          </div>
        </div>
        ${qrsHtml}`;
    }).join('');

    return `
      ${renderOrderBanner()}
      ${renderTicketBanner()}
      <div class="as-thread" id="asThread">${chunks}</div>
    `;
  }

  function renderInner() {
    const isChat = state.messages.length > 0;
    return `
      ${renderHead(isChat)}
      ${isChat ? renderThreadBody() : renderWelcomeBody()}
    `;
  }

  function updateScreenDom(scrollToBottom) {
    const screen = document.getElementById('asScreen');
    if (!screen) return;
    screen.innerHTML = renderInner();
    bindScreenEvents(screen);
    syncComposerState();
    if (scrollToBottom) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
      });
    }
  }

  function syncComposerState() {
    const input = document.getElementById('asInput');
    const sendBtn = document.getElementById('asSend');
    if (!input || !sendBtn) return;
    const hasText = Boolean(input.value.trim());
    sendBtn.disabled = state.sending || !hasText;
  }

  function unmountAiAssistantDock() {
    const old = document.getElementById('asDockPortal');
    if (old) old.remove();
    document.body.classList.remove('as-kb');
    if (typeof _kbCleanup === 'function') {
      try { _kbCleanup(); } catch (_) {}
      _kbCleanup = null;
    }
  }

  function mountAiAssistantDock() {
    unmountAiAssistantDock();
    const portal = document.createElement('div');
    portal.id = 'asDockPortal';
    portal.innerHTML = `
      <div class="as-bottom-fade" aria-hidden="true"></div>
      <form class="as-composer" id="asForm" autocomplete="off">
        <textarea id="asInput" rows="1" placeholder="Напишите вопрос..." aria-label="Сообщение помощнику" maxlength="1000"></textarea>
        <button type="submit" class="as-send" id="asSend" aria-label="Отправить" disabled>${ico('arrowUp', 20)}</button>
      </form>
    `;
    document.body.appendChild(portal);

    const form = portal.querySelector('#asForm');
    const input = portal.querySelector('#asInput');

    const autoGrow = () => {
      input.style.height = 'auto';
      input.style.height = Math.min(112, input.scrollHeight) + 'px';
      syncComposerState();
    };

    input.addEventListener('input', autoGrow);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (input.value.trim() && !state.sending) {
          sendMessage(input.value);
        }
      }
    });

    // Подстраиваемся под экранную клавиатуру на мобильных
    const baseHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const onFocus = () => {
      document.body.classList.add('as-kb');
      setTimeout(() => {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
      }, 220);
    };
    const onBlur = () => {
      setTimeout(() => {
        if (document.activeElement !== input) document.body.classList.remove('as-kb');
      }, 120);
    };
    const onViewportResize = () => {
      if (!window.visualViewport) return;
      const kbOpen = window.visualViewport.height < baseHeight - 130;
      document.body.classList.toggle('as-kb', kbOpen || document.activeElement === input);
    };
    input.addEventListener('focus', onFocus);
    input.addEventListener('blur', onBlur);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', onViewportResize);
      _kbCleanup = () => window.visualViewport.removeEventListener('resize', onViewportResize);
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!state.sending && input.value.trim()) {
        sendMessage(input.value);
      }
    });

    syncComposerState();
  }

  function handleActionTab(tab) {
    haptic('light');
    if (!tab) return;
    if (tab === 'support') {
      escalateToOperator();
      return;
    }
    if (SUBSCREENS.has(tab)) {
      if (typeof window.switchTab === 'function') {
        const base = (typeof currentTab !== 'undefined' && currentTab) ? currentTab : 'profile';
        window.switchTab(base, tab);
      }
      return;
    }
    if (typeof window.switchTab === 'function') {
      window.switchTab(tab);
    }
  }

  async function escalateToOperator(reasonText) {
    if (state.escalating) return;
    haptic('medium');

    const token = await getAccessToken();
    if (!token) {
      if (typeof window.openSupport === 'function') {
        window.openSupport({ forceBot: true, orderId: state.orderContext?.id || null });
      }
      return;
    }

    state.escalating = true;
    updateScreenDom(false);

    const lastUserMsg = [...state.messages].reverse().find((m) => m.role === 'user');
    const reason = (reasonText || lastUserMsg?.text || '').slice(0, 350);

    try {
      const res = await callAssistant({
        action: 'escalate',
        reason,
        order_id: state.orderContext?.id || undefined,
      }, 22000);

      if (res.ticket) {
        state.activeTicket = {
          id: res.ticket.id,
          number: res.ticket.number,
          status: res.ticket.status,
          botUrl: res.bot_url || '',
          isWorkTime: res.is_work_time,
        };
        const workHint = res.is_work_time === false
          ? `Сейчас нерабочее время — оператор ответит с 10:00 (${res.work_hours || '10:00–22:00'}).`
          : 'Специалист команды уже видит краткую суть диалога и скоро ответит в боте поддержки.';
        state.messages.push({
          role: 'assistant',
          text: `Мы передали ваш вопрос специалисту — обращение № ${res.ticket.number}. ${workHint}`,
          created_at: Date.now() / 1000,
          meta: { actions: [] },
        });
        toast(`Обращение № ${res.ticket.number} создано`, 'success');
      }
    } catch (e) {
      toast(e.message || 'Открываем чат поддержки в Telegram', 'warning');
      if (typeof window.openSupport === 'function') {
        window.openSupport({ forceBot: true, orderId: state.orderContext?.id || null });
      }
    } finally {
      state.escalating = false;
      updateScreenDom(true);
    }
  }

  async function clearDialog() {
    if (state.sending) return;
    haptic('light');
    state.messages = [];
    updateScreenDom(false);
    try {
      await callAssistant({ action: 'clear' }, 10000);
      toast('Диалог очищен', 'info');
    } catch (_) {
      // Локально уже очищено
    }
  }

  async function sendMessage(rawText) {
    const text = String(rawText || '').trim().slice(0, 1000);
    if (!text || state.sending) return;

    haptic('light');
    const input = document.getElementById('asInput');
    if (input) {
      input.value = '';
      input.style.height = 'auto';
    }

    const nowSec = Date.now() / 1000;
    state.messages.push({ role: 'user', text, created_at: nowSec });
    state.messages.push({ role: 'assistant', pending: true, created_at: nowSec });
    state.sending = true;
    updateScreenDom(true);

    try {
      const res = await callAssistant({
        action: 'chat',
        query: text,
        channel: 'miniapp',
        order_id: state.orderContext?.id || undefined,
      }, 45000);

      // Заменяем индикатор набора на готовый ответ
      const pendingIdx = state.messages.findIndex((m) => m.pending);
      const replyObj = {
        role: 'assistant',
        text: String(res.reply || res.answer || 'Уточните, пожалуйста, вопрос чуть подробнее.'),
        created_at: Date.now() / 1000,
        meta: {
          quick_replies: Array.isArray(res.quick_replies) ? res.quick_replies : [],
          actions: Array.isArray(res.actions) ? res.actions : [],
          escalate: Boolean(res.escalate),
          category: res.category || 'none',
        },
      };
      if (pendingIdx >= 0) state.messages[pendingIdx] = replyObj;
      else state.messages.push(replyObj);

      if (res.has_active_ticket && res.active_ticket_number && !state.activeTicket) {
        state.activeTicket = { number: res.active_ticket_number, status: 'open' };
      }
    } catch (e) {
      const pendingIdx = state.messages.findIndex((m) => m.pending);
      const errReply = {
        role: 'assistant',
        text: e.message || 'Помощник сейчас не отвечает. Вы можете позвать оператора — мы поможем.',
        created_at: Date.now() / 1000,
        meta: {
          actions: [{ tab: 'support', label: 'Позвать оператора' }],
          quick_replies: [],
        },
      };
      if (pendingIdx >= 0) state.messages[pendingIdx] = errReply;
      else state.messages.push(errReply);
    } finally {
      state.sending = false;
      updateScreenDom(true);
    }
  }

  async function loadHistory() {
    if (state.loadingHistory) return;
    const token = await getAccessToken();
    if (!token) {
      state.historyLoaded = true;
      return;
    }
    state.loadingHistory = true;
    try {
      const res = await callAssistant({ action: 'history', limit: 30 }, 15000);
      if (Array.isArray(res.messages)) {
        // Не затираем активную отправку, если клиент уже успел написать
        if (!state.sending) {
          state.messages = res.messages;
        }
      }
      if (res.active_ticket && res.active_ticket.number) {
        state.activeTicket = {
          id: res.active_ticket.id,
          number: res.active_ticket.number,
          status: res.active_ticket.status,
          subject: res.active_ticket.subject || '',
        };
      } else if (!state.escalating) {
        state.activeTicket = null;
      }
      state.historyLoaded = true;
      updateScreenDom(state.messages.length > 0);
    } catch (_) {
      state.historyLoaded = true;
    } finally {
      state.loadingHistory = false;
    }
  }

  function bindScreenEvents(root) {
    const backBtn = root.querySelector('#asBackBtn');
    if (backBtn) {
      backBtn.onclick = () => {
        haptic('light');
        if (typeof window.goBackGlobal === 'function') window.goBackGlobal();
      };
    }

    const opBtn = root.querySelector('#asOpBtn');
    if (opBtn) opBtn.onclick = () => escalateToOperator();

    const welcomeHuman = root.querySelector('#asWelcomeHumanRow');
    if (welcomeHuman) {
      welcomeHuman.onclick = () => escalateToOperator();
      welcomeHuman.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          escalateToOperator();
        }
      };
    }

    const clearBtn = root.querySelector('#asClearBtn');
    if (clearBtn) clearBtn.onclick = () => clearDialog();

    const clearOrderBtn = root.querySelector('#asClearOrderBtn');
    if (clearOrderBtn) {
      clearOrderBtn.onclick = () => {
        haptic('light');
        state.orderContext = null;
        updateScreenDom(false);
      };
    }

    const openBotBtn = root.querySelector('#asOpenBotBtn');
    if (openBotBtn) {
      openBotBtn.onclick = () => {
        haptic('light');
        if (typeof window.openSupport === 'function') {
          window.openSupport({ forceBot: true, orderId: state.orderContext?.id || null });
        }
      };
    }

    root.querySelectorAll('.as-starter, .as-qr').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.q;
        if (q) sendMessage(q);
      });
    });

    root.querySelectorAll('.as-act').forEach((btn) => {
      btn.addEventListener('click', () => handleActionTab(btn.dataset.tab));
    });
  }

  async function renderAiAssistant() {
    return `<div class="rd-screen as-screen" id="asScreen">${renderInner()}</div>`;
  }

  function attachAiAssistantHandlers() {
    const screen = document.getElementById('asScreen');
    if (!screen) return;
    bindScreenEvents(screen);
    mountAiAssistantDock();

    loadHistory().then(() => {
      if (state.pendingQuery) {
        const q = state.pendingQuery;
        state.pendingQuery = '';
        sendMessage(q);
      }
    });
  }

  async function openAiAssistant(opts) {
    const o = opts || {};
    if (o.orderId) {
      state.orderContext = await resolveOrderContext(o.orderId);
    } else if (o.clearOrder) {
      state.orderContext = null;
    }
    if (o.query) {
      state.pendingQuery = String(o.query).trim().slice(0, 1000);
    }

    const activeSub = (typeof currentSubScreen !== 'undefined') ? currentSubScreen : null;
    if (activeSub === 'aiAssistant' && typeof window.renderCurrentScreen === 'function') {
      updateScreenDom(state.messages.length > 0);
      if (state.pendingQuery) {
        const q = state.pendingQuery;
        state.pendingQuery = '';
        sendMessage(q);
      }
      return;
    }

    if (typeof window.switchTab === 'function') {
      const baseTab = (typeof currentTab !== 'undefined' && currentTab) ? currentTab : 'profile';
      window.switchTab(baseTab, 'aiAssistant');
    }
  }

  window.renderAiAssistant = renderAiAssistant;
  window.attachAiAssistantHandlers = attachAiAssistantHandlers;
  window.openAiAssistant = openAiAssistant;
  window.unmountAiAssistantDock = unmountAiAssistantDock;
})();
