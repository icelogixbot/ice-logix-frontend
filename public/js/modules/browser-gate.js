// ============================================================
// ICE LOGIX: Environment Detector (Telegram Mini App vs Web)
// Открывает полноценный адаптивный сайт в браузере (is-web-mode)
// и сохраняет нативное поведение внутри Telegram Mini App.
// ============================================================

(function () {
  'use strict';

  function isTelegramContext() {
    try {
      const params = new URLSearchParams(window.location.search);

      // Явный форс веб-режима для тестирования (?web=1)
      if (params.get('web') === '1') {
        return false;
      }

      // 1. Внутри Telegram всегда есть подписанный initData
      const tgInitData = window.Telegram?.WebApp?.initData;
      if (typeof tgInitData === 'string' && tgInitData.length > 0) {
        return true;
      }

      // 2. Хэш-параметры запуска Telegram WebApp
      const hash = window.location.hash || '';
      if (hash.includes('tgWebAppData=') || hash.includes('tgWebAppPlatform=')) {
        return true;
      }

      // 3. Прямой startapp-параметр из Telegram
      if (params.has('tgWebAppStartParam')) {
        return true;
      }

      return false;
    } catch (e) {
      console.warn('[ICE LOGIX Env] Context check fallback:', e);
      return false;
    }
  }

  const isTelegram = isTelegramContext();
  window.isTelegramEnvironment = isTelegram;
  window.isWebMode = !isTelegram;

  if (!isTelegram) {
    // Включаем полноценный адаптивный веб-режим (без заглушки is-browser-gate)
    document.documentElement.classList.remove('is-browser-gate');
    document.documentElement.classList.add('is-web-mode');

    const applyBodyWebClass = function () {
      if (document.body) {
        document.body.classList.remove('is-browser-gate', 'tg-native-back');
        document.body.classList.add('is-web-mode');
      }
      // На сайте сразу переходим к интерфейсу без долгой мобильной заставки
      if (typeof window.dismissSplashScreen === 'function') {
        window.dismissSplashScreen(true);
      }
    };

    if (document.body) {
      applyBodyWebClass();
    } else {
      document.addEventListener('DOMContentLoaded', applyBodyWebClass);
    }

    // Сохраняем входящие реферальные/диплинк-параметры для дальнейшей регистрации на сайте
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const refParam = urlParams.get('ref') || urlParams.get('start') || urlParams.get('startapp') || '';
      if (refParam) {
        sessionStorage.setItem('ice_start_param', refParam);
      }
    } catch (_) {}

    // Безопасный фоллбек для Telegram.WebApp в обычном браузере
    try {
      window.Telegram = window.Telegram || {};
      const existing = window.Telegram.WebApp || {};
      if (!existing.openTelegramLink) {
        existing.openTelegramLink = function (url) {
          if (url) window.open(String(url), '_blank', 'noopener,noreferrer');
        };
      }
      if (!existing.openLink) {
        existing.openLink = function (url) {
          if (url) window.open(String(url), '_blank', 'noopener,noreferrer');
        };
      }
      window.Telegram.WebApp = existing;
    } catch (_) {}
  }
})();
