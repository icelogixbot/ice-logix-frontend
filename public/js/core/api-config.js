// ============================================================
// ICE LOGIX: Единая точка конфигурации API (Supabase <-> свой VPS)
// - По умолчанию работает боевой Supabase (DEFAULT_TARGET = 'supabase').
// - Для параллельного теста Этапа 4 без затрагивания пользователей:
//     открыть сайт с параметром ?api=vps&api_key=<PUBLIC_ANON_KEY>
//     (или просто ?api=vps после прописывания VPS_ANON_KEY ниже).
// - Вернуться на Supabase: ?api=supabase
// - Безопасность: разрешены ТОЛЬКО фиксированные профили ('supabase' | 'vps'),
//   произвольные URL из адресной строки не принимаются (защита от подмены API).
// - Боевое переключение (Этап 5): поменять DEFAULT_TARGET на 'vps' + VPS_ANON_KEY.
// ============================================================
(function () {
  'use strict';

  const DEFAULT_TARGET = 'vps';
  const SUPABASE_URL = 'https://vrvwdagjpttvfvjanbwq.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_Lg_XPmJiyjEfJ3HBZdridA_y6oozpr3';

  const VPS_URL = 'https://api.icelogix.by';
  // Публичный ANON_KEY собственного VPS API (из .local_vps_secrets/public_client_keys.json)
  const VPS_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjIxMTMzMDY1MTYsImlhdCI6MTc5Nzk0NjUxNiwiaXNzIjoiaWNlbG9naXgtYXBpIiwicm9sZSI6ImFub24ifQ._e-VzrMXdpMUTOtjZYmsA5u2LaFeq7Gps9fCrpnIZPI';

  const LS_TARGET = 'ice_api_target';
  const LS_VPS_KEY = 'ice_vps_anon_key';
  const JWT_RE = /^[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}$/;

  let target = DEFAULT_TARGET;
  let storedVpsKey = '';

  try {
    const saved = localStorage.getItem(LS_TARGET);
    if (saved === 'vps' || saved === 'supabase') target = saved;
    const savedKey = localStorage.getItem(LS_VPS_KEY) || '';
    if (JWT_RE.test(savedKey)) storedVpsKey = savedKey;
  } catch (_) {}

  try {
    const params = new URLSearchParams(window.location.search || '');
    const qApi = (params.get('api') || '').trim().toLowerCase();
    const qKey = (params.get('api_key') || '').trim();
    let changedUrl = false;

    if (qKey && JWT_RE.test(qKey)) {
      storedVpsKey = qKey;
      try { localStorage.setItem(LS_VPS_KEY, qKey); } catch (_) {}
      params.delete('api_key');
      changedUrl = true;
    }

    if (qApi === 'vps') {
      target = 'vps';
      try { localStorage.setItem(LS_TARGET, 'vps'); } catch (_) {}
      params.delete('api');
      changedUrl = true;
    } else if (qApi === 'supabase' || qApi === 'reset') {
      target = DEFAULT_TARGET;
      try {
        localStorage.removeItem(LS_TARGET);
        if (qApi === 'reset') localStorage.removeItem(LS_VPS_KEY);
      } catch (_) {}
      params.delete('api');
      changedUrl = true;
    }

    if (changedUrl && window.history && typeof window.history.replaceState === 'function') {
      const qs = params.toString();
      const cleanUrl = window.location.pathname + (qs ? '?' + qs : '') + (window.location.hash || '');
      window.history.replaceState(null, '', cleanUrl);
    }
  } catch (_) {}

  const effectiveVpsKey = VPS_ANON_KEY || storedVpsKey;
  // Защита: если выбран тестовый режим VPS, но публичный ANON_KEY не задан — безопасно откатываемся на Supabase
  if (target === 'vps' && !effectiveVpsKey) {
    console.warn('[ICE API] Тестовый режим VPS пропущен: не передан публичный ANON_KEY (?api=vps&api_key=...).');
    target = 'supabase';
  }

  const activeUrl = (target === 'vps' ? VPS_URL : SUPABASE_URL).replace(/\/+$/, '');
  const activeKey = target === 'vps' ? effectiveVpsKey : SUPABASE_ANON_KEY;

  window.ICELOGIX_API_TARGET = target;
  window.ICELOGIX_API_URL = activeUrl;
  window.ICELOGIX_API_KEY = activeKey;
  window.ICELOGIX_FN_URL = function (name) {
    return activeUrl + '/functions/v1/' + String(name || '').replace(/^\/+/, '');
  };
  window.ICELOGIX_STORAGE_URL = function (bucket, path) {
    return activeUrl + '/storage/v1/object/public/' + String(bucket || '').replace(/^\/+/, '') + '/' + String(path || '').replace(/^\/+/, '');
  };

  if (target !== DEFAULT_TARGET) {
    console.info('[ICE API] Активен тестовый бэкенд:', target, '->', activeUrl, '(сброс: ?api=supabase)');
  }
})();
