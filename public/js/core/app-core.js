// ============================================================
// ICE LOGIX Engine: Core & Global State
// ============================================================
// Глобальный перехват необработанных ошибок: только запись в консоль, пользователю ничего не показываем
window.addEventListener('unhandledrejection', (ev) => { console.error('[ICE] unhandledrejection', ev && ev.reason); });
window.addEventListener('error', (ev) => { console.error('[ICE] error', ev && (ev.error || ev.message)); });
    if (localStorage.getItem('theme') === 'light') {
      document.documentElement.classList.add('light-theme');
    }

    // Системная шапка и фон Telegram (и theme-color браузера) в цвет фона текущей темы.
    // Цвет берём из --rd-bg: чёрный в тёмной теме, светлый в светлой.
    function syncThemeChrome() {
      const color = getComputedStyle(document.documentElement).getPropertyValue('--rd-bg').trim() || '#000000';
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', color);
      const tg = window.Telegram?.WebApp;
      if (!tg) return;
      // Шапка Telegram всегда чёрная, как верхнее и нижнее меню приложения
      try { tg.setHeaderColor?.(color); } catch {}
      try { tg.setBackgroundColor?.(color); } catch {}
      try { tg.setBottomBarColor?.(color); } catch {}
    }
    window.syncThemeChrome = syncThemeChrome;

    const i18n = {
      ru: {
        tab_home: 'Главная',
        tab_calc: 'Расчёт',
        tab_order: 'Заказ',
        tab_catalogs: 'Каталоги',
        tab_profile: 'Профиль',
        quick_actions: 'Быстрые действия',
        my_orders: 'Мои заказы',
        my_orders_sub: 'История покупок',
        favorites: 'Избранное',
        favorites_sub: 'Сохранённое',
        cart: 'Корзина',
        cart_sub: 'Товары к заказу',
        history: 'История',
        history_sub: 'Транзакции и заказы',
        other: 'Другое',
        my_data: 'Мои данные',
        my_data_sub: 'ФИО, телефон, паспорт и замеры',
        dropshipper_cabinet: 'Кабинет дропшиппера',
        dropshipper_cabinet_sub: 'Управление магазином',
        earn_with_us: 'Зарабатывай с нами',
        earn_with_us_sub: 'Стань партнёром ICE LOGIX',
        settings_title: 'Настройки',
        settings_save: 'Сохранить',
        settings_cancel: 'Отмена',
        settings_lang: 'Язык',
        settings_theme: 'Тема',
        settings_notifications: 'Уведомления',
        settings_security: 'Безопасность'
      },
      be: {
        tab_home: 'Галоўная',
        tab_calc: 'Разлік',
        tab_order: 'Заказ',
        tab_catalogs: 'Каталогі',
        tab_profile: 'Профіль',
        quick_actions: 'Хуткія дзеянні',
        my_orders: 'Мае заказы',
        my_orders_sub: 'Гісторыя пакупак',
        favorites: 'Обранае',
        favorites_sub: 'Захаванае',
        cart: 'Кошык',
        cart_sub: 'Тавары да заказу',
        history: 'Гісторыя',
        history_sub: 'Транзакцыі і заказы',
        other: 'Іншае',
        my_data: 'Мае дадзеныя',
        my_data_sub: 'ФІА, тэлефон, пашпарт і замеры',
        dropshipper_cabinet: 'Кабінет дропшыпера',
        dropshipper_cabinet_sub: 'Кіраванне крамай',
        earn_with_us: 'Зарабляй з намі',
        earn_with_us_sub: 'Стань партнёрам ICE LOGIX',
        settings_title: 'Налады',
        settings_save: 'Захаваць',
        settings_cancel: 'Адмена',
        settings_lang: 'Мова',
        settings_theme: 'Тэма',
        settings_notifications: 'Апавяшчэнні',
        settings_security: 'Бяспека'
      },
      en: {
        tab_home: 'Home',
        tab_calc: 'Estimate',
        tab_order: 'Order',
        tab_catalogs: 'Catalogs',
        tab_profile: 'Profile',
        quick_actions: 'Quick Actions',
        my_orders: 'My Orders',
        my_orders_sub: 'Purchase history',
        favorites: 'Favorites',
        favorites_sub: 'Saved items',
        cart: 'Cart',
        cart_sub: 'Items to order',
        history: 'History',
        history_sub: 'Transactions & orders',
        other: 'Other',
        my_data: 'My Info',
        my_data_sub: 'Name, phone, passport & size',
        dropshipper_cabinet: 'Dropshipper Cabinet',
        dropshipper_cabinet_sub: 'Store management',
        earn_with_us: 'Earn with us',
        earn_with_us_sub: 'Become an ICE LOGIX partner',
        settings_title: 'Settings',
        settings_save: 'Save',
        settings_cancel: 'Cancel',
        settings_lang: 'Language',
        settings_theme: 'Theme',
        settings_notifications: 'Notifications',
        settings_security: 'Security'
      }
    };

    function t(key, fallback = '') {
      const lang = localStorage.getItem('lang') || 'ru';
      return i18n[lang]?.[key] || fallback || key;
    }

    let _googleTranslateInitStarted = false;
    let _googleTranslateLoaded = false;

    function setGoogleTranslateLanguage(langCode) {
      const combo = document.querySelector('.goog-te-combo');
      if (combo) {
        const val = langCode === 'ru' ? '' : langCode;
        if (combo.value !== val) {
          combo.value = val;
          combo.dispatchEvent(new Event('change'));
        }
      } else {
        setTimeout(() => setGoogleTranslateLanguage(langCode), 300);
      }
    }

    function initGoogleTranslateWidget() {
      if (_googleTranslateInitStarted) return;
      _googleTranslateInitStarted = true;

      const container = document.createElement('div');
      container.id = 'google_translate_element';
      container.style.display = 'none';
      document.body.appendChild(container);

      window.googleTranslateElementInit = function() {
        new google.translate.TranslateElement({
          pageLanguage: 'ru',
          includedLanguages: 'ru,en,be',
          layout: google.translate.TranslateElement.InlineLayout.SIMPLE,
          autoDisplay: false
        }, 'google_translate_element');
        _googleTranslateLoaded = true;
        
        const savedLang = localStorage.getItem('lang') || 'ru';
        if (savedLang !== 'ru') {
          setTimeout(() => {
            setGoogleTranslateLanguage(savedLang);
          }, 500);
        }
      };

      const script = document.createElement('script');
      script.id = 'google-translate-script';
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      document.head.appendChild(script);

      const style = document.createElement('style');
      style.id = 'google-translate-styles';
      style.innerHTML = `
        iframe.skiptranslate,
        iframe[class*="skiptranslate"],
        .goog-logo-link,
        .goog-te-gadget span,
        .goog-te-banner-frame,
        #goog-gt-tt,
        .goog-te-balloon-frame {
          display: none !important;
          visibility: hidden !important;
        }
        body {
          top: 0px !important;
        }
      `;
      document.head.appendChild(style);
    }

    function applyLanguage(lang) {
      localStorage.setItem('lang', lang);
      const tabLabels = {
        home: t('tab_home', 'Главная'),
        catalogs: t('tab_catalogs', 'Каталог'),
        calculator: t('tab_calc', 'Расчёт'),
        cart: t('tab_cart', 'Корзина'),
        profile: t('tab_profile', 'Профиль')
      };
      document.querySelectorAll('#tabBar .tab-item').forEach(item => {
        const tabName = item.dataset.tab;
        const labelSpan = item.querySelector('.tab-label');
        if (labelSpan && tabLabels[tabName]) {
          labelSpan.textContent = tabLabels[tabName];
        }
      });
      if (window._appReady && currentTab && typeof renderCurrentScreen === 'function') {
        renderCurrentScreen();
      }
      // Translate the freshly rendered UI (and keep doing so for late async content)
      _setupTranslationObserver();
      if (lang !== 'ru') {
        requestAnimationFrame(() => translateDOM(document.body));
      }
      
      // Load and trigger Google Translate widget for dynamic content
      initGoogleTranslateWidget();
      setGoogleTranslateLanguage(lang);
    }

    // ============================================================
    // Runtime UI translation layer (RU source -> BE / EN)
    // The whole app is authored in Russian. Instead of wrapping every
    // hardcoded string, we translate the rendered DOM in place using the
    // dictionary below, and re-run on every render/modal via a MutationObserver.
    // Switching back to RU simply re-renders the (Russian) source.
    // ============================================================
    // UI_DICT is loaded from /js/ui-dict.js
    const UI_DICT = window.UI_DICT || {};

    function _translateString(s, lang) {
      const dict = UI_DICT[lang];
      if (!dict || !s) return null;
      const key = s.trim();
      if (!key) return null;
      const val = dict[key];
      if (val === undefined) return null;
      const lead = s.slice(0, s.length - s.trimStart().length);
      const trail = s.slice(s.trimEnd().length);
      return lead + val + trail;
    }

    function translateDOM(root) {
      const lang = localStorage.getItem('lang') || 'ru';
      if (lang === 'ru' || !UI_DICT[lang]) return;
      if (!root) root = document.body;
      if (root.nodeType === 3) {
        const tr = _translateString(root.nodeValue, lang);
        if (tr !== null && tr !== root.nodeValue) root.nodeValue = tr;
        return;
      }
      if (root.nodeType !== 1) return;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const p = node.parentNode;
          if (p && (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || (p.closest && p.closest('svg')))) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      const nodes = [];
      let n;
      while ((n = walker.nextNode())) nodes.push(n);
      nodes.forEach(node => {
        const tr = _translateString(node.nodeValue, lang);
        if (tr !== null && tr !== node.nodeValue) node.nodeValue = tr;
      });
      const withPh = root.querySelectorAll ? root.querySelectorAll('[placeholder]') : [];
      withPh.forEach(el => {
        const tr = _translateString(el.getAttribute('placeholder') || '', lang);
        if (tr !== null) el.setAttribute('placeholder', tr.trim());
      });
    }

    function _setupTranslationObserver() {
      if (window._i18nObserver) return;
      let queue = new Set();
      let throttleTimeout = null;
      
      window._i18nObserver = new MutationObserver(muts => {
        const lang = localStorage.getItem('lang') || 'ru';
        if (lang === 'ru') return;
        
        for (const m of muts) {
          for (const node of m.addedNodes) {
            if (node.nodeType === 1 || node.nodeType === 3) {
              queue.add(node);
            }
          }
        }
        
        if (queue.size === 0) return;
        if (throttleTimeout) return;
        
        throttleTimeout = setTimeout(() => {
          throttleTimeout = null;
          
          const nodesArray = Array.from(queue);
          queue.clear();
          
          const topLevelNodes = nodesArray.filter(node => {
            if (node.nodeType === 3 && node.parentNode && nodesArray.includes(node.parentNode)) {
              return false;
            }
            if (node.nodeType === 1) {
              let parent = node.parentNode;
              while (parent) {
                if (nodesArray.includes(parent)) return false;
                parent = parent.parentNode;
              }
            }
            return true;
          });
          
          requestAnimationFrame(() => {
            topLevelNodes.forEach(node => {
              if (node.parentNode || node.nodeType === 3) {
                translateDOM(node);
              }
            });
          });
        }, 80);
      });
      window._i18nObserver.observe(document.body, { childList: true, subtree: true });
    }

    // Apply language on load immediately
    setTimeout(() => {
      applyLanguage(localStorage.getItem('lang') || 'ru');
    }, 0);

    function _esc(s) {
      if (s == null) return '';
      return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    }
    window._esc = _esc;

    function preprocessProducts(products) {
      if (!products) return [];
      const fallbacks = {
        'Nike Dunk Low': 'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=500&auto=format&fit=crop&q=80',
        'Jordan 1 Retro': 'https://images.unsplash.com/photo-1556906781-9a412961c28c?w=500&auto=format&fit=crop&q=80',
        'Yeezy 350': 'https://images.unsplash.com/photo-1582588678413-dbf45f4823e9?w=500&auto=format&fit=crop&q=80',
        'Adidas Samba': 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=500&auto=format&fit=crop&q=80',
        'New Balance 550': 'https://images.unsplash.com/photo-1539185441755-769473a23570?w=500&auto=format&fit=crop&q=80',
        'Asics Gel Kayano': 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=500&auto=format&fit=crop&q=80',
        'Puma Suede': 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=500&auto=format&fit=crop&q=80',
        'Reebok Club C': 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format&fit=crop&q=80',
        'Converse Chuck': 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=500&auto=format&fit=crop&q=80',
        'Vans Old Skool': 'https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500&auto=format&fit=crop&q=80',
      };
      return products.map((p) => {
        // Clone to avoid mutating cached CacheDB references
        p = { ...p };
        // Parse image_urls JSON array if present (set by bot for carousel posts)
        if (p.image_urls && typeof p.image_urls === 'string') {
          try { p.image_urls = JSON.parse(p.image_urls); } catch(e) { p.image_urls = null; }
        }
        if (!p.image_urls || !Array.isArray(p.image_urls) || p.image_urls.length === 0) {
          p.image_urls = null;
        }
        // Fix image_url fallback
        if (!p.image_url || p.image_url.includes('placeholder.com') || p.image_url === '') {
          const firstImg = (p.image_urls && p.image_urls[0]) || null;
          p.image_url = firstImg || fallbacks[p.title] || 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format&fit=crop&q=80';
        }
        return p;
      });
    }

    function getProductImages(imageUrl) {
      if (!imageUrl) return [];
      let urls = [];
      const trimmed = String(imageUrl).trim();
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        try {
          urls = JSON.parse(trimmed);
        } catch (e) {
          urls = [imageUrl];
        }
      } else if (trimmed.includes(',')) {
        urls = trimmed.split(',').map(u => u.trim());
      } else {
        urls = [imageUrl];
      }
      return (Array.isArray(urls) ? urls : [urls]).map(u => String(u).trim()).filter(Boolean);
    }

    function getResaleImages(item) {
      if (item.image_url) return getProductImages(item.image_url);
      if (item.images) return getProductImages(item.images);
      
      const orderItems = item.orders?.items || item.orders?.cart_items;
      if (Array.isArray(orderItems) && orderItems.length > 0) {
        const img = orderItems[0].imageUrl || orderItems[0].image_url || orderItems[0].image;
        if (img) return getProductImages(img);
      }
      
      if (item.orders && Array.isArray(item.orders.photo_reports) && item.orders.photo_reports.length > 0) {
        return item.orders.photo_reports;
      }
      
      return ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format&fit=crop&q=80'];
    }

    function renderCardMedia(mediaUrls, cardTitle) {
      let images = Array.isArray(mediaUrls) ? mediaUrls : getProductImages(mediaUrls);
      if (images.length === 0) {
        images = ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format&fit=crop&q=80'];
      }
      
      const escapedImages = encodeURIComponent(JSON.stringify(images));
      if (images.length <= 1) {
        const imgUrl = images[0];
        return `
          <div class="card-photo-container cursor-pointer" data-preview-urls="${escapedImages}" data-preview-index="0">
            <img src="${imgUrl}" class="w-full h-full object-cover cursor-zoom-in" alt="${cardTitle}">
          </div>
        `;
      }

      return `
        <div class="card-photo-container cursor-pointer" data-preview-urls="${escapedImages}">
          <div class="card-slider">
            ${images.map((url, idx) => `
              <div class="card-slide cursor-pointer" data-preview-urls="${escapedImages}" data-preview-index="${idx}">
                <img src="${url}" class="w-full h-full object-cover cursor-zoom-in" alt="${cardTitle}" ${idx > 0 ? 'loading="lazy"' : ''}>
              </div>
            `).join('')}
          </div>
          <div class="card-dots">
            ${images.map((_, idx) => `
              <div class="card-dot ${idx === 0 ? 'active' : ''}" data-dot-index="${idx}"></div>
            `).join('')}
          </div>
        </div>
      `;
    }

    const _initializedCardSliders = new WeakSet();
    const _initializedCardContainers = new WeakSet();

    function initCardSliders() {
      // 1. Single photo containers tap
      document.querySelectorAll('.card-photo-container').forEach(container => {
        if (_initializedCardContainers.has(container)) return;
        _initializedCardContainers.add(container);

        if (!container.querySelector('.card-slider')) {
          container.addEventListener('click', (e) => {
            if (e.target.closest('.wishlist-heart') || e.target.closest('button')) return;
            e.stopPropagation();
            const rawUrls = container.dataset.previewUrls;
            if (rawUrls) {
              try {
                const urls = JSON.parse(decodeURIComponent(rawUrls));
                window.showImagePreview(urls, 0);
              } catch(err) {}
            }
          });
        }
      });

      // 2. Multi-photo sliders
      document.querySelectorAll('.card-slider').forEach(slider => {
        if (_initializedCardSliders.has(slider)) return;
        _initializedCardSliders.add(slider);

        let touchStartX = 0;
        let touchStartY = 0;
        let hasMovedFar = false;

        slider.addEventListener('touchstart', (e) => {
          if (e.touches.length === 1) {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
            hasMovedFar = false;
          }
        }, { passive: true });

        slider.addEventListener('touchmove', (e) => {
          if (e.touches.length === 1) {
            const dx = Math.abs(e.touches[0].clientX - touchStartX);
            const dy = Math.abs(e.touches[0].clientY - touchStartY);
            if (dx > 14 || dy > 14) {
              hasMovedFar = true;
            }
          }
        }, { passive: true });

        const dots = slider.parentElement ? slider.parentElement.querySelectorAll('.card-dot') : [];

        // Smooth real-time synchronization of dots via requestAnimationFrame
        let isScrollTicking = false;
        slider.addEventListener('scroll', () => {
          if (!isScrollTicking) {
            isScrollTicking = true;
            window.requestAnimationFrame(() => {
              const width = slider.clientWidth;
              if (width > 0 && dots.length > 0) {
                const index = Math.min(dots.length - 1, Math.max(0, Math.round(slider.scrollLeft / width)));
                dots.forEach((dot, idx) => dot.classList.toggle('active', idx === index));
              }
              isScrollTicking = false;
            });
          }
        }, { passive: true });

        // Click on dots to scroll to that photo
        dots.forEach((dot, dotIdx) => {
          dot.style.cursor = 'pointer';
          dot.addEventListener('click', (e) => {
            e.stopPropagation();
            slider.scrollTo({ left: dotIdx * slider.clientWidth, behavior: 'smooth' });
          });
        });

        // Click / tap on slide to open full-screen preview
        slider.querySelectorAll('.card-slide').forEach((slide) => {
          slide.addEventListener('click', (e) => {
            if (hasMovedFar) return;
            e.stopPropagation();
            try {
              const rawUrls = slide.dataset.previewUrls || slide.closest('.card-photo-container')?.dataset.previewUrls;
              const idx = parseInt(slide.dataset.previewIndex || '0', 10);
              const urls = rawUrls ? JSON.parse(decodeURIComponent(rawUrls)) : [];
              if (urls.length > 0) {
                window.showImagePreview(urls, idx);
              }
            } catch(err) {
              console.error('Preview error:', err);
            }
          });
        });
      });
    }

    if (typeof window !== 'undefined' && !window._cardPhotoGlobalTapDelegated) {
      window._cardPhotoGlobalTapDelegated = true;
      document.addEventListener('click', (e) => {
        const photoCont = e.target.closest('.card-photo-container');
        if (!photoCont) return;
        if (e.target.closest('.card-dot') || e.target.closest('.wishlist-heart') || e.target.closest('button')) return;
        const rawUrls = photoCont.dataset.previewUrls || e.target.closest('.card-slide')?.dataset.previewUrls;
        if (!rawUrls) return;
        try {
          const urls = JSON.parse(decodeURIComponent(rawUrls));
          const slide = e.target.closest('.card-slide');
          const slider = photoCont.querySelector('.card-slider');
          let idx = 0;
          if (slide && slide.dataset.previewIndex != null) {
            idx = parseInt(slide.dataset.previewIndex, 10) || 0;
          } else if (slider && slider.clientWidth > 0) {
            idx = Math.min(urls.length - 1, Math.max(0, Math.round(slider.scrollLeft / slider.clientWidth)));
          }
          if (urls.length > 0) {
            e.stopPropagation();
            window.showImagePreview(urls, idx);
          }
        } catch(err) {}
      });
    }

    window.showImagePreview = (urls, startIndex = 0) => {
      if (typeof urls === 'string') urls = [urls];
      if (!urls || urls.length === 0) return;

      const modal = document.createElement('div');
      modal.className = 'image-preview-modal';
      
      modal.innerHTML = `
        <div class="image-preview-backdrop"></div>
        <div class="image-preview-inner">
          <button class="image-preview-zoom-btn" title="Увеличить">+</button>
          <button class="image-preview-close">&times;</button>
          <div class="image-preview-slider">
            ${urls.map((url, idx) => `
              <div class="image-preview-slide">
                <img src="${url}" alt="Product image preview">
              </div>
            `).join('')}
          </div>
          ${urls.length > 1 ? `
            <div class="image-preview-dots">
              ${urls.map((_, idx) => `
                <div class="image-preview-dot ${idx === startIndex ? 'active' : ''}"></div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      `;

      document.body.appendChild(modal);

      const slider = modal.querySelector('.image-preview-slider');
      const zoomBtn = modal.querySelector('.image-preview-zoom-btn');
      let currentIndex = startIndex;

      setTimeout(() => {
        if (slider && startIndex > 0) {
          slider.scrollLeft = startIndex * slider.clientWidth;
        }
      }, 50);

      const updateZoomState = (img, zoomIn) => {
        if (zoomIn) {
          img.classList.add('is-zoomed');
          slider.style.overflowX = 'hidden';
          if (zoomBtn) zoomBtn.textContent = '−';
        } else {
          img.classList.remove('is-zoomed');
          img.style.transform = '';
          slider.style.overflowX = 'auto';
          if (zoomBtn) zoomBtn.textContent = '+';
        }
      };

      if (zoomBtn) {
        zoomBtn.onclick = (e) => {
          e.stopPropagation();
          const slides = modal.querySelectorAll('.image-preview-slide img');
          const currentImg = slides[currentIndex];
          if (currentImg) {
            const isZoomed = currentImg.classList.contains('is-zoomed');
            updateZoomState(currentImg, !isZoomed);
          }
        };
      }

      modal.querySelectorAll('.image-preview-slide img').forEach((img) => {
        img.addEventListener('click', (e) => {
          e.stopPropagation();
          const isZoomed = img.classList.contains('is-zoomed');
          updateZoomState(img, !isZoomed);
        });

        let panStartX = 0, panStartY = 0;
        let curPanX = 0, curPanY = 0;
        img.addEventListener('touchstart', (e) => {
          if (img.classList.contains('is-zoomed') && e.touches.length === 1) {
            panStartX = e.touches[0].clientX - curPanX;
            panStartY = e.touches[0].clientY - curPanY;
          }
        }, { passive: true });

        img.addEventListener('touchmove', (e) => {
          if (img.classList.contains('is-zoomed') && e.touches.length === 1) {
            curPanX = e.touches[0].clientX - panStartX;
            curPanY = e.touches[0].clientY - panStartY;
            img.style.transform = `scale(2.2) translate(${curPanX / 2.2}px, ${curPanY / 2.2}px)`;
          }
        }, { passive: true });
      });

      if (urls.length > 1) {
        slider.addEventListener('scroll', () => {
          const index = Math.round(slider.scrollLeft / slider.clientWidth);
          currentIndex = index;
          const dots = modal.querySelectorAll('.image-preview-dot');
          dots.forEach((dot, idx) => {
            if (idx === index) dot.classList.add('active');
            else dot.classList.remove('active');
          });
        });
      }

      const closeBtn = modal.querySelector('.image-preview-close');
      const backdrop = modal.querySelector('.image-preview-backdrop');
      
      const closeModal = () => {
        modal.classList.add('closing');
        setTimeout(() => {
          modal.remove();
        }, 200);
      };

      closeBtn.onclick = closeModal;
      backdrop.onclick = closeModal;
    };

    function preprocessMarketplaces(marketplaces) {
      if (!marketplaces) return [];
      const localLogos = {
        'dewu': '/assets/marketplaces/dewu.png',
        'poizon': '/assets/marketplaces/dewu.png',
        'taobao': '/assets/marketplaces/taobao.png',
        'pinduoduo': '/assets/marketplaces/pinduoduo.png',
        'пиндуодуо': '/assets/marketplaces/pinduoduo.png',
        'goofish': '/assets/marketplaces/goofish.png',
        'xianyu': '/assets/marketplaces/goofish.png',
        'сяньюй': '/assets/marketplaces/goofish.png',
        '95': '/assets/marketplaces/95fen.png',
        '95fen': '/assets/marketplaces/95fen.png',
        'jd': '/assets/marketplaces/jd.png',
        'jd.com': '/assets/marketplaces/jd.png',
        'tmall': '/assets/marketplaces/tmall.png'
      };

      return marketplaces.map(mp => {
        const nameLower = (mp.name || '').toLowerCase().trim();
        const urlLower = (mp.website_url || mp.url || '').toLowerCase();
        
        // Priority 1: Match with local authentic original PNG logos (RAM data URI if available)
        for (const [key, logoPath] of Object.entries(localLogos)) {
          if (nameLower.includes(key) || urlLower.includes(key)) {
            const memData = (typeof window !== 'undefined' && window.ORIGINAL_MARKETPLACE_PNG_DATA) ? window.ORIGINAL_MARKETPLACE_PNG_DATA[key] : null;
            mp.logo_url = memData || logoPath;
            return mp;
          }
        }

        // Priority 2: Fallback to google favicon if not mapped
        if (!mp.logo_url || mp.logo_url === '' || mp.logo_url.includes('clearbit.com')) {
          let domain = '';
          if (mp.website_url) {
            try {
              domain = new URL(mp.website_url).hostname;
            } catch(e) {}
          }
          if (domain) {
            mp.logo_url = `https://www.google.com/s2/favicons?sz=128&domain=${domain}`;
          }
        }
        return mp;
      });
    }

    function getHeartIcon(isActive) {
      if (isActive) {
        return `<span class="ix ix-error"><svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></span>`;
      } else {
        return `<span class="ix"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg></span>`;
      }
    }

    window.toggleProductWishlist = async function(productId, heartElement) {
      if (!window.userId) {
        window.requireAuth('Пожалуйста, авторизуйтесь для добавления в избранное.');
        return;
      }
      
      const isAdding = !wishlist.has(productId);
      
      // Оптимистичное обновление UI
      if (isAdding) {
        wishlist.add(productId);
        if (heartElement) {
          heartElement.innerHTML = getHeartIcon(true);
          heartElement.classList.add('text-red-500');
          heartElement.classList.remove('text-white/50');
        }
      } else {
        wishlist.delete(productId);
        if (heartElement) {
          heartElement.innerHTML = getHeartIcon(false);
          heartElement.classList.remove('text-red-500');
          heartElement.classList.add('text-white/50');
        }
      }
      tgUtil.haptic('light');
      delete _tabCache['wishlist:'];
      delete _tabCache['home:'];
      delete _tabCache['catalogs:'];
      updateCartBadge();

      try {
        if (isAdding) {
          const { error } = await supabaseClient.from('wishlist').insert({ user_id: window.userId, product_id: productId });
          if (error) throw error;
        } else {
          const { error } = await supabaseClient.from('wishlist').delete().eq('user_id', window.userId).eq('product_id', productId);
          if (error) throw error;
        }
        
        if (currentTab === 'wishlist') {
          renderCurrentScreen();
        }
      } catch (err) {
        console.error('Ошибка изменения избранного:', err);
        // Откатываем UI при ошибке
        if (isAdding) {
          wishlist.delete(productId);
          if (heartElement) {
            heartElement.innerHTML = getHeartIcon(false);
            heartElement.classList.remove('text-red-500');
            heartElement.classList.add('text-white/50');
          }
        } else {
          wishlist.add(productId);
          if (heartElement) {
            heartElement.innerHTML = getHeartIcon(true);
            heartElement.classList.add('text-red-500');
            heartElement.classList.remove('text-white/50');
          }
        }
        tgUtil.alert('Не удалось обновить избранное: ' + err.message);
      }
    };

    // Глобальное делегирование событий для сердечек избранного с перехватом клика
    document.addEventListener('click', (e) => {
      const heart = e.target.closest('.wishlist-heart');
      if (heart) {
        e.preventDefault();
        e.stopPropagation();
        const productId = heart.dataset.productId;
        if (productId) {
          window.toggleProductWishlist(productId, heart);
        }
      }
    }, true);

    // --- APP CACHE FOR BLAZING FAST NAVIGATION (Stale-While-Revalidate + LocalStorage) ---
    window.CacheDB = {
      data: (() => {
        try {
          // Новая версия приложения — данные в кэше могли быть другой формы: начинаем с чистого
          const v = localStorage.getItem('ice_app_v') || '';
          if (localStorage.getItem('ice_cache_db_v') !== v) {
            localStorage.removeItem('ice_cache_db');
            localStorage.setItem('ice_cache_db_v', v);
            return {};
          }
          const s = localStorage.getItem('ice_cache_db');
          return s ? JSON.parse(s) : {};
        } catch(e) { return {}; }
      })(),
      save() {
        try {
          localStorage.setItem('ice_cache_db', JSON.stringify(this.data));
        } catch(e) {}
      },
      async get(key, fetcher, ttl = 600000) { // 10 mins cache
        const now = Date.now();
        const cached = this.data[key];
        if (cached && (now - cached.timestamp < ttl)) {
          return cached.value;
        }
        // Instant Return: if we have cached data, return it immediately and revalidate in background
        if (cached && cached.value) {
          fetcher().then(fresh => {
            if (fresh) {
              this.data[key] = { value: fresh, timestamp: Date.now() };
              this.save();
            }
          }).catch(() => {});
          return cached.value;
        }
        try {
          const val = await fetcher();
          if (val) {
            this.data[key] = { value: val, timestamp: now };
            this.save();
          }
          return val;
        } catch(e) {
          return cached?.value || null;
        }
      },
      clear(key) { delete this.data[key]; this.save(); },
      clearAll() { this.data = {}; this.save(); }
    };

    // Tab HTML cache: store rendered innerHTML per tab for instant restore on re-visit
    const _tabCache = {};
    try {
      localStorage.removeItem('ice_tab_home_v2');
      localStorage.removeItem('ice_tab_screens_v2');
    } catch(e) {}
    let _suppressSpinner = false;

    // ─── BLOB URL TRACKING (prevent memory leaks from photo previews) ───

    // ─── GLOBAL FOOTER EVENT DELEGATION ───
    document.addEventListener('click', (e) => {
      const footerLink = e.target.closest('.footer-link');
      if (footerLink) {
        e.preventDefault();
        const link = footerLink.getAttribute('data-link');
        if (link === 'support') {
          window.openSupport();
        } else if (link === 'faq') {
          currentSubScreen = 'faq';
          renderCurrentScreen();
        } else if (link === 'about') {
          currentSubScreen = 'about';
          renderCurrentScreen();
        } else if (link === 'offer') {
          downloadAgreement();
        } else if (link === 'contacts') {
          if (typeof window.showContactsModal === 'function') {
            window.showContactsModal();
          } else {
            tgUtil.alert('Контакты временно недоступны');
          }
        } else {
          tgUtil.alert(footerLink.innerText + ' будет доступно позже');
        }
        return;
      }

      const socialIcon = e.target.closest('.social-icon');
      if (socialIcon) {
        e.preventDefault();
        tgUtil.alert('Соцсети будут подключены позже');
        return;
      }
    });

    const _photoBlobUrls = new Map();
    function trackBlobUrl(key, file) {
      const old = _photoBlobUrls.get(key);
      if (old) URL.revokeObjectURL(old);
      const url = URL.createObjectURL(file);
      _photoBlobUrls.set(key, url);
      return url;
    }
    function clearBlobUrls(prefix) {
      for (const [key, url] of _photoBlobUrls.entries()) {
        if (!prefix || key.startsWith(prefix)) {
          URL.revokeObjectURL(url);
          _photoBlobUrls.delete(key);
        }
      }
    }

    // ═════════════════════════════════════════════════════════════════════════
    // ICE LOGIX ICON SYSTEM — inline SVG icons rendered via ix(name, opts)
    // 24×24 viewBox, currentColor stroke, 2px stroke, round caps. Glass-style.
    // ═════════════════════════════════════════════════════════════════════════
    // ICON_PATHS is loaded from /js/icons-data.js
    const ICON_PATHS = window.ICON_PATHS || {};

    /**
     * Render an inline SVG icon.
     * @param {string} name - icon name from ICON_PATHS.
     * @param {object} opts - { size, cls, stroke, fill, viewBox, style }.
     * @returns {string} HTML string.
     */
    function ix(name, opts = {}) {
      const p = ICON_PATHS[name];
      if (!p) return '';
      const cls = ['ix', opts.cls || ''].filter(Boolean).join(' ');
      const sz  = opts.size || '';
      const sw  = opts.stroke ?? 2;
      const vb  = opts.viewBox || '0 0 24 24';
      const fill= opts.fill || 'none';
      const stl = opts.style ? ` style="${opts.style}"` : '';
      const szAttr = sz ? ` style="width:${sz};height:${sz}"` : '';
      return `<span class="${cls}"${szAttr}${stl}><svg viewBox="${vb}" fill="${fill}" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg></span>`;
    }

    /**
     * Render the official Belarusian Ruble currency symbol SVG.
     * @param {object} opts - { cls, size, style, color }
     * @returns {string} HTML string of SVG.
     */
    function bynSign(opts = {}) {
      const cls = ['byn-sign', opts.cls || '', opts.color ? `byn-${opts.color}` : ''].filter(Boolean).join(' ');
      const stl = opts.style ? ` style="${opts.style}"` : '';
      const szAttr = opts.size ? ` style="height:${opts.size};${opts.style || ''}"` : stl;
      return `<svg class="${cls}"${szAttr} viewBox="0 0 650 800" fill="currentColor" aria-label="BYN" role="img"><path fill-rule="evenodd" d="M113 0H558V89H202V329H412A235 235 0 0 1 647 564A235 235 0 0 1 412 800H113V608H0V519H113V0ZM202 418H412A146 146 0 0 1 558 564A146 146 0 0 1 412 710H202V608H404V519H202V418Z"/></svg>`;
    }

    /**
     * Format an amount with the Belarusian Ruble currency symbol.
     * @param {number|string} amount
     * @param {object} opts - { decimals: 2, cls, color, signPrefix, wrapCls }
     * @returns {string} HTML string.
     */
    function formatBYN(amount, opts = {}) {
      const num = Number(amount) || 0;
      const dec = opts.decimals ?? 2;
      const prefix = opts.signPrefix && num > 0 ? '+' : '';
      const formattedNum = prefix + num.toLocaleString('ru-RU', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      const wrapCls = ['byn-price', opts.wrapCls || ''].filter(Boolean).join(' ');
      return `<span class="${wrapCls}"><span class="byn-val">${formattedNum}</span>${bynSign(opts)}</span>`;
    }

    window.ix = ix;
    window.bynSign = bynSign;
    window.formatBYN = formatBYN;
    // Сумма для обычного текста (окна сообщений показывают текст как есть, значок рубля там — не вёрстка)
    window.moneyText = (v) => Number(v || 0).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    // Единая запись баланса: переменная, шапка и кэш меняются вместе, иначе экраны показывают разное до перезахода
    window.setUserBalance = (v) => {
      const n = Number(v);
      if (!isFinite(n)) return;
      balance = n;
      window.balance = n;
      const hb = document.getElementById('headerBalance');
      if (hb) hb.textContent = window.moneyText(n);
      try {
        const u = JSON.parse(localStorage.getItem('ice_cached_user') || 'null');
        if (u) {
          u.balance = n;
          localStorage.setItem('ice_cached_user', JSON.stringify(u));
        }
      } catch (_) {}
    };
    window.refreshUserBalance = async () => {
      if (!window.userId || !window.supabaseClient) return;
      try {
        const { data } = await window.supabaseClient.from('users').select('ices_balance').eq('user_id', window.userId).maybeSingle();
        if (data) window.setUserBalance(data.ices_balance || 0);
      } catch (_) {}
    };
    // Всё остальное, что меняется на сервере (уведомления, заказ на главной, «Мои заказы»), тоже обновляется само
window.refreshLiveScreens = async function () {
  try {
    const sb = window.supabaseClient;
    const uid = window.userId;
    if (!sb || !uid) return;
    // колокольчик: число непрочитанных (показываем и прячем)
    const { data: notifs } = await sb.from('user_notifications').select('id,is_read').eq('user_id', uid).eq('is_read', false).limit(100);
    const badge = document.getElementById('notifBadge');
    if (badge && Array.isArray(notifs)) {
      const n = notifs.length;
      badge.textContent = n > 99 ? '99+' : String(n);
      badge.classList.toggle('hidden', n === 0);
    }
    // карточка заказа на главной
    if (document.getElementById('hmTrack') && window.loadHomeTracker) window.loadHomeTracker();
    // экран «Мои заказы»: перерисовываем, только если что-то реально изменилось
    const back = document.getElementById('backToProfileBtn');
    const scr = back && back.closest('.rd-screen');
    const ae = document.activeElement;
    if (scr && typeof window.renderMyOrders === 'function' && !(ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName))) {
      const html = (await window.renderMyOrders()).replace(/page-enter/g, '');
      const sig = html.length + ':' + html.replace(/\s+/g, '').slice(0, 4000);
      if (scr.dataset.sig === undefined) {
        scr.dataset.sig = sig;
      } else if (scr.dataset.sig !== sig && document.body.contains(scr)) {
        const top = window.scrollY;
        const tmp = document.createElement('div');
        tmp.innerHTML = html;
        const fresh = tmp.firstElementChild;
        if (fresh) {
          fresh.dataset.sig = sig;
          scr.replaceWith(fresh);
          const b = document.getElementById('backToProfileBtn');
          if (b) b.onclick = () => { window.goBackGlobal(); };
          window.scrollTo(0, top);
        }
      }
    }
    await window.refreshLiveTab?.();
  } catch (_) {}
};

// Живая перерисовка текущей вкладки (кошелёк, финансы, уведомления, профиль и др.): только если данные на сервере изменились
window.refreshLiveTab = async function () {
  try {
    if (currentSubScreen) return;
    const tab = currentTab;
    const G = window;
    const pairs = {
      wallet: ['renderWallet', 'attachWalletHandlers'],
      topup: ['renderWallet', 'attachWalletHandlers'],
      finances: ['renderFinances', 'attachFinancesHandlers'],
      notifications: ['renderNotificationsPage', 'attachNotificationsPageHandlers'],
      profile: ['renderProfile', 'attachProfileHandlers', 'loadProfileExtras'],
      referral: ['renderReferralPage', 'attachReferralPageHandlers'],
      bonus_shop: ['renderBonusShop', 'attachBonusShopHandlers'],
      dropshipper: ['renderDropshipper', 'attachDropshipperHandlers'],
      legitcheck: ['renderLegitCheck', 'attachLegitCheckHandlers'],
      reviewItems: ['renderReviewItems', 'attachReviewItemsHandlers'],
      reviews: ['renderReviews', 'attachReviewsHandlers'],
      history: ['renderHistory', 'attachHistoryHandlers'],
      reftree: ['renderReferralTree', 'attachReferralTreeHandlers']
    };
    const p = pairs[tab];
    const box = document.getElementById('content');
    if (!p || !box || typeof G[p[0]] !== 'function') return;
    const busy = () => {
      const ae = document.activeElement;
      if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return true;
      return Array.from(document.body.children).some((el) => {
        if (/^(SCRIPT|STYLE|LINK)$/.test(el.tagName) || el.contains(box)) return false;
        const cs = getComputedStyle(el);
        if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') return false;
        const r = el.getBoundingClientRect();
        return r.width >= innerWidth * 0.8 && r.height >= innerHeight * 0.3;
      });
    };
    if (busy()) return;
    const epoch = window._navEpoch;
    const uid = window.userId;
    // сбрасываем кэши, чтобы экран взял свежие данные с сервера
    if (tab === 'finances') window._financesCache = null;
    if (window.CacheDB?.clear) {
      if (tab === 'dropshipper') window.CacheDB.clear('dropship_' + uid);
      if (tab === 'profile' || tab === 'referral') window.CacheDB.clear('ref_' + uid);
      if (tab === 'legitcheck') window.CacheDB.clear('legit_checks_' + uid);
    }
    const fn = (n) => G[n];
    const render = fn(p[0]);
    if (typeof render !== 'function') return;
    const html = String((await render()) || '').replace(/page-enter/g, '');
    if (!html) return;
    const sig = tab + '|' + html.length + ':' + html.replace(/\s+/g, '').slice(0, 4000);
    if (box.dataset.liveSig === undefined || box.dataset.liveTab !== tab) {
      box.dataset.liveSig = sig; box.dataset.liveTab = tab;
      return;
    }
    if (box.dataset.liveSig === sig) return;
    if (currentTab !== tab || currentSubScreen || window._navEpoch !== epoch || busy()) return;
    const top = window.scrollY;
    box.innerHTML = html;
    box.dataset.liveSig = sig;
    const attach = fn(p[1]); if (typeof attach === 'function') attach();
    const extra = p[2] && fn(p[2]); if (typeof extra === 'function') extra();
    G.ensureGlobalFooter?.();
    if (!['reports', 'reviews', 'reviewItems', 'dropshipper', 'notifications', 'topup'].includes(tab)) G.ensureBackButton?.();
    try { initCardSliders(); } catch (_) {}
    window.scrollTo({ top, left: 0, behavior: 'instant' });
    try { _tabCache[tab + ':'] = { html: box.innerHTML, ts: Date.now() }; } catch (_) {}
  } catch (_) {}
};

// Баланс обновляется сам: при возврате в приложение и раз в 20 секунд, пока оно открыто
    (() => {
      let last = 0;
      const tick = () => {
        if (document.hidden) return;
        const now = Date.now();
        if (now - last < 5000) return;
        last = now;
        window.refreshUserBalance();
        window.refreshLiveScreens?.();
      };
      document.addEventListener('visibilitychange', tick);
      window.addEventListener('focus', tick);
      try { window.Telegram?.WebApp?.onEvent?.('activated', tick); } catch (_) {}
      setInterval(tick, 20000);
    })();

    // Legacy content still contains emoji in a number of dynamically-rendered
    // modules. Normalize it at the DOM boundary so every screen uses one icon
    // language without changing the behavior or copy of those modules.
    const LEGACY_ICON_MAP = {
      '❄️': 'sparkles', '🧊': 'sparkles', '🛍️': 'bag', '🌍': 'globe',
      '💎': 'diamond', '📈': 'trendingUp', '⏱️': 'clock', '🚀': 'arrowUpRight',
      '✨': 'sparkles', '🧮': 'calculator', '🔍': 'search', '📊': 'chart',
      '⚠️': 'warn', '✅': 'check', '⚡': 'flash', '🎁': 'gift', '💼': 'briefcase',
      '👥': 'users', '📢': 'megaphone', '🛒': 'cart', '✈️': 'airplane',
      '🛡️': 'shieldCheck', '⚖️': 'scale', '🛠️': 'settings', '🔔': 'bell', '❤️': 'heart',
      '🔗': 'link', '💰': 'wallet', '📦': 'package'
    };

    function normalizeLegacyIcons(root = document.body) {
      if (!root || !window.ICON_PATHS) return;
      const nodes = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!node.nodeValue || !node.nodeValue.trim() || !parent ||
              parent.closest('script, style, svg, .emoji-icon') || parent.isContentEditable) {
            return NodeFilter.FILTER_REJECT;
          }
          return /[❄️🧊🛍️🌍💎📈⏱️🚀✨🧮🔍📊⚠️✅⚡🎁💼👥📢🎓🛒✈️🛡️⚖️🛠️🔔❤️🔗💰📦]/u.test(node.nodeValue)
            ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
        }
      });
      let node;
      while ((node = walker.nextNode())) nodes.push(node);
      nodes.forEach(textNode => {
        const fragment = document.createDocumentFragment();
        let cursor = 0;
        const pattern = /❄️|🧊|🛍️|🌍|💎|📈|⏱️|🚀|✨|🧮|🔍|📊|⚠️|✅|⚡|🎁|💼|👥|📢|🎓|🛒|✈️|🛡️|⚖️|🛠️|🔔|❤️|🔗|💰|📦/gu;
        let match;
        while ((match = pattern.exec(textNode.nodeValue)) !== null) {
          if (match.index > cursor) fragment.append(document.createTextNode(textNode.nodeValue.slice(cursor, match.index)));
          const iconName = LEGACY_ICON_MAP[match[0]];
          const iconTemplate = document.createElement('template');
          iconTemplate.innerHTML = ix(iconName, { cls: 'emoji-icon', size: '1.05em' });
          fragment.append(iconTemplate.content.cloneNode(true));
          cursor = match.index + match[0].length;
        }
        if (cursor < textNode.nodeValue.length) fragment.append(document.createTextNode(textNode.nodeValue.slice(cursor)));
        textNode.replaceWith(fragment);
      });
    }

    const legacyIconObserver = new MutationObserver(mutations => {
      mutations.forEach(({ addedNodes }) => addedNodes.forEach(node => {
        if (node.nodeType === 1) normalizeLegacyIcons(node);
      }));
    });
    legacyIconObserver.observe(document.body, { childList: true, subtree: true });
    normalizeLegacyIcons();

    /**
     * Render the brand snowflake as a styled SVG (replaces the ❄️ emoji
     * for non-balance places that still want a stylized snowflake).
     */
    function brandFlake(opts = {}) {
      return bynSign(opts);
    }

    /** Render a marketplace colored dot — replaces 🟢🟠🟡🟤⚫🔵 emoji. */
    function mpDot(color) {
      const safe = String(color || '#9CA3AF').replace(/[^#a-zA-Z0-9(),.\s]/g, '');
      return `<span class="mp-dot" style="background:${safe}" aria-hidden="true"></span>`;
    }

    /** Render a 1-5 star rating row using star icons. */
    function starRow(rating, max = 5) {
      const r = Math.max(0, Math.min(max, Number(rating) || 0));
      let html = '<span class="star-row">';
      for (let i = 1; i <= max; i++) {
        if (i <= Math.floor(r)) html += ix('star', { cls: 'ix-fill' });
        else if (i - r < 1) html += ix('starHalf', { cls: 'ix-fill' });
        else html += `<span class="ix" style="color: rgba(255,255,255,0.25)">${ix('star').replace('<span class="ix">','').replace('</span>','')}</span>`;
      }
      return html + '</span>';
    }

    // ═════════════════════════════════════════════════════════════════════════
    // GLASS MODAL — in-app alert / confirm / popup that replaces native dialogs
    // ═════════════════════════════════════════════════════════════════════════
    let _glassModalRoot = null;
    function _ensureGlassModalRoot() {
      if (_glassModalRoot && document.body.contains(_glassModalRoot)) return _glassModalRoot;
      _glassModalRoot = document.createElement('div');
      _glassModalRoot.id = 'glassModalRoot';
      document.body.appendChild(_glassModalRoot);
      return _glassModalRoot;
    }

    /**
     * Show a glass-style modal (alert / confirm / custom buttons).
     * @param {object} opts - { title, message, kind, buttons }
     *   - title: header text (string)
     *   - message: body text (string)
     *   - kind: 'info' | 'success' | 'warning' | 'error' | 'confirm'
     *   - buttons: array of { id, label, variant: 'primary'|'danger'|'ghost'|'' }
     * @returns {Promise<string>} resolves to clicked button id (or 'ok'/'cancel').
     */
    function glassModal(opts = {}) {
      const root = _ensureGlassModalRoot();
      const kind = opts.kind || 'info';
      const iconName = ({ success: 'check', warning: 'warn', error: 'error', info: 'info', confirm: 'info' })[kind] || 'info';
      const title = opts.title || ({ success: 'Готово', warning: 'Внимание', error: 'Ошибка', info: 'Сообщение', confirm: 'Подтверждение' })[kind];
      const message = opts.message || '';
      const buttons = opts.buttons && opts.buttons.length ? opts.buttons : [{ id: 'ok', label: 'Понятно', variant: 'primary' }];

      const overlay = document.createElement('div');
      overlay.className = 'glass-modal-overlay';
      overlay.innerHTML = `
        <div class="glass-modal" role="dialog" aria-modal="true">
          <div class="glass-modal-header">
            <div class="glass-modal-icon ${kind}">${ix(iconName, { size: '24px' })}</div>
            <div class="glass-modal-title"></div>
          </div>
          <div class="glass-modal-body"></div>
          <div class="glass-modal-footer"></div>
        </div>
      `;
      overlay.querySelector('.glass-modal-title').textContent = title;
      overlay.querySelector('.glass-modal-body').textContent = message;
      const footer = overlay.querySelector('.glass-modal-footer');
      buttons.forEach((b) => {
        const btn = document.createElement('button');
        btn.className = 'glass-modal-btn ' + (b.variant || '');
        btn.textContent = b.label;
        btn.dataset.id = b.id;
        footer.appendChild(btn);
      });
      root.innerHTML = '';
      root.appendChild(overlay);
      // Trigger CSS transition
      requestAnimationFrame(() => overlay.classList.add('show'));

      return new Promise((resolve) => {
        const close = (id) => {
          overlay.classList.remove('show');
          setTimeout(() => { try { overlay.remove(); } catch {} resolve(id); }, 260);
        };
        footer.querySelectorAll('.glass-modal-btn').forEach((btn) => {
          btn.addEventListener('click', () => close(btn.dataset.id));
        });
        overlay.addEventListener('click', (e) => {
          if (e.target === overlay) close('cancel');
        });
      });
    }

    /** Show a non-blocking glass toast (auto-dismisses). */
    function glassToast(message, opts = {}) {
      const kind = opts.kind || 'info';
      const iconName = ({ success: 'check', warning: 'warn', error: 'error', info: 'info' })[kind] || 'info';
      const duration = opts.duration ?? 2600;
      const node = document.createElement('div');
      node.className = `glass-toast toast-${kind}`;
      node.innerHTML = `${ix(iconName, { size: '20px' })}<span></span>`;
      node.querySelector('span').textContent = String(message ?? '');
      document.body.appendChild(node);
      requestAnimationFrame(() => node.classList.add('show'));
      setTimeout(() => {
        node.classList.remove('show');
        setTimeout(() => { try { node.remove(); } catch {} }, 300);
      }, duration);
    }

    /** Heuristic to pick a glass-modal kind from message text. */
    function _guessKind(msg) {
      const s = String(msg || '');
      if (/^❌|ошибк|не уда|не удалось|сбой|fail/i.test(s)) return 'error';
      if (/^⚠|внимание|warn/i.test(s)) return 'warning';
      if (/^(✅|🎉)|готово|успешн|успех|создан|сохранён/i.test(s)) return 'success';
      return 'info';
    }
    /** Strip leading emoji prefix from a message (we render icon separately). */
    function _stripLeadEmoji(msg) {
      return String(msg || '').replace(/^[\s]*[❌⚠️✅🎉ℹ️📦🔍]+\s*/u, '').trim();
    }

    // ═════════════════════════════════════════════════════════════════════════
    // GLASS SELECT — enhances native <select> elements with a sheet picker
    // ═════════════════════════════════════════════════════════════════════════
    function _gxRenderTrigger(sel, wrap) {
      const placeholder = sel.dataset.gxPlaceholder || 'Выбрать…';
      const opt = sel.options[sel.selectedIndex];
      const value = opt && opt.value !== '' ? opt.text : '';
      const iconName = opt && opt.dataset?.icon;
      const isPlaceholder = !value;
      const trig = wrap.querySelector('.gx-select-trigger');
      const valueSpan = trig.querySelector('.gx-select-trigger-value');
      if (isPlaceholder) {
        valueSpan.textContent = placeholder;
      } else if (iconName) {
        valueSpan.innerHTML = `${ix(iconName, { size: '18px' })}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}</span>`;
      } else {
        valueSpan.textContent = value;
      }
      trig.classList.toggle('placeholder', isPlaceholder);
    }

    function _gxOpenSheet(sel, wrap) {
      const title = sel.dataset.gxTitle || sel.previousElementSibling?.textContent?.trim() || 'Выбрать';
      const overlay = document.createElement('div');
      overlay.className = 'gx-sheet-overlay';
      overlay.innerHTML = `
        <div class="gx-sheet" role="dialog" aria-modal="true">
          <div class="gx-sheet-handle"></div>
          <div class="gx-sheet-header">
            <div class="gx-sheet-title"></div>
            <button class="gx-sheet-close" aria-label="Закрыть">${ix('x', { size: '18px' })}</button>
          </div>
          <div class="gx-sheet-search" hidden>
            ${ix('search', { size: '16px' })}
            <input type="text" placeholder="Поиск…" autocomplete="off" />
          </div>
          <div class="gx-sheet-list" role="listbox"></div>
        </div>
      `;
      overlay.querySelector('.gx-sheet-title').textContent = title;
      const list = overlay.querySelector('.gx-sheet-list');
      const search = overlay.querySelector('.gx-sheet-search');
      const searchInput = overlay.querySelector('input');
      const currentValue = sel.value;
      const options = [];
      // Walk options, supporting <optgroup>. Pick up data-icon attributes when set.
      Array.from(sel.children).forEach((child) => {
        if (child.tagName === 'OPTGROUP') {
          options.push({ group: child.label, icon: child.dataset?.icon || '' });
          Array.from(child.children).forEach((o) => {
            options.push({ value: o.value, label: o.text, icon: o.dataset?.icon || '', disabled: o.disabled });
          });
        } else {
          options.push({ value: child.value, label: child.text, icon: child.dataset?.icon || '', disabled: child.disabled });
        }
      });
      if (options.length > 8) search.hidden = false;

      const renderList = (filter = '') => {
        const q = filter.toLowerCase().trim();
        const items = [];
        let visible = 0;
        options.forEach((o) => {
          if (o.group) {
            const groupIcon = o.icon ? ix(o.icon, { size: '14px' }) : '';
            items.push(`<div class="gx-sheet-group-label">${groupIcon}<span style="margin-left:6px;vertical-align:middle">${escapeHtml(o.group)}</span></div>`);
          } else {
            if (q && !o.label.toLowerCase().includes(q)) return;
            const sel2 = (o.value === currentValue);
            const iconHtml = o.icon ? ix(o.icon, { size: '20px' }) : '';
            items.push(`<button class="gx-sheet-opt" role="option" data-value="${escapeHtml(o.value)}" aria-selected="${sel2}" ${o.disabled ? 'disabled' : ''}>
              ${iconHtml}<span class="gx-sheet-opt-label">${escapeHtml(o.label)}</span>
              <span class="gx-sheet-opt-check">${ix('check', { size: '18px' })}</span>
            </button>`);
            visible++;
          }
        });
        list.innerHTML = visible ? items.join('') : `<div class="gx-sheet-empty">Ничего не найдено</div>`;
      };

      const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      renderList();
      searchInput?.addEventListener('input', (e) => renderList(e.target.value));

      document.body.appendChild(overlay);
      requestAnimationFrame(() => { overlay.classList.add('show'); wrap.classList.add('open'); });

      const close = () => {
        overlay.classList.remove('show');
        wrap.classList.remove('open');
        setTimeout(() => { try { overlay.remove(); } catch {} }, 280);
      };
      overlay.querySelector('.gx-sheet-close').addEventListener('click', close);
      overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
      list.addEventListener('click', (e) => {
        const btn = e.target.closest('.gx-sheet-opt');
        if (!btn || btn.disabled) return;
        sel.value = btn.dataset.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
        sel.dispatchEvent(new Event('input', { bubbles: true }));
        _gxRenderTrigger(sel, wrap);
        close();
      });
    }

    /**
     * Enhance a native <select> with a glass sheet picker.
     * Original <select> stays in DOM (hidden) so form submission and JS reads
     * (`getElementById(...).value`) keep working unchanged.
     */
    function enhanceSelect(sel) {
      if (!sel || sel.dataset.gxEnhanced) return;
      sel.dataset.gxEnhanced = '1';
      const wrap = document.createElement('div');
      wrap.className = 'gx-select-wrap';
      // Preserve any explicit className that was on the select for layout (e.g. flex-1)
      const layoutClasses = (sel.className || '').match(/\b(flex-1|min-w-0)\b/g);
      if (layoutClasses) wrap.classList.add(...layoutClasses);

      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'gx-select-trigger';
      trigger.innerHTML = `<span class="gx-select-trigger-value"></span>${ix('chevronDown', { cls: 'ix-chevron', size: '18px' })}`;

      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(trigger);
      wrap.appendChild(sel);
      sel.classList.add('gx-select-native');

      _gxRenderTrigger(sel, wrap);
      trigger.addEventListener('click', (e) => { e.preventDefault(); _gxOpenSheet(sel, wrap); });
      sel.addEventListener('change', () => _gxRenderTrigger(sel, wrap));
    }

    /** Enhance every <select> in a container (default: document). */
    function enhanceAllSelects(root = document) {
      root.querySelectorAll('select:not(.gx-select-native):not([data-gx-skip])').forEach(enhanceSelect);
    }

    // Re-enhance after any DOM mutation that adds new <select> elements.
    // Lightweight observer scoped to <body> children; debounced.
    let _gxObserverScheduled = false;
    function _scheduleGxScan() {
      if (_gxObserverScheduled) return;
      _gxObserverScheduled = true;
      requestAnimationFrame(() => {
        _gxObserverScheduled = false;
        try { enhanceAllSelects(document.body); } catch {}
      });
    }
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(() => _scheduleGxScan()).observe(document.documentElement, { childList: true, subtree: true });
    }

    // ─── CATEGORY MAP (наименование товара) ──────────────────────────────────
    // value = текст, который сохраняется в БД и показывается в карточке
    // broad = широкая категория для weight_standards / отчётов / каталога площадок
    // defaultWeight = подставится в поле «Вес» если weight_standards не нашёл точное совпадение
    // .icon: name from ICON_PATHS — rendered as inline SVG in glass-select picker.
    // (Native <option> elements can't render SVG, so the dropdown that's visible
    // is the glass-style sheet, which reads data-icon from each option.)
    const CATEGORY_MAP = [
      // Обувь
      { value: 'Кроссовки',  icon: 'sneaker', broad: 'Обувь',       defaultWeight: 1.2 },
      { value: 'Кеды',       icon: 'sneaker', broad: 'Обувь',       defaultWeight: 0.9 },
      { value: 'Боты',       icon: 'boot',    broad: 'Обувь',       defaultWeight: 1.5 },
      { value: 'Ботинки',    icon: 'boot',    broad: 'Обувь',       defaultWeight: 1.4 },
      { value: 'Сандалии',   icon: 'sandal',  broad: 'Обувь',       defaultWeight: 0.6 },
      { value: 'Туфли',      icon: 'shoe',    broad: 'Обувь',       defaultWeight: 0.9 },
      // Одежда
      { value: 'Футболка',   icon: 'tshirt',  broad: 'Одежда',      defaultWeight: 0.3 },
      { value: 'Поло',       icon: 'tshirt',  broad: 'Одежда',      defaultWeight: 0.35 },
      { value: 'Худи',       icon: 'jacket',  broad: 'Одежда',      defaultWeight: 0.7 },
      { value: 'Свитшот',    icon: 'jacket',  broad: 'Одежда',      defaultWeight: 0.6 },
      { value: 'Толстовка',  icon: 'jacket',  broad: 'Одежда',      defaultWeight: 0.7 },
      { value: 'Джинсы',     icon: 'pants',   broad: 'Одежда',      defaultWeight: 0.7 },
      { value: 'Брюки',      icon: 'pants',   broad: 'Одежда',      defaultWeight: 0.6 },
      { value: 'Шорты',      icon: 'shorts',  broad: 'Одежда',      defaultWeight: 0.4 },
      { value: 'Куртка',     icon: 'jacket',  broad: 'Одежда',      defaultWeight: 1.0 },
      { value: 'Пуховик',    icon: 'jacket',  broad: 'Одежда',      defaultWeight: 1.5 },
      { value: 'Пальто',     icon: 'jacket',  broad: 'Одежда',      defaultWeight: 1.6 },
      { value: 'Платье',     icon: 'dress',   broad: 'Одежда',      defaultWeight: 0.5 },
      { value: 'Юбка',       icon: 'dress',   broad: 'Одежда',      defaultWeight: 0.4 },
      { value: 'Костюм',     icon: 'suit',    broad: 'Одежда',      defaultWeight: 1.5 },
      { value: 'Купальник',  icon: 'swim',    broad: 'Одежда',      defaultWeight: 0.2 },
      // Аксессуары
      { value: 'Рюкзак',     icon: 'backpack',    broad: 'Аксессуары',  defaultWeight: 1.0 },
      { value: 'Сумка',      icon: 'bagHandle',   broad: 'Аксессуары',  defaultWeight: 0.7 },
      { value: 'Кошелёк',    icon: 'walletSmall', broad: 'Аксессуары',  defaultWeight: 0.2 },
      { value: 'Ремень',     icon: 'belt',        broad: 'Аксессуары',  defaultWeight: 0.3 },
      { value: 'Часы',       icon: 'watch',       broad: 'Аксессуары',  defaultWeight: 0.4 },
      { value: 'Очки',       icon: 'sunglasses',  broad: 'Аксессуары',  defaultWeight: 0.2 },
      { value: 'Шапка',      icon: 'cap',         broad: 'Аксессуары',  defaultWeight: 0.2 },
      { value: 'Бижутерия',  icon: 'ring',        broad: 'Аксессуары',  defaultWeight: 0.1 },
      { value: 'Парфюм',     icon: 'flower',      broad: 'Аксессуары',  defaultWeight: 0.5 },
      { value: 'Косметика',  icon: 'cosmetic',    broad: 'Аксессуары',  defaultWeight: 0.5 },
      { value: 'Электроника',icon: 'smartphone',  broad: 'Аксессуары',  defaultWeight: 1.0 },
      { value: 'Другое',     icon: 'box',         broad: 'Аксессуары',  defaultWeight: 0.5 },
    ];
    // Group → icon name (rendered via ix() in glass-select sheet).
    const CATEGORY_GROUP_ICONS = { 'Обувь': 'sneaker', 'Одежда': 'tshirt', 'Аксессуары': 'briefcase' };
    // Иерархическая выборка через optgroup: 3 группы (Обувь / Одежда / Аксессуары)
    // Note: native <option> can't render SVG, so the visible UI is the glass-sheet
    // picker which reads data-icon from each option. The plain `value` is what's
    // submitted to forms / what JS reads (no emoji prefix).
    function renderCategoryOptions() {
      const groups = ['Обувь', 'Одежда', 'Аксессуары'];
      let html = '<option value="">— наименование товара —</option>';
      for (const g of groups) {
        const items = CATEGORY_MAP.filter(c => c.broad === g);
        if (!items.length) continue;
        html += `<optgroup label="${g}" data-icon="${CATEGORY_GROUP_ICONS[g] || ''}">`;
        for (const c of items) {
          html += `<option value="${c.value}" data-icon="${c.icon}" data-broad="${c.broad}" data-default-weight="${c.defaultWeight}">${c.value}</option>`;
        }
        html += '</optgroup>';
      }
      return html;
    }
    function getCategoryBroad(specific) {
      const it = CATEGORY_MAP.find(c => c.value === specific);
      return it ? it.broad : (specific || null);
    }

    // ─── 2-step category UI ──────────────────────────────────────────────────
    // Превращает существующий <select id="..."> в двухуровневый выбор:
    //   шаг 1 — Обувь / Одежда / Аксессуары (broad-select добавлен сверху)
    //   шаг 2 — конкретное наименование (master-select, опции отфильтрованы)
    // Это менее перегруженно для мобильного UX и стилистически чище.
    function enhanceCategoryTwoStep(selectId) {
      const master = document.getElementById(selectId);
      if (!master || master.dataset.twoStepEnhanced === '1') return;
      master.dataset.twoStepEnhanced = '1';

      const groups = ['Обувь', 'Одежда', 'Аксессуары'];

      // Создаём broad-select
      const broad = document.createElement('select');
      broad.id = selectId + 'Broad';
      broad.className = master.className;
      broad.innerHTML = '<option value="">— тип товара —</option>' +
        groups.map(g => `<option value="${g}" data-icon="${CATEGORY_GROUP_ICONS[g] || ''}">${g}</option>`).join('');

      // Вставляем перед master
      master.parentNode.insertBefore(broad, master);

      // Сохраняем оригинальный HTML опций для восстановления
      const originalHTML = master.innerHTML;

      // Изначально master скрыт (broad ещё не выбран)
      master.style.display = 'none';

      function rebuildSpecific(broadValue) {
        if (!broadValue) {
          master.innerHTML = originalHTML;
          master.style.display = 'none';
          master.value = '';
          return;
        }
        const items = CATEGORY_MAP.filter(c => c.broad === broadValue);
        let html = `<option value="">— конкретное наименование —</option>`;
        for (const c of items) {
          html += `<option value="${c.value}" data-icon="${c.icon}" data-broad="${c.broad}" data-default-weight="${c.defaultWeight}">${c.value}</option>`;
        }
        master.innerHTML = html;
        master.style.display = '';
        master.value = '';
      }

      // Если master уже имел выбранное значение (например, прилетело из парсера)
      const initial = master.value;
      if (initial) {
        const broadVal = getCategoryBroad(initial);
        if (broadVal) {
          broad.value = broadVal;
          rebuildSpecific(broadVal);
          master.value = initial;
        }
      }

      broad.addEventListener('change', () => {
        rebuildSpecific(broad.value);
        // Триггерим событие на master чтобы существующие onchange-хендлеры (вес и т.д.) сработали
        master.dispatchEvent(new Event('change', { bubbles: true }));
      });

      // Также если кто-то снаружи задаёт master.value программно (парсер) — поддержим broad
      const origDescriptor = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
      Object.defineProperty(master, 'value', {
        get() { return origDescriptor.get.call(this); },
        set(v) {
          const broadVal = getCategoryBroad(v);
          if (broadVal && broad.value !== broadVal) {
            broad.value = broadVal;
            rebuildSpecific(broadVal);
          }
          origDescriptor.set.call(this, v);
        },
        configurable: true,
      });
    }

    window.updateCategoryHint = (selectId, hintId) => {
      const selectEl = document.getElementById(selectId);
      const hintEl = document.getElementById(hintId);
      if (!selectEl || !hintEl) return;
      const opt = selectEl.options[selectEl.selectedIndex];
      if (opt && opt.dataset.defaultWeight) {
        hintEl.innerText = `💡 Обычно весит ~${opt.dataset.defaultWeight} кг`;
        hintEl.classList.remove('hidden');
      } else {
        hintEl.classList.add('hidden');
      }
    };

    // ─── ВАЛИДАЦИЯ ЗАКАЗА перед отправкой ────────────────────────────────────
    // Особенно важно для режима «Вручную» — там данные не проходят парсер.
    // Возвращает массив ошибок (пустой = всё ок).
    const ALLOWED_MARKETPLACE_HOSTS = [
      'pinduoduo.com', 'yangkeduo.com', 'goofish.com', 'xiaohongshu.com',
      'poizon.com', 'dewu.com', 'taobao.com', 'tmall.com', '1688.com', 'jd.com', 'xianyu.com',
      'zalando.pl', 'zalando.de', 'zalando.com', 'zalando-lounge.pl', 'asos.com', 'farfetch.com',
      'aboutyou.com', 'aboutyou.de', 'sneakerstudio.com', 'endclothing.com', 'ssense.com',
      'wildberries.ru', 'wildberries.by', 'ozon.ru', 'lamoda.ru', 'lamoda.by',
      'amazon.com', 'amazon.de', 'amazon.co.uk', 'ebay.com', 'aliexpress.com', 'aliexpress.ru',
      'shein.com', 'temu.com', 'h-m.com', 'hm.com', 'uniqlo.com',
    ];
    // Разумные диапазоны цены по валюте (в исходной валюте)
    const PRICE_RANGES = {
      CNY: [10, 50000], USD: [3, 5000], EUR: [3, 5000], GBP: [3, 5000],
      RUB: [100, 500000], BYN: [3, 15000], PLN: [10, 20000],
      JPY: [300, 500000], KRW: [3000, 5000000],
    };
    // Проверка заказа: только возвращает ошибки, ни о чём не спрашивает. Вопросы задаёт orderSoftQuestions.
    function validateOrderBeforeSubmit(order, opts = {}) {
      const errors = [];
      if (!order) { errors.push('Нет данных заказа'); return errors; }

      // 1. Цена
      const price = parseFloat(order.price);
      if (!isFinite(price) || price <= 0) {
        errors.push('Укажите цену товара (число > 0)');
      } else {
        const range = opts.checkPriceRange ? PRICE_RANGES[order.currency] : null;
        if (range && (price < range[0] || price > range[1])) {
          errors.push(`Цена ${price} ${currencyWords(order.currency)} выглядит странно: обычно от ${range[0]} до ${range[1]}. Проверьте цену и валюту`);
        }
      }

      // 2. Валюта
      if (!order.currency) errors.push('Выберите валюту');

      // 3. Вес
      const weight = parseFloat(order.weight);
      if (!isFinite(weight) || weight <= 0) {
        errors.push('Укажите вес (> 0 кг)');
      } else if (weight < 0.05) {
        errors.push('Вес слишком маленький (минимум 0.05 кг)');
      } else if (weight > 30) {
        errors.push('Вес слишком большой (максимум 30 кг — мы не возим грузовые)');
      }

      // 4. Категория
      if (!order.category) errors.push('Выберите наименование товара');

      // 5. Страна
      if (!order.country) errors.push('Выберите страну площадки');

      // 6. URL — если введён, должен быть валидным http(s)://
      const url = (order.url || '').trim();
      if (url) {
        try {
          const u = new URL(url);
          if (u.protocol !== 'http:' && u.protocol !== 'https:') {
            errors.push('Ссылка должна начинаться с http:// или https://');
          }
        } catch {
          errors.push('Ссылка не похожа на валидный URL');
        }
      }

      return errors;
    }

    const CURRENCY_WORDS = { CNY: 'в юанях', USD: 'в долларах', EUR: 'в евро', GBP: 'в фунтах', RUB: 'в российских рублях', BYN: 'в белорусских рублях', PLN: 'в злотых', JPY: 'в иенах', KRW: 'в вонах' }; // design-ok: коды валют
    const currencyWords = (code) => CURRENCY_WORDS[code] || 'в другой валюте';
    const COUNTRY_DEFAULT_CURRENCY = { CN: 'CNY', PL: 'PLN', DE: 'EUR', UK: 'GBP', US: 'USD', RU: 'RUB', BY: 'BYN', JP: 'JPY', KR: 'KRW', EU: 'EUR' }; // design-ok: коды валют
    const COUNTRY_WORDS = { CN: 'Китая', PL: 'Польши', DE: 'Германии', UK: 'Великобритании', US: 'США', RU: 'России', BY: 'Беларуси', JP: 'Японии', KR: 'Кореи', EU: 'Европы' };

    // Вопросы по вещи, которую клиент ввёл сам: незнакомая площадка и необычная валюта. Заказ они не блокируют.
    function orderSoftQuestions(order) {
      const questions = [];
      try {
        const host = new URL((order.url || '').trim()).hostname.toLowerCase().replace(/^www\./, '');
        if (!ALLOWED_MARKETPLACE_HOSTS.some(h => host === h || host.endsWith('.' + h))) {
          questions.push(`Площадки ${host} нет в нашем списке. Продолжить?`);
        }
      } catch (_) {}
      const expected = COUNTRY_DEFAULT_CURRENCY[order.country];
      if (expected && order.currency && expected !== order.currency) {
        questions.push(`На площадках из ${COUNTRY_WORDS[order.country]} цены обычно ${currencyWords(expected)}, а у вещи цена ${currencyWords(order.currency)}. Продолжить?`);
      }
      return questions;
    }
    function getCategoryDefaultWeight(specific) {
      const it = CATEGORY_MAP.find(c => c.value === specific);
      return it ? it.defaultWeight : null;
    }
    // Подбираем option в селекте по значению. Если LLM вернул широкую категорию ("Обувь"),
    // подставляем первое наименование с тем же broad. Если ничего не найдено — возвращает null.
    function findCategoryOption(selectEl, raw) {
      if (!selectEl || !raw) return null;
      const opts = Array.from(selectEl.options);
      const exact = opts.find(o => o.value === raw);
      if (exact) return exact;
      // Сравним без регистра
      const ci = opts.find(o => o.value.toLowerCase() === String(raw).toLowerCase());
      if (ci) return ci;
      // Если raw = широкая категория — берём первое наименование с таким broad
      const broadMatch = opts.find(o => o.dataset && o.dataset.broad === raw);
      if (broadMatch) return broadMatch;
      return null;
    }

    // ==================== PREMIUM CODES & CONSTANTS ====================
    // PVS_DATA is loaded from /js/pvz-data.js
    const PVS_DATA = window.PVS_DATA || {};

    const FORTUNE_REWARDS = [
      { text: '5 ❄️', type: 'ice', value: 5, color: '#3A86F0', weight: 40 },
      { text: '10 ❄️', type: 'ice', value: 10, color: '#00F2FE', weight: 25 },
      { text: '20 ❄️', type: 'ice', value: 20, color: '#7000FF', weight: 10 },
      { text: 'Скидка 5%', type: 'promo', value: 'ICE5', color: '#FF007F', weight: 10 },
      { text: 'Скидка 10%', type: 'promo', value: 'ICE10', color: '#FF7F00', weight: 5 },
      { text: 'Доставка 0', type: 'delivery', value: 'FREE', color: '#00FF7F', weight: 5 },
      { text: 'Повезет завтра', type: 'try_again', value: null, color: '#7F7F7F', weight: 5 }
    ];

    function getFortuneSpinCooldown() {
      const lastSpin = window.userSettings?.last_fortune_spin;
      if (!lastSpin) return 0;
      const elapsed = Date.now() - new Date(lastSpin).getTime();
      const cooldown = 24 * 60 * 60 * 1000;
      return Math.max(0, cooldown - elapsed);
    }

    function getAISizeRecommendation(category, height, weight, measure, brand = '') {
      if (!height && !weight && !measure) return null;
      
      const isShoes = ['Обувь', 'Кеды', 'Кроссовки', 'Ботинки', 'Сланцы', 'shoes', 'sneakers', 'boots', 'sandals'].some(keyword => 
        category.toLowerCase().includes(keyword.toLowerCase())
      );
      
      if (isShoes) {
        if (measure) {
          const cm = parseFloat(measure);
          let eu = 35 + Math.round((cm - 22) * 1.5);
          let us = 4 + Math.round((cm - 22) * 1.0);
          return `Рекомендуем размер **EU ${eu}** / **US ${us}** (длина стельки ${cm} см).`;
        }
        return `Укажите длину стельки в см для точного подбора обуви.`;
      }
      
      if (height && weight) {
        const h = parseInt(height);
        const w = parseFloat(weight);
        
        let size = 'M';
        if (h < 165 && w < 55) size = 'XS';
        else if (h < 172 && w < 65) size = 'S';
        else if (h < 178 && w < 75) size = 'M';
        else if (h < 185 && w < 85) size = 'L';
        else if (h < 192 && w < 95) size = 'XL';
        else size = 'XXL';
        
        let advice = `Рекомендуем размер **${size}** на основе вашего роста (${h} см) и веса (${w} кг).`;
        if (brand) {
          advice += ` Внимание: бренд ${brand} может маломерить, если сомневаетесь — берите на размер больше.`;
        }
        return advice;
      }
      
      return `Заполните рост и вес (для одежды) или стельку (для обуви) для автоподбора размера.`;
    }

    async function showWheelOfFortuneModal() {
      // Колесо закрыто, пока не продумана механика (сервер тоже не крутит: миграция 20261031100000_close_fortune_wheel)
      window.UI.toast('Колесо удачи пока закрыто');
      return;
      if (!window.userId) { window.requireAuth('Авторизуйтесь, чтобы крутить Колесо Фортуны и выигрывать призы!'); return; }
      const cd = getFortuneSpinCooldown();
      if (cd > 0) {
        glassToast('Колесо Фортуны доступно один раз в 24 часа!', { kind: 'error' });
        return;
      }

      tgUtil.haptic('impact');

      const modal = document.createElement('div');
      modal.className = 'full-screen-modal-overlay page-enter';
      modal.id = 'fortuneWheelModal';
      modal.innerHTML = `
        <div class="full-screen-modal-header">
          <button id="closeFortuneModalBtn" type="button" class="global-back-btn">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <div class="flex-1 min-w-0">
            <h3 class="text-white font-bold text-base truncate">Колесо Удачи</h3>
            <p class="text-cyan-400 text-[10px]">Ежедневный бонус ICE LOGIX</p>
          </div>
        </div>

        <div class="full-screen-modal-body flex flex-col items-center justify-between py-6" id="fortuneModalBody">
          <div class="text-center">
            <p id="fortuneStatusText" class="text-white/80 text-sm font-semibold">Испытайте вашу удачу!</p>
            <p class="text-white/40 text-xs mt-1">Крутите колесо и получайте баллы и скидки</p>
          </div>

          <div class="relative w-[300px] h-[300px] my-4 flex items-center justify-center">
            <canvas id="fortuneWheelCanvas" width="300" height="300" class="w-[300px] h-[300px]"></canvas>
          </div>

          <button id="startFortuneSpinBtn" class="btn-primary w-full max-w-sm py-4 rounded-2xl font-bold text-sm transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg" style="background: linear-gradient(135deg, var(--ice-primary), #4DA3FF); border: none;">
            🔮 ЗАПУСТИТЬ КОЛЕСО!
          </button>
        </div>
      `;
      document.body.appendChild(modal);

      const canvas = document.getElementById('fortuneWheelCanvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      const drawWheel = (rotation) => {
        const size = 300;
        const radius = size / 2;
        ctx.clearRect(0, 0, size, size);
        
        ctx.save();
        ctx.translate(radius, radius);
        ctx.rotate(rotation);
        
        const N = FORTUNE_REWARDS.length;
        const segmentAngle = (2 * Math.PI) / N;
        
        for (let i = 0; i < N; i++) {
          const r = FORTUNE_REWARDS[i];
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, radius - 10, i * segmentAngle, (i + 1) * segmentAngle);
          ctx.closePath();
          
          const grad = ctx.createRadialGradient(0, 0, 10, 0, 0, radius);
          grad.addColorStop(0, '#0F172A');
          grad.addColorStop(1, r.color);
          ctx.fillStyle = grad;
          ctx.fill();
          
          ctx.strokeStyle = 'rgba(255,255,255,0.2)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          
          ctx.save();
          ctx.rotate(i * segmentAngle + segmentAngle / 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 11px Nunito';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(0,0,0,0.6)';
          ctx.shadowBlur = 4;
          ctx.fillText(r.text, radius - 25, 0);
          ctx.restore();
        }
        
        ctx.restore();
        
        ctx.beginPath();
        ctx.arc(radius, radius, 22, 0, 2 * Math.PI);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        
        ctx.beginPath();
        ctx.arc(radius, radius, 8, 0, 2 * Math.PI);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(radius - 10, 10);
        ctx.lineTo(radius + 10, 10);
        ctx.lineTo(radius, 28);
        ctx.closePath();
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      };

      let currentRotation = 0;
      drawWheel(currentRotation);

      const closeModal = () => modal.remove();
      document.getElementById('closeFortuneModalBtn').onclick = closeModal;

      const spinBtn = document.getElementById('startFortuneSpinBtn');
      if (spinBtn) {
        spinBtn.onclick = async () => {
          spinBtn.disabled = true;
          spinBtn.innerText = 'Крутится...';
          spinBtn.style.opacity = '0.7';
          const closeBtn = document.getElementById('closeFortuneModalBtn');
          if (closeBtn) closeBtn.style.display = 'none';

          // Приз выбирает и начисляет сервер (spin_fortune_wheel), колесо только докручивается до него
          const { data: spin, error: spinErr } = await supabaseClient.rpc('spin_fortune_wheel');
          if (spinErr || !spin) {
            glassToast(spinErr?.message || 'Не получилось крутануть колесо', { kind: 'error' });
            spinBtn.disabled = false;
            spinBtn.innerText = 'Закрыть';
            spinBtn.style.opacity = '1';
            spinBtn.onclick = closeModal;
            if (closeBtn) closeBtn.style.display = '';
            return;
          }
          const targetIndex = Math.min(Math.max(Number(spin.index) || 0, 0), FORTUNE_REWARDS.length - 1);

          const N = FORTUNE_REWARDS.length;
          const segmentAngle = (2 * Math.PI) / N;
          const stopAngle = (1.5 * Math.PI) - (targetIndex + 0.5) * segmentAngle + (10 * Math.PI);

          let startTime = null;
          const duration = 4000;
          let lastSpunSegment = -1;

          const animate = async (timestamp) => {
            if (!startTime) startTime = timestamp;
            const elapsed = timestamp - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const easeOut = 1 - Math.pow(1 - progress, 3);
            currentRotation = easeOut * stopAngle;
            
            const currentSegment = Math.floor(((1.5 * Math.PI - currentRotation) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) / segmentAngle);
            if (currentSegment !== lastSpunSegment) {
              tgUtil.haptic('light');
              lastSpunSegment = currentSegment;
            }

            drawWheel(currentRotation);

            if (progress < 1) {
              requestAnimationFrame(animate);
            } else {
              tgUtil.haptic('success');
              
              try {
                const money = (v) => (typeof window.formatBYN === 'function' ? window.formatBYN(v) : String(v));
                let resultText = '';

                if (spin.type === 'ice') {
                  window.setUserBalance(spin.balance);
                  resultText = `Выигрыш ${money(spin.value)} уже на балансе`;
                } else if (spin.type === 'promo') {
                  resultText = `Промокод на ${spin.value}%: ${spin.promo_code}`;
                } else if (spin.type === 'delivery') {
                  resultText = 'Бесплатная доставка на следующий заказ';
                } else {
                  resultText = 'В этот раз мимо. Попробуйте завтра';
                }

                window.userSettings = spin.settings || window.userSettings;

                const statusTextEl = document.getElementById('fortuneStatusText');
                if (statusTextEl) {
                  statusTextEl.innerHTML = `<span class="text-green-400 font-bold">${resultText}</span>`;
                  statusTextEl.classList.add('scale-105');
                }
                
                spinBtn.innerText = 'Отлично!';
                spinBtn.disabled = false;
                spinBtn.style.opacity = '1';
                spinBtn.onclick = () => {
                  closeModal();
                  renderCurrentScreen();
                };

              } catch (dbErr) {
                console.error('Error saving fortune reward:', dbErr);
                glassToast('Ошибка награды: ' + dbErr.message, { kind: 'error' });
                spinBtn.innerText = 'Закрыть';
                spinBtn.disabled = false;
                spinBtn.onclick = closeModal;
              }
            }
          };

          requestAnimationFrame(animate);
        };
      }
    }

    window.onTelegramAuth = async function(user) {
      const errEl = document.getElementById('authErrorMsg');
      if(errEl) errEl.classList.add('hidden');
      try {
        const res = await fetch((window.ICELOGIX_FN_URL ? window.ICELOGIX_FN_URL('telegram-auth') : 'https://vrvwdagjpttvfvjanbwq.supabase.co/functions/v1/telegram-auth'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ widgetData: user })
        });
        const data = await res.json();
        if (data.ok && data.session) {
          await supabaseClient.auth.setSession({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
          const overlay = document.querySelector('.fixed.inset-0.bg-black\\/90');
          if (overlay && typeof handleAuthSuccess === 'function') await handleAuthSuccess(overlay);
          else location.reload();
        } else {
          throw new Error(data.error || 'Ошибка входа');
        }
      } catch(e) {
        if(errEl) {
          errEl.textContent = e.message || 'Ошибка Telegram Widget';
          errEl.classList.remove('hidden');
        } else {
          tgUtil.alert(e.message || 'Ошибка Telegram Widget');
        }
      }
    };

    let tg = null, userId = null, userName = 'Гость', userAvatarUrl = null, isOwner = false, supabaseClient = null;
    let isRegistered = false;
    let balance = 0;
    try {
      const _cu = localStorage.getItem('ice_cached_user');
      if (_cu) {
        const _parsed = JSON.parse(_cu);
        if (_parsed) {
          if (_parsed.isRegistered) isRegistered = true;
          if (_parsed.userId) userId = _parsed.userId;
          if (_parsed.userName) userName = _parsed.userName;
          if (_parsed.balance !== undefined) balance = _parsed.balance;
          if (_parsed.userAvatarUrl) userAvatarUrl = _parsed.userAvatarUrl;
          if (_parsed.isOwner !== undefined) isOwner = _parsed.isOwner;
        }
      }
    } catch(e) {}
    window._currentAppliedTheme = 'dark';

    Object.defineProperty(window, 'userId', {
      get() { return userId; },
      set(val) { userId = val; }
    });
    let adminAuthenticated = false;
    window.adminCache = null;
    window.invalidateAdminCache = function() {
      window.adminCache = null;
    };
    let currentTab = 'home', previousTab = null, currentSubScreen = null;

    // ==================== Telegram WebApp native helpers ====================
    // Wraps Telegram.WebApp APIs with graceful fallback to browser primitives.
    // Use tgUtil.alert / tgUtil.confirm / tgUtil.haptic / tgUtil.popup throughout the app.
    const tgUtil = {
      get _tg() { return window.Telegram?.WebApp || null; },

      alert(message, callback) {
        const msg = String(message ?? '');
        const kind = _guessKind(msg);
        const body = _stripLeadEmoji(msg);
        try {
          glassModal({ kind, message: body }).then(() => { if (typeof callback === 'function') callback(); });
          return;
        } catch (_) {}
        const w = this._tg;
        if (w?.showAlert) {
          try { w.showAlert(msg, callback); return; } catch {}
        }
        window.alert(msg);
        if (typeof callback === 'function') callback();
      },

      confirm(message) {
        const msg = String(message ?? '');
        return new Promise((resolve) => {
          try {
            glassModal({
              kind: 'confirm',
              message: _stripLeadEmoji(msg),
              buttons: [
                { id: 'cancel', label: 'Отмена', variant: 'ghost' },
                { id: 'ok',     label: 'Продолжить', variant: 'primary' },
              ],
            }).then((id) => resolve(id === 'ok'));
            return;
          } catch (_) {}
          const w = this._tg;
          if (w?.showConfirm) {
            try { w.showConfirm(msg, (ok) => resolve(!!ok)); return; } catch {}
          }
          resolve(window.confirm(msg));
        });
      },

      // Вибрация выключена по умолчанию, включается в Настройки → Вид (localStorage ice_haptics = '1')
      haptic(type) {
        let on = false;
        try { on = localStorage.getItem('ice_haptics') === '1'; } catch (_) {}
        const h = on ? this._tg?.HapticFeedback : null;
        if (!h) return;
        try {
          if (type === 'selection') h.selectionChanged();
          else if (type === 'success' || type === 'error' || type === 'warning') h.notificationOccurred(type);
          else h.impactOccurred(['light', 'medium', 'heavy', 'rigid', 'soft'].includes(type) ? type : 'light');
        } catch (_) {}
      },

      // Rich popup with up to 3 buttons — uses our glass modal by default.
      popup(opts) {
        return new Promise((resolve) => {
          try {
            const o = opts || {};
            const kind = o.kind || _guessKind(o.message || o.title || '');
            const buttons = (Array.isArray(o.buttons) && o.buttons.length)
              ? o.buttons.map((b) => ({
                  id: b.id || b.text || 'ok',
                  label: b.text || b.label || 'OK',
                  variant: b.type === 'destructive' ? 'danger' : (b.type === 'cancel' ? 'ghost' : 'primary'),
                }))
              : [{ id: 'ok', label: 'Понятно', variant: 'primary' }];
            glassModal({ kind, title: o.title, message: _stripLeadEmoji(o.message || ''), buttons }).then((id) => resolve(id || null));
            return;
          } catch (_) {}
          const w = this._tg;
          if (w?.showPopup) {
            try { w.showPopup(opts, (id) => resolve(id ?? null)); return; } catch {}
          }
          window.alert(opts?.message || opts?.title || '');
          resolve(null);
        });
      },

      // Non-blocking toast notification (auto-dismisses).
      toast(message, opts = {}) {
        try { glassToast(message, opts); } catch {}
      },

      // Telegram's offClick(cb) removes a listener by reference (=== comparison).
      // We must remember the exact handler we registered, otherwise the listener
      // accumulates on each call and every back-button tap fires N times.
      _bbHandler: null,
      _mbHandler: null,

      // Wires Telegram's native BackButton in the header. Replaces in-page back UI.
      setBackButton(handler) {
        const bb = this._tg?.BackButton;
        if (!bb) return;
        try {
          if (this._bbHandler) bb.offClick(this._bbHandler);
          this._bbHandler = null;
          if (handler) {
            this._bbHandler = handler;
            bb.onClick(handler);
            bb.show();
          } else {
            bb.hide();
          }
        } catch {}
      },

      // Wires Telegram's native MainButton (sticky bottom button).
      setMainButton({ text, onClick, color, textColor, isLoading } = {}) {
        const mb = this._tg?.MainButton;
        if (!mb) return;
        try {
          if (this._mbHandler) mb.offClick(this._mbHandler);
          this._mbHandler = null;
          if (!text || !onClick) { mb.hide(); return; }
          mb.setText(text);
          if (color) mb.color = color;
          if (textColor) mb.textColor = textColor;
          if (isLoading) mb.showProgress(false); else mb.hideProgress();
          this._mbHandler = onClick;
          mb.onClick(onClick);
          mb.enable();
          mb.show();
        } catch {}
      },

      hideMainButton() {
        const mb = this._tg?.MainButton;
        try {
          mb?.hide();
          if (this._mbHandler && mb) mb.offClick(this._mbHandler);
          this._mbHandler = null;
        } catch {}
      },

      // CloudStorage with localStorage fallback.
      async cloudGet(key) {
        const cs = this._tg?.CloudStorage;
        if (cs?.getItem) {
          return new Promise((resolve) => {
            try { cs.getItem(key, (err, value) => resolve(err ? null : (value ?? null))); }
            catch { resolve(null); }
          });
        }
        try { return localStorage.getItem(key); } catch { return null; }
      },
      async cloudSet(key, value) {
        const cs = this._tg?.CloudStorage;
        if (cs?.setItem) {
          return new Promise((resolve) => {
            try { cs.setItem(key, String(value ?? ''), (err) => resolve(!err)); }
            catch { resolve(false); }
          });
        }
        try { localStorage.setItem(key, String(value ?? '')); return true; } catch { return false; }
      },
      async cloudRemove(key) {
        const cs = this._tg?.CloudStorage;
        if (cs?.removeItem) {
          return new Promise((resolve) => {
            try { cs.removeItem(key, (err) => resolve(!err)); }
            catch { resolve(false); }
          });
        }
        try { localStorage.removeItem(key); return true; } catch { return false; }
      },
      openLink(url) {
        if (!url) return;
        try { if (!/^(https?|tg):$/i.test(new URL(String(url), location.href).protocol)) return; } catch (_) { return; }
        try {
          const w = this._tg;
          if (window.isTelegramEnvironment && w?.openLink) {
            w.openLink(url);
            return;
          }
        } catch (_) {}
        window.open(url, '_blank', 'noopener,noreferrer');
      },
      openTelegramLink(url) {
        if (!url) return;
        try { if (!/^(https?|tg):$/i.test(new URL(String(url), location.href).protocol)) return; } catch (_) { return; }
        try {
          const w = this._tg;
          if (window.isTelegramEnvironment && w?.openTelegramLink) {
            w.openTelegramLink(url);
            return;
          }
        } catch (_) {}
        window.open(url, '_blank', 'noopener,noreferrer');
      },
    };
    window.tgUtil = tgUtil;
    // ==================== /Telegram WebApp native helpers ====================

    let adminOrdersMode = 'active'; // 'active' или 'archived'
    let adminOrdersPage = 1;
let adminOrdersFilter = 'all';
let adminOrdersTotalPages = 1;
    let userLimits = { dailyCount: 0, lastDate: null, isTrusted: false };
    let userPaidOrdersCount = 0;
    
    const ALL_COUNTRIES = [
      { code: 'CN', name: 'Китай', platforms: 'Poizon, Taobao, 1688', flag: '🇨🇳', desc: 'Огромный выбор, лучшие цены на оригиналы', active: true },
      { code: 'RU', name: 'Россия', platforms: 'WB, Ozon, Lamoda', flag: '🇷🇺', desc: 'Сверхбыстрая доставка, без пошлин ЕАЭС', active: false },
      { code: 'EU', name: 'Евросоюз', platforms: 'Zalando, ASOS, Farfetch', flag: '🇪🇺', desc: '100% оригинальные европейские коллекции', active: false },
      { code: 'US', name: 'США', platforms: 'StockX, eBay, Amazon', flag: '🇺🇸', desc: 'Доставка брендовых вещей из-за океана', active: false },
      { code: 'TR', name: 'Турция', platforms: 'Trendyol, Zara, H&M', flag: '🇹🇷', desc: 'Выгодный шопинг из турецких магазинов', active: false },
      { code: 'JP', name: 'Япония', platforms: 'Mercari, Yahoo, Rakuten', flag: '🇯🇵', desc: 'Уникальные товары и аукционы Японии', active: false },
      { code: 'KR', name: 'Южная Корея', platforms: 'Kream, Musinsa, Coupang', flag: '🇰🇷', desc: 'Корейская мода и косметика напрямую', active: false },
      { code: 'VN', name: 'Вьетнам', platforms: 'Shopee, Lazada, Tiki', flag: '🇻🇳', desc: 'Доступные цены из местных маркетплейсов', active: false },
      { code: 'AE', name: 'ОАЭ', platforms: 'Amazon, Noon, Ounass', flag: '🇦🇪', desc: 'Доставка из торговых центров и сайтов Дубая', active: false }
    ];

    const LIMITS_CONFIG = {
      guest: { manual: 3, ai: 1 },
      registered: {
        manual: Infinity,
        ai: (ordersCount) => {
          if (ordersCount >= 7) return 50;
          if (ordersCount >= 3) return 30;
          if (ordersCount >= 1) return 15;
          return 3;
        }
      }
    };

    const tgCloudStorage = {
      setItem(key, val) {
        return new Promise((resolve) => {
          try {
            const tg = window.Telegram?.WebApp;
            if (tg?.CloudStorage?.setItem) {
              tg.CloudStorage.setItem(key, String(val), (err, success) => {
                resolve(success);
              });
            } else {
              resolve(false);
            }
          } catch (e) {
            resolve(false);
          }
        });
      },
      getItem(key) {
        return new Promise((resolve) => {
          try {
            const tg = window.Telegram?.WebApp;
            if (tg?.CloudStorage?.getItem) {
              tg.CloudStorage.getItem(key, (err, val) => {
                resolve(val || null);
              });
            } else {
              resolve(null);
            }
          } catch (e) {
            resolve(null);
          }
        });
      }
    };

    async function getGuestLimitData() {
      const today = new Date().toDateString();
      const tgUserId = window.Telegram?.WebApp?.initDataUnsafe?.user?.id || 'browser';
      const cloudKey = `ice_guest_limit_data_${tgUserId}`;
      const localKey = 'ice_guest_limit_data';
      
      let data = null;
      try {
        const raw = localStorage.getItem(localKey);
        if (raw) data = JSON.parse(raw);
      } catch (e) {}
      
      if (window.Telegram?.WebApp?.CloudStorage) {
        try {
          const cloudRaw = await tgCloudStorage.getItem(cloudKey);
          if (cloudRaw) {
            const cloudData = JSON.parse(cloudRaw);
            if (!data || (cloudData.date === today && data.date !== today) || (cloudData.date === today && cloudData.ai_count > data.ai_count)) {
              data = cloudData;
            }
          }
        } catch (e) {}
      }
      
      if (!data || data.date !== today) {
        data = {
          date: today,
          manual_count: 0,
          ai_count: 0
        };
      }
      return data;
    }

    async function saveGuestLimitData(data) {
      const tgUserId = window.Telegram?.WebApp?.initDataUnsafe?.user?.id || 'browser';
      const cloudKey = `ice_guest_limit_data_${tgUserId}`;
      const localKey = 'ice_guest_limit_data';
      
      const raw = JSON.stringify(data);
      try {
        localStorage.setItem(localKey, raw);
      } catch (e) {}
      
      if (window.Telegram?.WebApp?.CloudStorage) {
        try {
          await tgCloudStorage.setItem(cloudKey, raw);
        } catch (e) {}
      }
    }

    async function getCalculatorLimits() {
      const today = new Date().toDateString();
      
      if (!userId) {
        const guestData = await getGuestLimitData();
        const maxManual = LIMITS_CONFIG.guest.manual;
        const maxAi = LIMITS_CONFIG.guest.ai;
        
        return {
          isRegistered: false,
          manual: {
            current: guestData.manual_count,
            max: maxManual,
            remaining: Math.max(0, maxManual - guestData.manual_count),
            allowed: guestData.manual_count < maxManual
          },
          ai: {
            current: guestData.ai_count,
            max: maxAi,
            remaining: Math.max(0, maxAi - guestData.ai_count),
            allowed: guestData.ai_count < maxAi
          }
        };
      } else {
        let currentCount = userLimits.dailyCount;
        let lastDate = userLimits.lastDate;
        if (lastDate !== today) {
          currentCount = 0;
          userLimits.dailyCount = 0;
          userLimits.lastDate = today;
          try {
            await supabaseClient.from('users').update({ daily_requests_count: 0, last_request_date: new Date().toISOString() }).eq('user_id', userId);
          } catch (e) {}
        }
        
        const ordersCount = userPaidOrdersCount || 0;
        const maxAi = LIMITS_CONFIG.registered.ai(ordersCount);
        
        return {
          isRegistered: true,
          ordersCount,
          manual: {
            current: 0,
            max: Infinity,
            remaining: Infinity,
            allowed: true
          },
          ai: {
            current: currentCount,
            max: maxAi,
            remaining: Math.max(0, maxAi - currentCount),
            allowed: currentCount < maxAi
          }
        };
      }
    }

    async function incrementLimitCount(mode) {
      const today = new Date().toDateString();
      if (!userId) {
        const guestData = await getGuestLimitData();
        if (mode === 'manual') {
          guestData.manual_count++;
        } else {
          guestData.ai_count++;
        }
        await saveGuestLimitData(guestData);
      } else {
        if (mode === 'manual') return;
        userLimits.dailyCount++;
        userLimits.lastDate = today;
        try {
          await supabaseClient.from('users').update({ daily_requests_count: userLimits.dailyCount, last_request_date: new Date().toISOString() }).eq('user_id', userId);
        } catch (e) {}
      }
    }

    async function fetchUserPaidOrdersCount() {
      if (!userId) {
        userPaidOrdersCount = 0;
        return;
      }
      try {
        const { count, error } = await supabaseClient
          .from('orders')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId)
          .not('status', 'in', '(cancelled,pending)');
        if (!error && count !== null) {
          userPaidOrdersCount = count;
        }
      } catch (e) {
        console.error('Error fetching paid orders count:', e);
      }
    }
    let appliedPromo = null;
    let userReferralCode = null;
    let wishlist = new Set();
    window.wishlist = wishlist;
    let productsPage = 1;
    let productsFilter = { category: 'all', brand: 'all', sort: 'new' };
    let productsTotalPages = 1;
    let isLoadingMoreProducts = false;
    
    // AI Legit check state
    window.legitPhotos = [];
    window.legitResult = null;

    // Global key for Edge Function calls (Authorization header)
    const SUPABASE_ANON_KEY = 'sb_publishable_Lg_XPmJiyjEfJ3HBZdridA_y6oozpr3';

    // ─── ФИНАЛЬНАЯ МОДАЛКА-ПРЕВЬЮ ПЕРЕД СОХРАНЕНИЕМ ───────────────────────────
    // Показывает: фото-кандидат (image confirmation), сравнение цены с рынком,
    // полный обзор заказа. Возвращает Promise<boolean> — true если пользователь подтвердил.
    function _ipMoneyFmt(v) { return window.moneyText(Math.round(Number(v || 0) * 100) / 100); }
    function showOrderPreviewModal(order) {
      return new Promise((resolve) => {
        const title = order?.title || '';
        const brand = order?.brand || '';
        const marketplace = order?.marketplaceName || order?.marketplace || '';
        const price = Number(order?.price || 0);
        const currency = order?.currency || '';
        const size = order?.size || '';
        const country = order?.country || '';
        const weight = Number(order?.weight || 0);
        const totalByn = Number(order?.total_byn ?? order?.total ?? 0);
        const discount = Number(order?.discountAmount || 0);

        const _esc = (s) => String(s == null ? '' : s).replace(/[&<>"'\/]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','/':'&#x2F;'}[c]));

        const overlay = document.createElement('div');
        overlay.className = 'fixed inset-0 z-[9999] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4';
        overlay.innerHTML = `
          <div class="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 border border-white/10 shadow-2xl">
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-lg font-bold text-white"><span class="ix"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/></svg></span> Проверьте заказ</h3>
              <button id="ipClose" class="text-white/60 hover:text-white text-2xl leading-none">×</button>
            </div>

            <div id="ipMatchPanel" class="bg-white/5 border border-white/10 rounded-xl p-3 mb-3 hidden">
              <p class="text-xs text-white/60 mb-2"><span class="ix"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></span> Похоже на этот товар:</p>
              <div class="flex gap-3 items-center">
                <img id="ipMatchImg" src="" class="w-20 h-20 rounded-lg object-cover bg-white/10 hidden">
                <div class="flex-1 min-w-0">
                  <p id="ipMatchTitle" class="text-sm text-white font-medium truncate"></p>
                  <p id="ipMatchPrice" class="text-xs text-cyan-400 mt-1"></p>
                  <a id="ipMatchLink" href="#" target="_blank" class="text-xs text-blue-400 hover:underline truncate block">Открыть <span class="ix"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg></span></a>
                </div>
              </div>
            </div>

            <div id="ipPriceWarn" class="bg-orange-500/15 border border-orange-400/30 rounded-xl p-3 mb-3 text-sm text-orange-100 hidden"></div>

            <div class="bg-white/5 rounded-xl p-3 mb-3 space-y-1.5 text-sm">
              <div class="flex justify-between"><span class="text-white/60">Товар:</span><span class="text-white text-right ml-2">${_esc(title || '—')}</span></div>
              ${brand ? `<div class="flex justify-between"><span class="text-white/60">Бренд:</span><span class="text-white">${_esc(brand)}</span></div>` : ''}
              ${marketplace ? `<div class="flex justify-between"><span class="text-white/60">Площадка:</span><span class="text-white">${_esc(marketplace)}</span></div>` : ''}
              ${size ? `<div class="flex justify-between"><span class="text-white/60">Размер:</span><span class="text-white">${_esc(size)}</span></div>` : ''}
              ${country ? `<div class="flex justify-between"><span class="text-white/60">Страна:</span><span class="text-white">${_esc(country)}</span></div>` : ''}
              ${weight ? `<div class="flex justify-between"><span class="text-white/60">Вес:</span><span class="text-white">${weight.toFixed(2)} кг</span></div>` : ''}
              ${price ? `<div class="flex justify-between"><span class="text-white/60">Цена товара:</span><span class="text-white">${_ipMoneyFmt(price)} ${_esc(currency)}</span></div>` : ''}
              ${totalByn ? `
                <div class="flex justify-between text-base font-bold pt-2 border-t border-white/10 mb-2">
                  <span class="text-white">Итого:</span>
                  <span class="text-cyan-400 inline-flex items-baseline gap-1">${_ipMoneyFmt(totalByn - discount)} ${bynSign()}</span>
                </div>
              ` : ''}
            </div>

            <div class="flex gap-2">
              <button id="ipBack" class="btn-secondary flex-1 bg-white/10 hover: text-white px-4 py-3 rounded-xl text-sm font-semibold"><span class="ix"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg></span> Назад</button>
              <button id="ipConfirm" class="flex-2 bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-xl text-sm font-bold flex-1"><span class="ix ix-success"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg></span> Сохранить заказ</button>
            </div>
          </div>`;
        document.body.appendChild(overlay);

        const finish = (val) => { overlay.remove(); resolve(val); };
        overlay.querySelector('#ipClose').onclick = () => finish(false);
        overlay.querySelector('#ipBack').onclick = () => finish(false);
        overlay.querySelector('#ipConfirm').onclick = () => finish(true);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) finish(false); });

      });
    }

    async function init() {
      console.log("=== ICE LOGIX VERSION: 2026.12.12.web ===");
      try {
        // Fast restore cached user balance and avatar IMMEDIATELY for 0ms rendering
        try {
          const _cached = localStorage.getItem('ice_cached_user');
          if (_cached) {
            const _cu = JSON.parse(_cached);
            if (_cu) {
              if (_cu.balance !== undefined) {
                window.setUserBalance(_cu.balance);
              }
              if (_cu.userName) {
                userName = _cu.userName;
                const _un = document.getElementById('userNameHeader');
                if (_un) _un.innerText = userName;
              }
              if (_cu.userAvatarUrl) {
                userAvatarUrl = _cu.userAvatarUrl;
                const _av = document.getElementById('avatar');
                if (_av && /^https:\/\//i.test(userAvatarUrl)) _av.innerHTML = `<img src="${window._esc(userAvatarUrl)}" class="w-full h-full object-cover">`;
              }
              if (_cu.userId) userId = _cu.userId;
              if (_cu.isOwner !== undefined) isOwner = _cu.isOwner;
              if (_cu.isRegistered) isRegistered = true;
            }
          }
        } catch(e) {}

        // Safe Telegram check
        if (window.Telegram && window.Telegram.WebApp) {
          tg = window.Telegram.WebApp;
          try { tg.ready(); } catch {}
          try { tg.expand(); } catch {}
          // Enable closing-confirmation so accidental swipes don't kill the WebApp mid-checkout.
          try { tg.enableClosingConfirmation?.(); } catch {}
          // Иначе Telegram принимает прокрутку вниз у верха страницы за жест сворачивания.
          // Свернуть приложение по-прежнему можно, смахнув его шапку (так задумано в Telegram).
          try { if (tg.isVersionAtLeast?.('7.7')) tg.disableVerticalSwipes(); } catch {}
          // Шапка, фон и нижняя панель Telegram в цвет фона приложения: чёрный или светлый по теме
          if (typeof window.syncThemeChrome === 'function') window.syncThemeChrome();
          // Mark <body> so CSS hides duplicate in-page back buttons only inside native Telegram Mini App.
          if (window.isTelegramEnvironment && tg?.BackButton) document.body.classList.add('tg-native-back');
          const user = tg.initDataUnsafe?.user;
          if (user) {
            if (!userName || userName === 'Гость') userName = user.first_name || user.username || 'Гость';
            if (!userAvatarUrl && user.photo_url) userAvatarUrl = user.photo_url;
            const _av = document.getElementById('avatar');
            if (_av && userAvatarUrl && /^https:\/\//i.test(userAvatarUrl)) _av.innerHTML = `<img src="${window._esc(userAvatarUrl)}" class="w-full h-full object-cover">`;
          }
        } else {
          console.warn('Telegram WebApp is not available. Running in browser preview mode.');
        }

        // Safe Supabase / self-hosted VPS API check (управляется js/core/api-config.js)
        const SUPABASE_URL = window.ICELOGIX_API_URL || 'https://vrvwdagjpttvfvjanbwq.supabase.co';
        const SUPABASE_ANON_KEY = window.ICELOGIX_API_KEY || 'sb_publishable_Lg_XPmJiyjEfJ3HBZdridA_y6oozpr3';
        
        if (window.supabase) {
          supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
          window.supabaseClient = supabaseClient;
          // У запросов supabase-js есть только then. Код местами пишет query.catch(() => {}) — без этого
          // такая строка падала с «catch is not a function» (оформление заказа обрывалось после записи заказа).
          try {
            [supabaseClient.from('_').select(), supabaseClient.rpc('_')].forEach((b) => {
              let p = Object.getPrototypeOf(b);
              while (p && !Object.prototype.hasOwnProperty.call(p, 'then')) p = Object.getPrototypeOf(p);
              if (p && typeof p.catch !== 'function') {
                p.catch = function (onRejected) { return Promise.resolve(this).catch(onRejected); };
              }
            });
          } catch (_) {}
        } else {
          console.error('Supabase SDK failed to load. Database calls will be disabled.');
        }

        if (supabaseClient) {
          try {
            await loadAppSettings();
          } catch (err) {
            console.error('Error loading app settings:', err);
          }
          // --- STRICT AUTHENTICATION FLOW ---
          let activeSession = null;
          try {
            const { data: { session } } = await supabaseClient.auth.getSession();
            activeSession = session;
            
            if (!activeSession && tg?.initData && localStorage.getItem('ice_logged_out') !== 'true') {
                try {
                    const res = await fetch((window.ICELOGIX_FN_URL ? window.ICELOGIX_FN_URL('telegram-auth') : 'https://vrvwdagjpttvfvjanbwq.supabase.co/functions/v1/telegram-auth'), {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ initData: tg.initData })
                    });
                    const data = await res.json();
                    if (data.ok && data.session) {
                        await supabaseClient.auth.setSession({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
                        activeSession = data.session;
                    }
                } catch(e) { console.error('Telegram Auth Error', e); }
            }
            
            if (activeSession) {
                let uId = null;
                try {
                    // RLS users_read использует app_uid() с поддержкой user_auth_links (Telegram + Email/Google)
                    const { data: profile } = await supabaseClient.from('users').select('user_id').limit(1).maybeSingle();
                    if (profile) uId = profile.user_id;
                } catch (err) {
                    console.warn('Profile lookup failed via app_uid():', err);
                }
                if (!uId) {
                    try {
                        const { data: profileByAuth } = await supabaseClient.from('users').select('user_id').eq('auth_id', activeSession.user.id).maybeSingle();
                        if (profileByAuth) uId = profileByAuth.user_id;
                    } catch (_) {}
                }
                userId = uId || activeSession.user.id;
                isRegistered = true;
                window.isRegistered = true;
            } else {
                // Нет активной сессии — сбрасываем устаревший кэш, чтобы гость видел кнопку «Войти»
                if (window.isWebMode) {
                    isRegistered = false;
                    window.isRegistered = false;
                    userId = null;
                    try { localStorage.removeItem('ice_cached_user'); } catch (_) {}
                }
            }
          } catch (err) {
            console.error('Authentication Flow Error:', err);
          }
          // --- END AUTHENTICATION FLOW ---

          try {
            await loadUserData();
          } catch (err) {
            console.error('Error loading user data:', err);
          }
          try {

          } catch (err) {
            console.error('Error migrating guest cart:', err);
          }
          try {
            await initReferralCode();
          } catch (err) {
            console.error('Error initializing referral code:', err);
          }
          try {
            await loadWishlist();
          } catch (err) {
            console.error('Error loading wishlist:', err);
          }
          try {
            if (typeof updateCartBadge === 'function') await updateCartBadge();
          } catch (err) {
            console.error('Error updating cart badge on init:', err);
          }
        }
        
        if (!isRegistered && !userId) {
          if (!userName) userName = 'Гость';
        }

        attachEventListeners();
        const avatarDiv = document.querySelector('#avatar');
        if (avatarDiv) {
          if (userAvatarUrl) {
            const currentImg = avatarDiv.querySelector('img');
            if (/^https:\/\//i.test(userAvatarUrl) && (!currentImg || currentImg.getAttribute('src') !== userAvatarUrl)) {
              avatarDiv.innerHTML = `<img src="${window._esc(userAvatarUrl)}" class="w-full h-full object-cover">`;
            }
          } else {
            const initial = (userName || 'Гость').charAt(0).toUpperCase();
            if (avatarDiv.innerText !== initial) avatarDiv.innerText = initial;
          }
        }
        const userNameHeader = document.querySelector('#userNameHeader');
        if (userNameHeader && userName && userNameHeader.innerText !== userName) {
          userNameHeader.innerText = userName;
        }
        const logoImg = document.getElementById('logoImg');
        if (logoImg) {
          logoImg.onclick = () => { animateClick(logoImg); switchTab('home'); };
        }
        const userCard = document.getElementById('userCard');
        if (userCard) {
          const targetDisp = isRegistered ? '' : 'none';
          if (userCard.style.display !== targetDisp) userCard.style.display = targetDisp;
        }
        const avatar = document.getElementById('avatar');
        if (avatar) {
          avatar.onclick = () => { animateClick(avatar); switchTab('profile'); };
        }
        // Скрыть баланс, уведомления, настройки для неавторизованных
        const balanceIsland = document.getElementById('balanceIsland');
        if (balanceIsland) {
          const targetDisp = isRegistered ? '' : 'none';
          if (balanceIsland.style.display !== targetDisp) balanceIsland.style.display = targetDisp;
        }
        const globalSearchBtn = document.getElementById('globalSearchBtn');
        if (globalSearchBtn) {
          globalSearchBtn.onclick = () => {
            animateClick(globalSearchBtn);
            switchTab('search');
          };
          const targetDisp = (isRegistered || window.isWebMode) ? '' : 'none';
          if (globalSearchBtn.style.display !== targetDisp) globalSearchBtn.style.display = targetDisp;
        }
        const settingsBtn = document.getElementById('settingsBtn');
        if (settingsBtn) {
          settingsBtn.onclick = () => {
            animateClick(settingsBtn);
            window._settingsInitialTab = 'account';
            switchTab('settings');
          };
          const targetDisp = isRegistered ? '' : 'none';
          if (settingsBtn.style.display !== targetDisp) settingsBtn.style.display = targetDisp;
        }
        const notificationsBtn = document.getElementById('notificationsBtn');
        if (notificationsBtn) {
          notificationsBtn.onclick = () => {
            animateClick(notificationsBtn);
            switchTab('notifications');
          };
          const targetDisp = isRegistered ? '' : 'none';
          if (notificationsBtn.style.display !== targetDisp) notificationsBtn.style.display = targetDisp;
        }
        const loginBtn = document.getElementById('loginBtn');
        const headerRight = document.querySelector('.header-right');
        if (loginBtn) {
          loginBtn.onclick = () => {
            if (window.WebAuth && typeof window.WebAuth.openAuthModal === 'function') {
              window.WebAuth.openAuthModal();
            } else if (typeof showAuthPage === 'function') {
              showAuthPage();
            }
          };
          if (!isRegistered) {
            if (headerRight) {
              headerRight.style.flex = '';
              headerRight.style.justifyContent = '';
            }
            loginBtn.style.display = 'inline-flex';
            loginBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg><span>Войти</span>';
          } else {
            if (headerRight) {
              headerRight.style.flex = '';
              headerRight.style.justifyContent = '';
            }
            loginBtn.style.display = 'none';
          }
        }

        // Прогреваем кэш курсов НБРБ (1 час) — для quickEstimate в списках
        if (window.iceLogixPricing?.warmRates) window.iceLogixPricing.warmRates();
        // Автоматически открываем онбординг для новых пользователей
        if (!localStorage.getItem('ice_onboarding_shown') && window.iceLogixOnboarding) {
          setTimeout(() => window.iceLogixOnboarding.open(), 800);
        }

        // Performance: recover UI if app was backgrounded and content disappeared
        // window._appReady is set to true after first renderCurrentScreen completes
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && window._appReady) {
            const contentDiv = document.getElementById('content');
            if (contentDiv && (!contentDiv.innerHTML || contentDiv.innerHTML.trim().length < 50)) {
              renderCurrentScreen();
            }
          }
        });

        // Performance: handle Telegram WebApp activation/deactivation
        try {
          tg?.onEvent?.('activated', () => {
            if (!window._appReady) return;
            const contentDiv = document.getElementById('content');
            if (contentDiv && (!contentDiv.innerHTML || contentDiv.innerHTML.trim().length < 50)) {
              renderCurrentScreen();
            }
          });
        } catch(e) {}

        // Performance: pre-warm caches on idle so every section opens instantly with 0ms delay
        const _prewarm = () => {
          if (window.CacheDB && window.supabaseClient) {
            // 1. Pre-warm marketplaces
            if (!window.marketplacesCache) {
              supabaseClient.from('marketplaces').select('*').eq('is_active', true).order('sort_order', { ascending: true })
                .then(({ data }) => { if (data) window.marketplacesCache = preprocessMarketplaces(data); }).catch(() => {});
            }
            // 2. Pre-warm popular products
            window.CacheDB.get('popularProducts', async () => {
              const { data: homeProds } = await supabaseClient.from('products').select('*').eq('is_active', true).eq('show_on_home', true).limit(10);
              if (homeProds && homeProds.length > 0) return homeProds;
              const { data } = await supabaseClient.from('products').select('*').eq('is_active', true).limit(10);
              return data;
            }, 600000).catch(() => {});
            // 3. Pre-warm promotions
            window.CacheDB.get('promotions_page', async () => {
              const { data } = await supabaseClient.from('promotions').select('*').eq('is_active', true).order('created_at', { ascending: false }).limit(10);
              return data || [];
            }, 600000).catch(() => {});
            // 4. Pre-warm reports & reviews
            window.CacheDB.get('public_reports_feed', async () => {
              const [{ data: rep }, countRes] = await Promise.all([
                supabaseClient.from('public_reports').select('*').eq('is_active', true).order('created_at', { ascending: false }),
                supabaseClient.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'delivered').catch(() => ({ count: 120 }))
              ]);
              return { data: rep || [], count: countRes?.count || 120 };
            }, 600000).catch(() => {});
            // 6. Pre-warm reviews config
            if (typeof loadReviewsConfig === 'function') loadReviewsConfig().catch(() => {});
            // 7. Notifications & Legit-checks
            if (userId) {
              supabaseClient.from('user_notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(50)
                .then(({ data }) => {
                  if (data) {
                    try { localStorage.setItem('ice_cached_notifs_' + userId, JSON.stringify(data)); } catch(e) {}
                    const unread = data.filter(n => !n.is_read);
                    const badge = document.getElementById('notifBadge');
                    if (badge && unread.length > 0) {
                      badge.textContent = unread.length > 99 ? '99+' : unread.length;
                      badge.classList.remove('hidden');
                    }
                  }
                }).catch(() => {});
              window.CacheDB.get('legit_checks_' + userId, async () => {
                const { data } = await supabaseClient.from('legit_check_requests').select('*').eq('user_id', userId).order('created_at', { ascending: false });
                return data || [];
              }, 60000).catch(() => {});
            }

            // 8. Pre-render quick lineup screens into memory cache so 1st click is 0ms
            setTimeout(() => {
              try {
                if (!_tabCache['reports:']) renderReports().then(h => { if (h) _tabCache['reports:'] = { html: h, ts: Date.now() }; }).catch(() => {});
                if (!_tabCache['reviews:']) renderReviews().then(h => { if (h) _tabCache['reviews:'] = { html: h, ts: Date.now() }; }).catch(() => {});
                if (!_tabCache['promo:']) renderPromoPage().then(h => { if (h) _tabCache['promo:'] = { html: h, ts: Date.now() }; }).catch(() => {});
                if (userId && !_tabCache['legitcheck:']) renderLegitCheck().then(h => { if (h) _tabCache['legitcheck:'] = { html: h, ts: Date.now() }; }).catch(() => {});
              } catch(e) {}
            }, 400);
          }
        };
        if ('requestIdleCallback' in window) {
          requestIdleCallback(_prewarm, { timeout: 2000 });
        } else {
          setTimeout(_prewarm, 1500);
        }
      } catch (globalInitErr) {
        console.error('CRITICAL ERROR during init():', globalInitErr);
      } finally {
        // Safe boot without double-rendering or flickering navigation bars
        try {
          const _c = document.getElementById('content');
          const _hasValidContent = _c && _c.innerHTML && _c.innerHTML.includes('marketplaces-capsule') && !_c.innerHTML.includes('Страница не найдена');
          if (!window._homeRenderedOnce || !_hasValidContent) {
            currentTab = 'home';
            switchTab('home');
            window._homeRenderedOnce = true;
          } else {
            currentTab = 'home';
            attachHomeHandlers();
          }
          window._appReady = true;
          dismissSplashScreen();
        } catch (tabErr) {
          console.error('Failed to switch tab to home:', tabErr);
        }

        // Deep-link: ?startapp=review_<order_id> → авто-открытие формы отзыва
        // ?startapp=orders / calc → разделы из команд бота /orders и /calc
        try {
          const sp = tg?.initDataUnsafe?.start_param || new URLSearchParams(location.search).get('tgWebAppStartParam') || '';
          if (sp && sp.indexOf('review_') === 0) {
            const orderId = sp.slice('review_'.length);
            setTimeout(() => { try { openReviewForm(orderId); } catch (e) { console.error('openReviewForm failed:', e); } }, 600);
          } else if (sp.indexOf('rv_want_') === 0) {
            // ?startapp=rv_want_<review_id> → «Расчёт по ссылке» с товаром из отзыва
            const rvId = sp.slice('rv_want_'.length);
            setTimeout(() => { try { window.rvWantSame && window.rvWantSame(rvId); } catch (e) { console.error('rvWantSame failed:', e); } }, 600);
          } else if (sp.indexOf('rv_items_') === 0) {
            // ?startapp=rv_items_<review_id> → экран «Товары из отзыва»
            const rvId = sp.slice('rv_items_'.length);
            setTimeout(() => { try { window.openReviewItems && window.openReviewItems(rvId); } catch (e) { console.error('openReviewItems failed:', e); } }, 600);
          } else if (sp === 'orders') {
            switchTab('profile', 'myOrders');
          } else if (sp === 'calc') {
            switchTab('calculator');
          }
          // Кнопка бота-модератора открывает приложение сразу на экране модерации (только владелец/админ)
          if (new URLSearchParams(location.search).get('desk') === 'moderator' && typeof isOwner !== 'undefined' && isOwner && window.AD) {
            setTimeout(() => { try { AD.open('admin_moderator', {}); } catch (e) { console.error('open moderator failed:', e); } }, 400);
          } else
          // Вернулись из окна поддержки кнопкой «Назад»: открыть админку на прежнем месте без нового ввода код-пароля
          if (window.AD && typeof AD.resume === 'function') AD.resume();
        } catch (dlErr) { console.error('deep-link handling failed:', dlErr); }
      }

      // Watch for category selects to apply 2-step UI enhancement
      try {
        const enhanceAllCategorySelects = () => {
          ['calcCategory', 'orderCategory', 'productCategory'].forEach(enhanceCategoryTwoStep);
        };
        enhanceAllCategorySelects();
        const moEnhance = new MutationObserver(enhanceAllCategorySelects);
        moEnhance.observe(document.body, { childList: true, subtree: true });
      } catch (observerErr) {
        console.error('Failed to initialize category select observer:', observerErr);
      }
    }

    // ФАЗА 1: Загрузка настроек (пауза платежей, реквизиты)
    window.appSettings = null;
    async function loadAppSettings() {
      if (!supabaseClient) return;
      const { data, error } = await supabaseClient.from('app_settings').select('*').eq('id', 1).single();
      if (!error && data) {
        window.appSettings = data;
      }
    }

    async function loadUserData() {
      if (!userId) return;
      
      const { data, error } = await supabaseClient.from('users')
        .select('role, ices_balance, referral_code, referral_count, referral_bonus, daily_requests_count, last_request_date, is_trusted, settings, phone, avatar_url, full_name, username')
        .eq('user_id', userId).maybeSingle();
        
      if (!error && data) {
        isRegistered = true;
        isOwner = (data.role === 'owner' || data.role === 'admin');
        balance = data.ices_balance || 0;
        window.balance = balance;
        userReferralCode = data.referral_code;
        userLimits.dailyCount = data.daily_requests_count || 0;
        userLimits.lastDate = data.last_request_date ? new Date(data.last_request_date).toDateString() : null;
        userLimits.isTrusted = data.is_trusted || false;
        
        // Save user's sizes in a global variable for auto-population
        window.userSizing = data.settings?.sizing || null;
        window.userSettings = data.settings || {};
        // Код-пароль: сервер скажет, включён ли он, и при необходимости покажется экран блокировки
        if (window.AppLock) window.AppLock.boot();
        
        userName = data.full_name || data.username || userName || 'Гость';
        if (data.avatar_url) {
          userAvatarUrl = data.avatar_url;
        }

        try {
          localStorage.setItem('ice_cached_user', JSON.stringify({
            userId,
            userName,
            balance,
            userAvatarUrl,
            isRegistered: true,
            isOwner
          }));
        } catch(e) {}

        // Live update header details if DOM is loaded without unnecessary re-rendering
        const avatarDiv = document.querySelector('#avatar');
        if (avatarDiv) {
          if (userAvatarUrl) {
            const currentImg = avatarDiv.querySelector('img');
            if (/^https:\/\//i.test(userAvatarUrl) && (!currentImg || currentImg.getAttribute('src') !== userAvatarUrl)) {
              avatarDiv.innerHTML = `<img src="${window._esc(userAvatarUrl)}" class="w-full h-full object-cover">`;
            }
          } else {
            const initial = (userName || 'Гость').charAt(0).toUpperCase();
            if (avatarDiv.innerText !== initial) avatarDiv.innerText = initial;
          }
        }
        const userNameHeader = document.querySelector('#userNameHeader');
        if (userNameHeader && userNameHeader.innerText !== userName) {
          userNameHeader.innerText = userName;
        }

        window.setUserBalance(balance);
        if (data.settings?.theme && data.settings.theme !== window._currentAppliedTheme) {
          applyTheme(data.settings.theme);
        }
        // Язык и вибрация из профиля: на новом устройстве приложение сразу как у себя
        try {
          if (typeof data.settings?.haptics === 'boolean') localStorage.setItem('ice_haptics', data.settings.haptics ? '1' : '0');
          const savedLang = data.settings?.lang;
          if (savedLang && savedLang !== (localStorage.getItem('lang') || 'ru') && typeof applyLanguage === 'function') applyLanguage(savedLang);
        } catch (_) {}
        // Update family balance in header — fire-and-forget, must not block init
        setTimeout(() => updateHeaderFamilyBalance().catch(() => {}), 0);
        setTimeout(() => {
          if (typeof updateCartBadge === 'function') updateCartBadge().catch(() => {});
        }, 0);

        // Fetch paid orders count and last order size for limits & sizes
        setTimeout(async () => {
          await fetchUserPaidOrdersCount();
          try {
            const { data: lastOrder } = await supabaseClient
              .from('orders')
              .select('items')
              .eq('user_id', userId)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle();
            if (lastOrder && lastOrder.items && lastOrder.items[0]) {
              window.lastOrderSize = lastOrder.items[0].size || null;
            }
          } catch(e) {}
        }, 100);
      } else {
        isRegistered = true;
        applyTheme(localStorage.getItem('theme') === 'light' ? 'light' : 'dark');
        
        // Fallback: Create default row in users table client-side if missing
        const { data: { session } } = await supabaseClient.auth.getSession();
        if (session) {
          try {
            await supabaseClient.from('users').insert({
              user_id: userId,
              auth_id: session.user.id,
              role: 'user',
              ices_balance: 0
            });
          } catch (insertErr) {
            console.error('Failed to auto-create user profile row:', insertErr);
          }
        }
      }

      // Отпуск байера и буфер курса: из настроек владельца через get_public_config (чужие строки users закрыты)
      try {
        const { data: cfg } = await supabaseClient.rpc('get_public_config');
        if (cfg) {
          window.buyerVacation = cfg.buyer_vacation || { active: false, days: 0 };
          if (cfg.exchange_buffer !== undefined && cfg.exchange_buffer !== null) {
            window.iceLogixPricing.CONFIG.currency_buffer_pct = parseFloat(cfg.exchange_buffer);
          }
        }
      } catch (err) {
        console.error('Error loading global vacation/buffer settings:', err);
      }
    }

    const HARD_DOMAINS = [
      'pinduoduo.com', 'yangkeduo.com',
      'goofish.com', 'xianyu.com',
      'xiaohongshu.com',
      'poizon.com', 'dewu.com',
      'taobao.com', 'tmall.com',
      '1688.com', 'jd.com'
    ];

    function isHardDomain(url) {
      try {
        const host = new URL(url).hostname.toLowerCase();
        return HARD_DOMAINS.some(d => host.includes(d));
      } catch { return false; }
    }

    async function getScreenshotUrl(path) {
      const { data, error } = await supabaseClient.storage
        .from('product-screenshots')
        .createSignedUrl(path, 600);
      if (error || !data?.signedUrl) return null;
      return data.signedUrl;
    }

    async function uploadProductImage(file) {
      if (!supabaseClient) throw new Error('Клиент Supabase не инициализирован');
      let sessionId = localStorage.getItem('icelogix_session_id');
      if (!sessionId) { sessionId = crypto.randomUUID(); localStorage.setItem('icelogix_session_id', sessionId); }
      const fileExt = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const fileName = `${sessionId}/products/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const { error: uploadError } = await supabaseClient.storage
        .from('ugc')
        .upload(fileName, file, { contentType: file.type, upsert: false });
      if (uploadError) throw new Error('Ошибка при загрузке изображения: ' + uploadError.message);
      const { data } = supabaseClient.storage.from('ugc').getPublicUrl(fileName);
      return data.publicUrl;
    }

    async function processScreenshot(taskId, file) {
      let sessionId = localStorage.getItem('icelogix_session_id');
      if (!sessionId) {
        sessionId = crypto.randomUUID();
        localStorage.setItem('icelogix_session_id', sessionId);
      }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 50);
      const path = `${sessionId}/${Date.now()}_${safeName}`;
      const { error: uploadErr } = await supabaseClient.storage
        .from('product-screenshots')
        .upload(path, file, { contentType: file.type, upsert: false });
      if (uploadErr) throw new Error(`Не удалось загрузить файл: ${uploadErr.message}`);
      const { data, error } = await supabaseClient.functions.invoke('parse-screenshot', {
        body: { jobId: taskId, screenshotPath: path },
      });
      if (error) throw new Error(`Ошибка распознавания: ${error.message}`);
      return data;
    }

    function applyScreenshotResult(data, context) {
      const currencySymbols = { GBP: '£', USD: '$', EUR: '€', CNY: '¥', RUB: '₽', BYN: 'Br' };
      if (context === 'calc') {
        if (data.price != null && Number(data.price) > 0) {
          const el = document.getElementById('calcPrice');
          if (el) el.value = data.price;
        }
        if (data.currency) {
          const sel = document.getElementById('calcCurrency');
          if (sel) { const opt = Array.from(sel.options).find(o => o.value === data.currency); if (opt) sel.value = data.currency; }
          const lbl = document.getElementById('calcPriceCurrency');
          if (lbl) lbl.innerText = currencySymbols[data.currency] || data.currency;
        }
        const titleInp = document.getElementById('calcTitle');
        if (titleInp && data.title && !titleInp.value) titleInp.value = data.title;
      } else {
        if (data.price != null && Number(data.price) > 0) {
          const el = document.getElementById('orderPrice');
          if (el) el.value = data.price;
        }
        if (data.currency) {
          const sel = document.getElementById('orderCurrency');
          if (sel) { const opt = Array.from(sel.options).find(o => o.value === data.currency); if (opt) sel.value = data.currency; }
          const lbl = document.getElementById('orderPriceCurrency');
          if (lbl) lbl.innerText = currencySymbols[data.currency] || data.currency;
        }
        const titleInp = document.getElementById('orderTitle');
        if (titleInp && data.title && !titleInp.value) titleInp.value = data.title;
        if (typeof update === 'function') update();
      }
    }

    function showScreenshotWidget(taskId, checkData, context) {
      const containerId = context === 'calc' ? 'calcScreenshotWidget' : 'orderScreenshotWidget';
      const container = document.getElementById(containerId);
      if (!container) return;

      const hint = checkData.error_message ||
        'Эта площадка отдаёт данные товара только в приложении. Загрузите скриншот — мы извлечём название и цену автоматически.';

      container.innerHTML = `
        <div class="screenshot-widget">
          <p style="color:rgba(255,255,255,0.9);font-size:13px;font-weight:600;margin-bottom:4px"><span class="ix ix-warning"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg></span> Не удалось автоматически распознать товар</p>
          <p style="color:rgba(255,255,255,0.55);font-size:12px;margin-bottom:10px">${hint}</p>
          <div class="screenshot-actions">
            <button id="swUploadBtn" style="background:#2F86F5;color:#fff;border:none;border-radius:10px;padding:8px 16px;font-size:13px;font-weight:600;cursor:pointer;transition:background 0.2s" onmouseover="this.style.background='#2563eb'" onmouseout="this.style.background='#2F86F5'"><span class="ix"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg></span> Загрузить скриншот</button>
            <button id="swManualBtn" style="background:rgba(255,255,255,0.12);color:#fff;border:none;border-radius:10px;padding:8px 16px;font-size:13px;font-weight:600;cursor:pointer;transition:background 0.2s" onmouseover="this.style.background='rgba(255,255,255,0.2)'" onmouseout="this.style.background='rgba(255,255,255,0.12)'"><span class="ix"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></span> Ввести вручную</button>
          </div>
          <div id="swUploadZone" style="display:none;margin-top:12px">
            <div class="screenshot-upload-zone" id="swDropZone">
              <div style="font-size:28px;margin-bottom:6px"><span class="ix"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg></span></div>
              <p style="color:rgba(255,255,255,0.8);font-size:13px;margin-bottom:4px">Перетащите файл или нажмите для выбора</p>
              <p style="color:rgba(255,255,255,0.4);font-size:11px">Скриншот страницы товара из приложения.<br>Должны быть видны название и цена.<br>JPEG · PNG · WEBP · HEIC — до 10 МБ</p>
              <input type="file" id="swFileInput" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" style="display:none">
            </div>
            <img id="swPreview" class="screenshot-preview" style="display:none" alt="preview">
            <div id="swRecognizeWrap" style="display:none;text-align:center;margin-top:10px">
              <button id="swRecognizeBtn" style="background:#2F86F5;color:#fff;border:none;border-radius:10px;padding:9px 22px;font-size:13px;font-weight:600;cursor:pointer"><span class="ix"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></span> Распознать товар</button>
            </div>
            <div id="swStatus" style="display:none;font-size:12px;text-align:center;margin-top:8px"></div>
          </div>
        </div>`;
      container.classList.remove('hidden');

      let selectedFile = null;

      const uploadBtn = document.getElementById('swUploadBtn');
      const manualBtn = document.getElementById('swManualBtn');
      const uploadZone = document.getElementById('swUploadZone');
      const dropZone = document.getElementById('swDropZone');
      const fileInput = document.getElementById('swFileInput');
      const preview = document.getElementById('swPreview');
      const recognizeWrap = document.getElementById('swRecognizeWrap');
      const recognizeBtn = document.getElementById('swRecognizeBtn');
      const statusEl = document.getElementById('swStatus');

      uploadBtn.addEventListener('click', () => {
        uploadZone.style.display = 'block';
        uploadBtn.style.display = 'none';
      });

      manualBtn.addEventListener('click', () => {
        container.innerHTML = '';
        container.classList.add('hidden');
      });

      dropZone.addEventListener('click', () => fileInput.click());

      dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
      dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
      dropZone.addEventListener('drop', e => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
      });

      fileInput.addEventListener('change', () => { if (fileInput.files[0]) handleFile(fileInput.files[0]); });

      function handleFile(file) {
        if (file.size > 10 * 1024 * 1024) { tgUtil.alert('Файл слишком большой. Максимум 10 МБ.'); return; }
        selectedFile = file;
        const reader = new FileReader();
        reader.onload = ev => {
          preview.src = ev.target.result;
          preview.style.display = 'block';
          dropZone.classList.add('has-file');
          recognizeWrap.style.display = 'block';
        };
        reader.readAsDataURL(file);
      }

      recognizeBtn.addEventListener('click', async () => {
        if (!selectedFile) return;
        recognizeBtn.disabled = true;
        recognizeBtn.innerHTML = '<span class="ix ix-mute"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 22h14M5 2h14M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg></span> Распознаём…';
        statusEl.style.display = 'none';
        try {
          const data = await processScreenshot(taskId, selectedFile);
          if (data.status === 'done') {
            applyScreenshotResult(data, context);
            if (data.confidence === 'low') {
              container.innerHTML = '<div class="confidence-low"><span class="ix ix-warning"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg></span> Распознавание с низкой уверенностью, проверьте поля перед сохранением</div>';
            } else {
              container.innerHTML = '';
              container.classList.add('hidden');
            }
          } else {
            container.innerHTML = '<div class="screenshot-widget"><p style="color:rgba(255,255,255,0.8);font-size:13px"><span class="ix"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></span> Не удалось распознать на скриншоте — введите данные вручную</p></div>';
          }
        } catch (err) {
          recognizeBtn.disabled = false;
          recognizeBtn.innerHTML = '<span class="ix"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></span> Распознать товар';
          statusEl.style.display = 'block';
          statusEl.style.color = '#f87171';
          statusEl.innerHTML = '<span class="ix ix-error"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></span> ' + err.message;
        }
      });
    }

    async function checkAndUpdateLimit(mode = 'ai') {
      const limits = await getCalculatorLimits();
      const item = mode === 'manual' ? limits.manual : limits.ai;
      return {
        allowed: item.allowed,
        currentCount: item.current,
        maxRequests: item.max,
        remaining: item.remaining
      };
    }

    async function initReferralCode() {
      if (!userId) return;
      if (userReferralCode) return;
      const code = 'ICE' + userId.toString().slice(-6);
      try {
        await supabaseClient.from('users').update({ referral_code: code }).eq('user_id', userId);
        userReferralCode = code;
      } catch(e) { console.log(e); }
    }

    async function loadWishlist() {
      if (!userId) return;
      try {
        const { data } = await supabaseClient.from('wishlist').select('product_id').eq('user_id', userId);
        if (data) data.forEach(item => wishlist.add(item.product_id));
      } catch(e) {}
    }

    function animateClick(el) {
      if (!el) return;
      el.classList.add('click-animate');
      setTimeout(() => el.classList.remove('click-animate'), 180);
    }
    window.animateClick = animateClick;

    window.openBalanceTopup = function(defaultAmount = 50) {
      if (typeof window.openWallet === 'function') {
        window.openWallet('topup', defaultAmount);
      } else if (typeof switchTab === 'function') {
        switchTab('wallet');
      }
    };

    function attachEventListeners() {
      const addBalBtn = document.getElementById('addBalanceBtn');
      if (addBalBtn) {
        addBalBtn.onclick = (e) => {
          if (e) e.stopPropagation();
          if (typeof tgUtil !== 'undefined' && tgUtil.haptic) tgUtil.haptic('selection');
          window.openBalanceTopup();
        };
      }
      const balanceIsland = document.getElementById('balanceIsland');
      if (balanceIsland) {
        balanceIsland.onclick = (e) => {
          if (e) e.stopPropagation();
          if (typeof tgUtil !== 'undefined' && tgUtil.haptic) tgUtil.haptic('selection');
          window.openBalanceTopup();
        };
      }
      try {
        const _cachedCount = localStorage.getItem('ice_cart_count');
        const _tabBadge = document.getElementById('tabCartBadge');
        if (_tabBadge && _cachedCount && parseInt(_cachedCount) > 0) {
          _tabBadge.innerText = parseInt(_cachedCount) > 99 ? '99+' : _cachedCount;
          _tabBadge.classList.remove('hidden');
        }
      } catch(_) {}
      document.querySelectorAll('.tab-item').forEach(tab => {
        tab.onclick = () => {
          const tabName = tab.getAttribute('data-tab');
          // Блокируем разделы "Заказ" и "Профиль" для неавторизованных
          if (!window.userId && tabName === 'neworder') {
            window.requireAuth('Для оформления заказа необходимо войти или зарегистрироваться.');
            return;
          }
          if (!window.userId && tabName === 'profile') {
            window.requireAuth('Для доступа к профилю необходимо войти или зарегистрироваться.');
            return;
          }
          currentSubScreen = null;
          appliedPromo = null;
          switchTab(tabName);
        };
      });
    }

    function _silentRefreshHandlers(tab) {
      try {
        if (tab === 'home') attachHomeHandlers();
        else if (tab === 'calculator') attachCalculatorHandlers();
        else if (tab === 'neworder') attachNewOrderHandlers();
        else if (tab === 'legitcheck') attachLegitCheckHandlers();
        else if (tab === 'wishlist') attachWishlistHandlers();
        else if (tab === 'catalogs') attachCatalogsHandlers();
        else if (tab === 'profile') { attachProfileHandlers(); if (typeof loadProfileExtras === 'function') loadProfileExtras(); }
        else if (tab === 'dropshipper') attachDropshipperHandlers();
        else if (tab === 'cart') attachCartHandlers();
        else if (tab === 'promo') attachPromoPageHandlers();
        else if (tab === 'history') attachHistoryHandlers();
        else if (tab === 'finances') {
          if (typeof attachFinancesHandlers === 'function') attachFinancesHandlers();
        }
        else if (tab === 'reviews') attachReviewsHandlers();
        else if (tab === 'reviewItems' && typeof attachReviewItemsHandlers === 'function') attachReviewItemsHandlers();
        else if (tab === 'ugc') attachUGCHandlers();
        else if (tab === 'reftree') attachReferralTreeHandlers();
        initCardSliders();
      } catch(e) {}
    }

    // ============================================================
    // Smooth Navigation, Scroll Restoration & Modal Exit Engine
    // ============================================================
    window._scrollPositions = window._scrollPositions || {};
    window._isNavigatingBack = false;
    window._navEpoch = window._navEpoch || 0;

    window.closeModalWithAnimation = function(modal, callback) {
      if (!modal) return;
      if (modal.classList.contains('page-exit')) return;
      modal.classList.add('page-exit');
      modal.style.pointerEvents = 'none';
      setTimeout(() => {
        try { modal.remove(); } catch(e) {}
        if (typeof syncTelegramBackButton === 'function') syncTelegramBackButton();
        if (typeof callback === 'function') callback();
      }, 200);
    };

    function renderScreenSkeleton(tabName, subScreen) {
      return `
        <div class="screen-skeleton">
          <div class="flex items-center justify-between mb-2 px-1">
            <div class="flex items-center gap-2">
              <div class="skeleton-box" style="width: 32px; height: 32px; border-radius: 10px;"></div>
              <div class="skeleton-box" style="width: 140px; height: 24px; border-radius: 8px;"></div>
            </div>
            <div class="skeleton-box" style="width: 28px; height: 28px; border-radius: 8px;"></div>
          </div>
          <div class="skeleton-box p-4" style="height: 100px;"></div>
          <div class="skeleton-box p-4" style="height: 120px;"></div>
          <div class="skeleton-box p-4" style="height: 96px;"></div>
        </div>
      `;
    }

    function switchTab(tabName, subScreen = null) {
      // Гостевой режим на сайте: витрина и калькулятор открыты, личные разделы просят войти
      const AUTH_REQUIRED_TABS = [
        'profile', 'cart', 'wishlist', 'neworder', 'finances', 'wallet', 'topup',
        'history', 'notifications', 'settings', 'legitcheck', 'dropshipper',
        'referral', 'reftree', 'bonus_shop', 'kyc'
      ];
      if (window.isWebMode && !isRegistered && (AUTH_REQUIRED_TABS.includes(tabName) || subScreen === 'myOrders')) {
        if (window.WebAuth && typeof window.WebAuth.requireAuth === 'function') {
          window.WebAuth.requireAuth({
            reason: tabName === 'neworder'
              ? 'Войдите, чтобы оформить заказ и отслеживать доставку.'
              : tabName === 'cart'
                ? 'Войдите, чтобы сохранять товары в корзине и оформлять заказы.'
                : 'Войдите в аккаунт ICE LOGIX, чтобы открыть этот раздел.',
            onSuccess: () => switchTab(tabName, subScreen),
          });
          return;
        }
      }
      tgUtil.hideMainButton();
      if (tabName !== 'neworder' && tabName !== 'new-order') {
        window.tempOrder = null;
        window.orderCountry = 'CN';
        window.orderAddSubMode = null;
        window.orderAddMode = false;
      }
      if (tabName === 'finances' || tabName === 'topup' || tabName === 'wallet') {
        try { delete _tabCache[tabName + ':']; } catch(_) {}
      }

      // If user taps the active tab, smooth scroll to top (native Telegram/iOS tab bar pattern)
      const _contentEl = document.getElementById('content');
      const _hasRenderedContent = _contentEl && _contentEl.innerHTML && _contentEl.innerHTML.trim().length > 100;
      if (currentTab === tabName && currentSubScreen === subScreen && _hasRenderedContent) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Каркас админки следит за своим стеком экранов (admin/admin-kit.js)
      if (window.AD && AD.onSwitch) AD.onSwitch(currentTab, tabName);

      // Save scroll position of current screen before leaving
      const _prevKey = (currentTab || '') + ':' + (currentSubScreen || '');
      if (!window._isNavigatingBack && currentTab) {
        window._scrollPositions[_prevKey] = window.scrollY || document.documentElement.scrollTop || 0;
      }

      if (currentTab && currentTab !== tabName) previousTab = currentTab;
      currentTab = tabName;
      currentSubScreen = subScreen;
      if (tabName !== 'calculator') clearBlobUrls('calc:');
      if (tabName !== 'neworder') clearBlobUrls('order:');
      if (tabName !== 'legitcheck') {
        clearBlobUrls('legit:');
        window.legitPhotos = [];
        window.legitResult = null;
      }
      const currentActive = document.querySelector('.tab-item.active');
      const targetActive = document.querySelector(`.tab-item[data-tab="${tabName}"]`);
      if (currentActive !== targetActive) {
        document.querySelectorAll('.tab-item').forEach(t => t.classList.remove('active'));
        if (targetActive) targetActive.classList.add('active');
      }
      tgUtil.haptic('selection');
      setTimeout(() => {
        if (typeof updateCartBadge === 'function') updateCartBadge().catch(() => {});
      }, 0);
      
      // Highlight header icon if active
      const searchBtn = document.getElementById('globalSearchBtn');
      const notifBtn = document.getElementById('notificationsBtn');
      const settBtn = document.getElementById('settingsBtn');
      if (searchBtn) { searchBtn.classList.toggle('active-header-btn', tabName === 'search'); searchBtn.style.visibility = ''; }
      if (tabName !== 'search') document.body.classList.remove('sp-kb');
      if (notifBtn) notifBtn.classList.toggle('active-header-btn', tabName === 'notifications');
      if (settBtn) settBtn.classList.toggle('active-header-btn', tabName === 'settings');

      // Synchronize Fixed Cart Checkout Dock (Locked Above Tab Bar)
      if (tabName !== 'cart') {
        if (typeof window.hideWbCheckoutDock === 'function') {
          window.hideWbCheckoutDock();
        }
      } else {
        try {
          const cachedCount = parseInt(localStorage.getItem('ice_cart_count') || '0', 10);
          if (cachedCount > 0 && typeof window.showWbCheckoutDock === 'function') {
            window.showWbCheckoutDock(cachedCount, 0);
          }
        } catch (_) {}
      }

      // Restore from HTML cache for instant screen switch (0ms delay, no flicker)
      const _ck = (tabName || '') + ':' + (subScreen || '');
      // Оформление всегда строим заново: кнопка оплаты и шторки живут в body, в сохранённом HTML их нет, и сумма зависит от tempOrder
      // Все вкладки админки (admin, admin_*) тоже строятся заново: в сохранённой копии нет обработчиков и плавающих кнопок
      const dynamicTabs = ['reviewItems', 'finances', 'search', 'notifications', 'settings', 'topup', 'wallet', 'cart', 'product', 'neworder', 'admin', 'admin_team', 'admin_orders', 'admin_order',
        'admin_money', 'admin_clients', 'admin_client', 'admin_kyc', 'admin_kyc_item', 'admin_inbox', 'admin_inbox_item', 'admin_store', 'admin_content', 'admin_settings', 'admin_system', 'admin_moderator', 'admin_mod_chat'];
      const _isAdminTab = String(tabName || '').startsWith('admin');
      // «Мои заказы» тоже всегда свежие: статусы и оплаты меняются на сервере
      if (!dynamicTabs.includes(tabName) && !_isAdminTab && subScreen !== 'myOrders' && _tabCache[_ck] && Date.now() - _tabCache[_ck].ts < 600000) {
        const _cd = document.getElementById('content');
        if (_cd) {
          _cd.innerHTML = _tabCache[_ck].html;
          _cd.classList.remove('screen-fade-in');
          void _cd.offsetWidth;
          _cd.classList.add('screen-fade-in');

          if (window._isNavigatingBack) {
            const savedY = window._scrollPositions[_ck] || 0;
            window.scrollTo({ top: savedY, left: 0, behavior: 'instant' });
            window._isNavigatingBack = false;
          } else {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
          }

          if (typeof window.ensureGlobalFooter === 'function') window.ensureGlobalFooter();
          _silentRefreshHandlers(tabName);
          syncTelegramBackButton();
          return;
        }
      }

      // If not in cache and moving to a new section, mount lightweight shimmer skeleton (0ms feedback)
      // Home screen renders synchronously from memory, never flash skeleton over it
      const _cd = document.getElementById('content');
      if (_cd && !window._isNavigatingBack && tabName !== 'home') {
        _cd.innerHTML = renderScreenSkeleton(tabName, subScreen);
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }

      renderCurrentScreen();
    }

    // ============================================================
    // ICE LOGIX: Unified Global Navigation & Back Handler
    // ============================================================
    window.goBackGlobal = function() {
      if (typeof tgUtil !== 'undefined' && tgUtil.haptic) tgUtil.haptic('light');

      // 0. Открытая шторка снизу (UI.sheet, шторки оформления): закрываем верхнюю, экран не меняем
      const sheets = document.querySelectorAll('.rd-sheet-wrap.show');
      if (sheets.length) {
        const top = sheets[sheets.length - 1];
        const closer = top.querySelector('.rd-sheet-backdrop') || top.querySelector('[data-close], [data-co-close]');
        if (closer) closer.click(); else top.remove();
        return true;
      }

      // 1. Check if any active overlay / modal is open in the DOM
      const openOverlay = document.querySelector('.full-screen-modal-overlay, #spotlightModal:not(.opacity-0), #settingsModal, #notificationsModal, #personalDataModal, #commissionContractModal, #fortuneWheelModal, #allTransactionsModal, #reviewActionModal, #familySettingsModal, #recoveryCodeModal');
      if (openOverlay) {
        const closeBtn = openOverlay.querySelector('.full-screen-modal-header .global-back-btn, .full-screen-modal-header button, #spotlightCloseBtn, #closeSettingsModal, #closeNotifPanel, #closePersonalDataBtn, #closeContractModalBtn, #closeFortuneWheelBtn, #closeTransactionsModal, #closeReviewModalBtn, #closeFamilyModalBtn, #closeWhitelistModalBtn, #closeRecoveryModalBtn, [data-action="close"], button[id^="close"], button[id^="back"]');
        if (closeBtn) {
          closeBtn.click();
        } else {
          window.closeModalWithAnimation(openOverlay);
        }
        return true;
      }

      // 2. If subscreen is open
      if (currentSubScreen) {
        window._isNavigatingBack = true;
        currentSubScreen = null;
        renderCurrentScreen();
        syncTelegramBackButton();
        return true;
      }

      // 2b. If on Home tab inside a calculator / AI search submode
      if (currentTab === 'home' && window._calcMode && window._calcMode !== 'hub' && window._calcMode !== 'menu') {
        window._calcMode = 'hub';
        renderCurrentScreen();
        syncTelegramBackButton();
        return true;
      }

      // 3. If in new-order flow
      if (currentTab === 'neworder' || currentTab === 'new-order') {
        if (window.orderAddMode) {
          if (window.orderAddSubMode) {
            window.orderAddSubMode = null;
            window.orderLinkAnalyzed = false;
            renderCurrentScreen();
            syncTelegramBackButton();
            return true;
          }
          if (window.tempOrder && window.tempOrder.items && window.tempOrder.items.length > 0) {
            window.orderAddMode = false;
            renderCurrentScreen();
            syncTelegramBackButton();
            return true;
          }
          return false;
        }
        return false;
      }

      // 3b. Админка: настоящий стек экранов (admin/admin-kit.js). Назад возвращает туда, откуда пришли,
      // с прежней прокруткой и фильтрами; с Пульта — в профиль. Кнопка на экране, кнопка Telegram и жест идут сюда же.
      if (window.AD && AD.isAdminTab(currentTab)) {
        return AD.back();
      }

      // 4. Primary bottom navigation tabs (cannot be swiped back - navigation handled via bottom bar)
      const bottomRootTabs = ['home', 'calculator', 'neworder', 'new-order', 'catalogs', 'profile', 'cart'];
      if (!bottomRootTabs.includes(currentTab)) {
        window._isNavigatingBack = true;
        if (previousTab && previousTab !== currentTab) {
          switchTab(previousTab);
        } else {
          switchTab('home');
        }
        return true;
      }

      return false;
    };

    // Wires Telegram's native BackButton based on current tab/subscreen.
    function syncTelegramBackButton() {
      // Bottom tabs that do not have on-screen back button
      const noHeaderBackTabs = ['home', 'calculator', 'neworder', 'new-order', 'catalogs', 'profile', 'cart'];
      // корень главной — 'hub' (раньше тут стояло только 'menu', и на главной всегда торчала стрелка «назад»)
      const isHomeSubmode = currentTab === 'home' && window._calcMode && window._calcMode !== 'hub' && window._calcMode !== 'menu';
      const hasOrderItems = Boolean(window.tempOrder && window.tempOrder.items && window.tempOrder.items.length > 0);
      const isOrderSubmode = (currentTab === 'neworder' || currentTab === 'new-order') && 
        (Boolean(window.orderAddSubMode) || (Boolean(window.orderAddMode) && hasOrderItems));
      const isRoot = noHeaderBackTabs.includes(currentTab) && !currentSubScreen && !isHomeSubmode && !isOrderSubmode;
      const hasOverlay = !!document.querySelector('.full-screen-modal-overlay, #spotlightModal:not(.opacity-0), #settingsModal, #notificationsModal, #personalDataModal');
      
      if (isRoot && !hasOverlay) {
        tgUtil.setBackButton(null);
        return;
      }

      tgUtil.setBackButton(() => {
        window.goBackGlobal();
      });
    }

    // Delegated click listener for all .global-back-btn
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.global-back-btn');
      if (btn && !btn.hasAttribute('onclick')) {
        e.preventDefault();
        e.stopPropagation();
        window.goBackGlobal();
      }
    });

    // Жест «назад»: провести вправо от самого левого края экрана, как в iOS.
    // Раньше зона была 38% ширины, и обычная прокрутка чипов или карточек срабатывала как «назад»
    // (два раза подряд — и человека выкидывало из админки в профиль).
    (function initEdgeSwipeNavigation() {
      const EDGE_PX = 24;
      let touchStartX = 0;
      let touchStartY = 0;
      let touchStartTime = 0;
      let isEdgeSwipe = false;

      // Палец внутри ленты, которая листается вбок: это прокрутка, а не «назад»
      function insideHorizontalScroller(el) {
        for (let node = el; node && node !== document.body; node = node.parentElement) {
          if (node.scrollWidth > node.clientWidth + 2) {
            const ox = getComputedStyle(node).overflowX;
            if (ox === 'auto' || ox === 'scroll') return true;
          }
        }
        return false;
      }

      document.addEventListener('touchstart', (e) => {
        if (!e.touches || e.touches.length !== 1) return;
        const touch = e.touches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        touchStartTime = Date.now();
        isEdgeSwipe = touchStartX <= EDGE_PX;
      }, { passive: true });

      document.addEventListener('touchend', (e) => {
        if (!isEdgeSwipe || !e.changedTouches || e.changedTouches.length !== 1) {
          isEdgeSwipe = false;
          return;
        }
        const touch = e.changedTouches[0];
        const deltaX = touch.clientX - touchStartX;
        const deltaY = touch.clientY - touchStartY;
        const deltaTime = Date.now() - touchStartTime;

        isEdgeSwipe = false;

        // Порог: 70px (или 50px при быстром флике), движение явно горизонтальное
        const isHorizontalSwipe = deltaX >= 70 || (deltaX >= 50 && deltaTime <= 260);
        const isNotVertical = Math.abs(deltaX) > Math.abs(deltaY) * 1.5;
        const isWithinTime = deltaTime <= 650;

        if (isHorizontalSwipe && isNotVertical && isWithinTime) {
          const target = e.target;
          if (target && target.closest && target.closest('input, textarea, select, [contenteditable="true"], .no-swipe-back, .wb-cart-screen, .rd-chips, .rd-sheet-wrap, .pv-strip')) {
            return;
          }
          if (currentTab === 'cart') return;
          if (insideHorizontalScroller(target)) return;

          if (typeof window.goBackGlobal === 'function') {
            window.goBackGlobal();
          }
        }
      }, { passive: true });
    })();

    function renderFooter() {
      return '';
    }
    window.renderFooter = renderFooter;

    async function renderPromoBanners() {
      try {
        let dbPromos = [];
        try {
          const data = await window.CacheDB.get('promotions', async () => {
            const { data, error } = await supabaseClient
              .from('promotions')
              .select('*')
              .eq('is_active', true)
              .order('created_at', { ascending: false })
              .limit(5);
            if (error) throw error;
            return data;
          }, 300000);
          if (data && data.length > 0) dbPromos = data.filter((p) => !window.isPromotionLive || window.isPromotionLive(p));
        } catch (e) {
          console.error('Ошибка загрузки баннеров:', e);
        }

        let cnyRate = 0.46;
        try {
          if (window.appSettings && window.appSettings.cny_rate) {
            cnyRate = Number(window.appSettings.cny_rate);
          } else if (window.iceLogixPricing && window.iceLogixPricing.getExchangeRates) {
            const rates = await window.iceLogixPricing.getExchangeRates();
            if (rates && rates.CNY_to_BYN) {
              const buffer = (window.iceLogixPricing.CONFIG?.currency_buffer_pct || 3) / 100;
              cnyRate = rates.CNY_to_BYN * (1 + buffer);
            }
          }
        } catch (_re) {
          cnyRate = 0.46;
        }
        const cnyRateNum = Number(cnyRate) || 0.46;
        const cnyRateFormatted = cnyRateNum.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        const cny100Formatted = (cnyRateNum * 100).toFixed(0);

        const rateSlide = {
          id: 'promo-cny-rate',
          isRateSlide: true,
          cnyRate: cnyRateFormatted,
          cny100: cny100Formatted,
          action: 'calculator'
        };

        const fallbackSlides = [
          {
            id: 'promo-sale',
            bg: 'linear-gradient(135deg, #4DA3FF 0%, #4DA3FF 50%, #f43f5e 100%)',
            badge: 'ДО 70% ВЫГОДЫ',
            title: 'БОЛЬШАЯ РАСПРОДАЖА',
            subtitle: 'Оригинальные кроссовки и одежда из Poizon, Taobao & 1688',
            btnText: 'В каталог',
            action: 'catalog'
          },
          {
            id: 'promo-legit',
            bg: 'linear-gradient(135deg, #0284c7 0%, #2563eb 50%, #4f46e5 100%)',
            badge: '100% ОРИГИНАЛ',
            title: 'ЛЕГИТ-ЧЕК В ПОДАРОК',
            subtitle: 'Двойная проверка подлинности и бирки перед отправкой',
            btnText: 'Проверить вещь',
            action: 'legit'
          }
        ];

        const referral3dSlide = {
          id: 'promo-referral-3d',
          isReferralSlide: true,
          action: 'referral'
        };

        let slides = [rateSlide, referral3dSlide];
        if (dbPromos.length > 0) {
          dbPromos.forEach(p => {
            slides.push({
              id: p.id,
              isDb: true,
              bannerUrl: p.banner_url,
              title: p.title || 'Специальное предложение',
              subtitle: p.description || 'Активируйте акцию для расчета в калькуляторе'
            });
          });
        }

        if (slides.length < 3) {
          fallbackSlides.forEach(fb => {
            if (slides.length < 3) slides.push(fb);
          });
        }

        return slides.map(s => {
          if (s.isRateSlide) {
            return `
              <div class="banner-slide banner-slide-cny" data-promo-action="calculator">
                <div class="cny-watermark" aria-hidden="true">¥</div>
                <div class="banner-content">
                  <div class="cny-header-row">
                    <span class="cny-badge">
                      <span class="cny-flag">🇨🇳</span> ВЫКУП В КИТАЕ <span class="cny-live-dot"></span>
                    </span>
                    <span class="cny-tagline">Poizon • Taobao • 1688</span>
                  </div>
                  <div class="cny-main-rate">
                    1 ¥ ≈ <span class="cny-rate-val">${s.cnyRate}</span> <span class="cny-rate-curr">${window.bynSign ? window.bynSign({ color: 'cyan', size: '0.85em' }) : ''}</span>
                  </div>
                  <p class="banner-subtitle cny-subtitle">
                    Честный курс без наценок • 100 ¥ ≈ <strong style="color: #8CC6FF;">${s.cny100} ${window.bynSign ? window.bynSign({ color: 'cyan', size: '0.85em' }) : ''}</strong>
                  </p>
                  <div class="cny-footer-row">
                    <span class="banner-btn cny-btn">
                      Рассчитать заказ →
                    </span>
                  </div>
                </div>
              </div>
            `;
          } else if (s.isReferralSlide) {
            return `
              <div class="banner-slide banner-slide-referral" data-promo-action="referral">
                <div class="referral-3d-visual" aria-hidden="true"></div>
                <div class="banner-content referral-content">
                  <div class="referral-badge">
                    <span>✨</span> ПРИВЕДИ ДРУГА • 1%
                  </div>
                  <h3 class="banner-title referral-title">ДО 1% С КАЖДОГО ЗАКАЗА</h3>
                  <p class="banner-subtitle referral-subtitle">
                    Пожизненный пассивный доход на ваш баланс с покупок твоих друзей
                  </p>
                  <div class="referral-footer-row">
                    <span class="banner-btn referral-btn">
                      Пригласить друзей →
                    </span>
                  </div>
                </div>
              </div>
            `;
          } else if (s.isDb && s.bannerUrl) {
            return `
              <div class="banner-slide" data-promotion-id="${s.id}" style="background-image: url('${s.bannerUrl}');">
                <div class="banner-content">
                  <span class="banner-badge">АКЦИЯ ICE LOGIX</span>
                  <h3 class="banner-title">${s.title}</h3>
                  <p class="banner-subtitle">${s.subtitle}</p>
                  <span class="banner-btn">Применить скидку →</span>
                </div>
              </div>
            `;
          } else {
            return `
              <div class="banner-slide" data-promo-action="${s.action || 'catalog'}" style="background: ${s.bg};">
                <div class="banner-content">
                  <span class="banner-badge">${s.badge}</span>
                  <h3 class="banner-title">${s.title}</h3>
                  <p class="banner-subtitle">${s.subtitle}</p>
                  <span class="banner-btn">${s.btnText} →</span>
                </div>
              </div>
            `;
          }
        }).join('');
      } catch (err) {
        console.error('Ошибка рендера баннеров:', err);
        return '';
      }
    }

    function initBannerAutoScroll() {
      const container = document.getElementById('promoBannersContainer');
      const dotsContainer = document.getElementById('bannerDots');
      if (!container) return;

      if (window._bannerScrollInterval) {
        clearInterval(window._bannerScrollInterval);
        window._bannerScrollInterval = null;
      }

      // Бесконечная карусель в одну сторону: после последнего слайда — клон первого, затем тихий прыжок на начало
      container.querySelectorAll('[data-clone]').forEach(n => n.remove());
      const slides = container.querySelectorAll('.banner-slide');
      const count = slides.length;
      let cloneSlide = null;
      if (count > 1) {
        cloneSlide = slides[0].cloneNode(true);
        cloneSlide.setAttribute('data-clone', '1');
        cloneSlide.setAttribute('aria-hidden', 'true');
        container.appendChild(cloneSlide);
      }
      if (count <= 1) {
        if (dotsContainer) dotsContainer.innerHTML = '';
        return;
      }

      if (dotsContainer) {
        dotsContainer.innerHTML = Array.from({ length: count })
          .map((_, i) => `<span class="banner-dot ${i === 0 ? 'active' : ''}" data-index="${i}"></span>`)
          .join('');

        dotsContainer.querySelectorAll('.banner-dot').forEach(dot => {
          dot.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = parseInt(dot.dataset.index, 10);
            scrollToSlide(idx);
          });
        });
      }

      let currentIndex = 0;
      let isInteracting = false;
      let resumeTimer = null;

      function updateDots(idx) {
        if (!dotsContainer) return;
        const dots = dotsContainer.querySelectorAll('.banner-dot');
        dots.forEach((d, i) => d.classList.toggle('active', i === idx));
      }

      function scrollToSlide(idx) {
        if (!container || slides.length === 0) return;
        const wrapAround = idx >= count && cloneSlide;
        currentIndex = (idx + count) % count;
        const targetSlide = wrapAround ? cloneSlide : slides[currentIndex];
        if (targetSlide) {
          container.scrollTo({
            left: targetSlide.offsetLeft,
            behavior: 'smooth'
          });
          updateDots(currentIndex);
        }
      }

      function nextSlide() {
        if (isInteracting) return;
        scrollToSlide(currentIndex + 1);
      }

      function startTimer() {
        stopTimer();
        window._bannerScrollInterval = setInterval(nextSlide, 4200);
      }

      function stopTimer() {
        if (window._bannerScrollInterval) {
          clearInterval(window._bannerScrollInterval);
          window._bannerScrollInterval = null;
        }
      }

      let isBannerScrollTicking = false;
      function syncBannerDotsOnScroll() {
        if (!container) return;
        const scrollPos = container.scrollLeft;
        const w = container.clientWidth || 1;
        const newIdx = Math.max(0, Math.round(scrollPos / w)) % count;
        if (newIdx !== currentIndex) {
          currentIndex = newIdx;
          updateDots(currentIndex);
        }
      }

      let settleTimer = null;
      container.addEventListener('scroll', () => {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => {
          if (cloneSlide && container.scrollLeft >= cloneSlide.offsetLeft - 2) {
            container.style.scrollBehavior = 'auto';
            container.scrollLeft = 0;
            requestAnimationFrame(() => { container.style.scrollBehavior = ''; });
          }
        }, 140);
        if (!isBannerScrollTicking) {
          isBannerScrollTicking = true;
          window.requestAnimationFrame(() => {
            syncBannerDotsOnScroll();
            isBannerScrollTicking = false;
          });
        }
      }, { passive: true });

      const onStart = () => {
        isInteracting = true;
        clearTimeout(resumeTimer);
        stopTimer();
      };
      const onEnd = () => {
        clearTimeout(resumeTimer);
        resumeTimer = setTimeout(() => {
          isInteracting = false;
          startTimer();
        }, 2500);
      };

      container.addEventListener('touchstart', onStart, { passive: true });
      container.addEventListener('touchend', onEnd, { passive: true });
      container.addEventListener('mouseenter', onStart);
      container.addEventListener('mouseleave', onEnd);

      startTimer();
    }

