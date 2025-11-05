(function () {
  const state = {
    lang: 'en', // Always English, language switching disabled
    filters: { priceMin: null, priceMax: null, type: 'any', city: 'any' },
    backendAvailable: false,
    listings: [
      { id: 'waw-1', title: { uk: 'Квартира біля метро', en: 'Apartment near metro' }, city: 'Warsaw', type: 'apartment', pricePln: 3200, size: 42, beds: 1, img: 'https://images.unsplash.com/photo-1502673530728-f79b4cab31b1?q=80&w=800&auto=format&fit=crop' },
      { id: 'waw-2', title: { uk: 'Студія в центрі', en: 'Studio in the center' }, city: 'Warsaw', type: 'studio', pricePln: 2500, size: 28, beds: 0, img: 'https://images.unsplash.com/photo-1501183638710-841dd1904471?q=80&w=800&auto=format&fit=crop' },
      { id: 'krk-1', title: { uk: 'Кімната біля парку', en: 'Room near the park' }, city: 'Krakow', type: 'room', pricePln: 1500, size: 16, beds: 1, img: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?q=80&w=800&auto=format&fit=crop' },
      { id: 'gdn-1', title: { uk: 'Сонячна квартира', en: 'Sunny apartment' }, city: 'Gdansk', type: 'apartment', pricePln: 3800, size: 55, beds: 2, img: 'https://images.unsplash.com/photo-1505691723518-36a5ac3b2d88?q=80&w=800&auto=format&fit=crop' },
      { id: 'wro-1', title: { uk: 'Сучасна студія', en: 'Modern studio' }, city: 'Wroclaw', type: 'studio', pricePln: 2200, size: 25, beds: 0, img: 'https://images.unsplash.com/photo-1523217582562-09d0def993a6?q=80&w=800&auto=format&fit=crop' },
    ],
  };

  const i18nDict = {
    uk: {
      appTitle: 'FlatFinder',
      price: 'Ціна (PLN)',
      city: 'Місто',
      type: 'Тип',
      any: 'Будь-який',
      apartment: 'Квартира',
      studio: 'Студія',
      room: 'Кімната',
      apply: 'Застосувати',
      reset: 'Скинути',
      send: 'Надіслати',
      chatTitle: 'Помічник з оренди',
      chatSubtitle: 'Запитайте про оголошення',
      empty: 'Немає оголошень за вибраними фільтрами',
      initial: 'Виберіть критерії пошуку (місто, ціна, тип) та натисніть "Застосувати"',
      perMonth: 'міс',
      hero: 'Що сьогодні на думці?'
    },
    en: {
      appTitle: 'FlatFinder',
      price: 'Price (PLN)',
      city: 'City',
      type: 'Type',
      any: 'Any',
      apartment: 'Apartment',
      studio: 'Studio',
      room: 'Room',
      apply: 'Apply',
      reset: 'Reset',
      send: 'Send',
      chatTitle: 'Apartment Assistant',
      chatSubtitle: 'Ask anything about listings',
      empty: 'No listings match the selected filters',
      initial: 'Select search criteria (city, price, type) and click "Apply"',
      perMonth: 'mo',
      hero: "What's on your mind today?"
    }
  };

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function formatPln(v) { 
    // Simple formatting - just return the number as string, no spaces
    if (typeof v !== 'number' || isNaN(v)) return String(v || '0');
    return String(Math.round(v));
  }


  function translateUI() {
    const dict = i18nDict[state.lang];
    $$('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    $('#lang-toggle').textContent = 'EN'; // Always EN, language switching disabled
    document.documentElement.lang = 'en'; // Always English
  }

  function getFilters() {
    const min = parseInt($('#price-min').value, 10);
    const max = parseInt($('#price-max').value, 10);
    const type = $('#type').value;
    const city = $('#city').value || 'any';
    return {
      priceMin: Number.isFinite(min) ? min : null,
      priceMax: Number.isFinite(max) ? max : null,
      type,
      city,
    };
  }

  function cityMatches(itemCity, fCity) {
    if (!fCity || fCity === 'any') return true;
    const norm = (s) => (s || '').toString().trim().toLowerCase();
    const c = norm(fCity);
    const variants = {
      warszawa: ['warszawa', 'warsaw', 'варшава'],
      krakow: ['krakow', 'kraków', 'краків'],
      wroclaw: ['wroclaw', 'wrocław', 'вроцлав'],
      poznan: ['poznan', 'poznań', 'познань'],
      gdansk: ['gdansk', 'gdańsk', 'гданськ'],
      gdynia: ['gdynia', 'гдиня', 'ґдиня'],
      szczecin: ['szczecin', 'щецин'],
      katowice: ['katowice', 'катовіце'],
      lublin: ['lublin', 'люблін'],
      bialystok: ['bialystok', 'białystok', 'білосток'],
      lodz: ['lodz', 'łódź', 'лодзь'],
    };
    const names = variants[c] || [c];
    const cityNorm = norm(itemCity);
    return names.some((n) => cityNorm.includes(n));
  }

  function passesFilters(item, f) {
    if (f.priceMin != null && item.pricePln < f.priceMin) return false;
    if (f.priceMax != null && item.pricePln > f.priceMax) return false;
    if (f.type !== 'any' && item.type !== f.type) return false;
    if (!cityMatches(item.city, f.city)) return false;
    return true;
  }

  function showInitialState() {
    // This function is no longer needed as we use chat interface only
    const container = $('#results');
    if (container) {
      container.setAttribute('aria-busy', 'false');
      container.innerHTML = '';
      const empty = document.createElement('div');
      empty.className = 'empty glass';
      empty.textContent = i18nDict[state.lang].initial;
      container.appendChild(empty);
    }
  }

  function hasActiveFilters(f) {
    return (f.priceMin != null || f.priceMax != null || (f.city && f.city !== 'any') || (f.type && f.type !== 'any'));
  }

  async function renderResults() {
    const container = $('#results');
    if (!container) return; // Results container doesn't exist in chat-only mode
    container.setAttribute('aria-busy', 'true');
    container.innerHTML = '';
    const f = state.filters;
    
    // Check if any filters are active
    if (!hasActiveFilters(f)) {
      showInitialState();
      return;
    }

    let list = [];
    try {
      const qs = new URLSearchParams({
        city: f.city || 'any',
        type: f.type || 'any',
        priceMin: f.priceMin != null ? String(f.priceMin) : '',
        priceMax: f.priceMax != null ? String(f.priceMax) : '',
      }).toString();
      const res = await fetch(`/api/search?${qs}`);
      if (res.ok) {
        const data = await res.json();
        list = Array.isArray(data.items) ? data.items : [];
      }
    } catch (_) {
      // fall back to local sample
      list = state.listings.filter((x) => passesFilters(x, f));
    }
    if (list.length === 0) {
      // also try local fallback if API returned 0
      const local = state.listings.filter((x) => passesFilters(x, f));
      if (local.length > 0) list = local;
    }

    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty glass';
      empty.textContent = i18nDict[state.lang].empty;
      container.appendChild(empty);
      container.setAttribute('aria-busy', 'false');
      return;
    }

    list.forEach((item) => {
      const card = document.createElement('a');
      card.className = 'card';
      card.href = item.url || '#';
      card.target = '_blank';
      card.rel = 'noopener noreferrer';
      card.innerHTML = `
        <img class=\"thumb\" src=\"${item.img}\" alt=\"${item.city || ''}\" loading=\"lazy\" />
        <div class="meta">
          <div class=\"price\">PLN ${formatPln(item.pricePln)} / ${i18nDict[state.lang].perMonth}</div>
          <div class=\"title\">${item.title?.[state.lang] || item.title || ''}</div>
          <div class=\"muted\">${item.city || ''}</div>
          <div class="tags">
            <span class=\"tag\">${item.type || ''}</span>
            ${item.size ? `<span class=\\\"tag\\\">${item.size} m²</span>` : ''}
            ${item.beds != null ? `<span class=\\\"tag\\\">${item.beds} bd</span>` : ''}
          </div>
        </div>
      `;
      container.appendChild(card);
    });
    container.setAttribute('aria-busy', 'false');
  }

  // Chat
  function addMessage(role, text) {
    const wrap = $('#chat-messages');
    if (!wrap) return;
    
    // Remove hero text if present
    wrap.classList.remove('empty');
    const hero = wrap.querySelector('.hero');
    if (hero) hero.remove();
    
    const b = document.createElement('div');
    b.className = `bubble ${role}`;
    b.textContent = text;
    wrap.appendChild(b);
    // Scroll to show the new message, keeping user's message visible when possible
    setTimeout(() => {
      if (role === 'bot') {
        // For bot messages: scroll to show new content but keep some context above
        // This allows user to scroll back up to see their message
        const viewportHeight = wrap.clientHeight;
        const contentHeight = wrap.scrollHeight;
        const newMessageTop = b.offsetTop;
        
        // If response is very long, don't scroll all the way down
        // Leave room for user to scroll back up
        if (contentHeight > viewportHeight * 2) {
          // Scroll to show bot response, but keep user message visible
          const scrollPos = Math.max(0, newMessageTop - 150);
          wrap.scrollTo({ top: scrollPos, behavior: 'smooth' });
        } else {
          // For shorter responses, scroll to bottom
          wrap.scrollTo({ top: wrap.scrollHeight, behavior: 'smooth' });
        }
      } else {
        // For user messages, scroll to show them
        wrap.scrollTo({ top: wrap.scrollHeight, behavior: 'smooth' });
      }
    }, 100);
  }

  function addMessageHtml(role, html) {
    const wrap = $('#chat-messages');
    if (!wrap) return;
    
    // Remove hero text if present
    wrap.classList.remove('empty');
    const hero = wrap.querySelector('.hero');
    if (hero) hero.remove();
    
    const b = document.createElement('div');
    b.className = `bubble ${role}`;
    b.innerHTML = html;
    wrap.appendChild(b);
    // Scroll to show the new message, keeping user's message visible when possible
    setTimeout(() => {
      if (role === 'bot') {
        // For bot messages: scroll to show new content but keep some context above
        // This allows user to scroll back up to see their message
        const viewportHeight = wrap.clientHeight;
        const contentHeight = wrap.scrollHeight;
        const newMessageTop = b.offsetTop;
        
        // If response is very long, don't scroll all the way down
        // Leave room for user to scroll back up
        if (contentHeight > viewportHeight * 2) {
          // Scroll to show bot response, but keep user message visible
          const scrollPos = Math.max(0, newMessageTop - 150);
          wrap.scrollTo({ top: scrollPos, behavior: 'smooth' });
        } else {
          // For shorter responses, scroll to bottom
          wrap.scrollTo({ top: wrap.scrollHeight, behavior: 'smooth' });
        }
      } else {
        // For user messages, scroll to show them
        wrap.scrollTo({ top: wrap.scrollHeight, behavior: 'smooth' });
      }
    }, 100);
  }

  async function botReply(userText) {
    if (!userText || !userText.trim()) {
      addMessage('bot', state.lang === 'uk' 
        ? 'Введи запит для пошуку квартир.'
        : 'Enter a search query for apartments.');
      return;
    }
    
    const parsed = parseFiltersFromText(userText);
    console.log('[Chat] Input text:', userText);
    console.log('[Chat] Parsed filters:', parsed);
    
    if (parsed.any) {
      state.filters = { ...state.filters, ...parsed.filters };
      
      // Ensure we have at least a city
      if (!state.filters.city || state.filters.city === 'any') {
        addMessage('bot', state.lang === 'uk' 
          ? 'Будь ласка, вкажіть місто (наприклад: Warszawa, Warsaw, Kraków, Gdańsk).' 
          : 'Please specify a city (e.g., Warszawa, Warsaw, Kraków, Gdańsk).');
        return;
      }
      
      console.log('[Chat] Final filters for search:', state.filters);
      
      const qs = new URLSearchParams({
        city: state.filters.city || 'any',
        type: state.filters.type || 'any',
        priceMin: state.filters.priceMin != null ? String(state.filters.priceMin) : '',
        priceMax: state.filters.priceMax != null ? String(state.filters.priceMax) : '',
        source: 'all' // Search on all sites: Morizon, Otodom, OLX
      }).toString();
      
      addMessage('bot', 'Search...');
      
      try {
        const url = `/api/search?${qs}`;
        console.log('[Chat] Searching on all sites (Morizon, Otodom, OLX):', url);
        const res = await fetch(url, { 
          method: 'GET',
          headers: { 'Accept': 'application/json' }
        });
        
        // Remove "Searching..." message
        const msgWrap = $('#chat-messages');
        if (msgWrap.lastChild && msgWrap.lastChild.textContent.includes('Search')) {
          msgWrap.removeChild(msgWrap.lastChild);
        }
        
        let items = [];
        if (res.ok) {
          const data = await res.json();
          console.log('[Chat] API response:', data);
          items = Array.isArray(data.items) ? data.items.slice(0, 10) : [];
        }
        console.log('[Chat] Items found:', items.length);
        
        // Fallback to cached snapshot if live search empty or failed
        if (!Array.isArray(items) || items.length === 0) {
          const fb = await tryFallbackData(state.filters).catch(() => []);
          if (Array.isArray(fb) && fb.length > 0) {
            items = fb.slice(0, 10);
          }
        }

        if (items.length === 0) {
          const criteria = summarizeFilters(state.filters).replace('Search: ', '');
          addMessage('bot', state.lang === 'uk' 
            ? `Нічого не знайдено за критеріями: ${criteria}. Спробуйте змінити параметри.` 
            : `No results for: ${criteria}. Try adjusting parameters.`);
          return;
        }
        
        // Count by source
        const bySource = {};
        items.forEach(it => {
          const src = it.source || 'unknown';
          bySource[src] = (bySource[src] || 0) + 1;
        });
        const sourceInfo = Object.entries(bySource).map(([src, count]) => 
          `${src.toUpperCase()}: ${count}`
        ).join(', ');
        
        const html = `
          <div style="margin-bottom:12px; font-weight:600; color:var(--primary); font-family:inherit; font-variant-numeric:normal; font-feature-settings:normal; font-variant-ligatures:normal;"><span class="emoji">✓</span> ${summarizeFilters(state.filters).replace('Searching: ', '').replace('Шукаю: ', '')}</div>
          <div style="display:grid; gap:10px;">
            ${items.map((it, idx) => `
              <a href="${it.url || '#'}" target="_blank" rel="noopener noreferrer" 
                 style="display:block; padding:14px; background:rgba(255,255,255,0.06); border-radius:12px; border:1px solid rgba(255,255,255,0.12); 
                        text-decoration:none; color:var(--text); transition:all 0.2s ease;
                        box-shadow: 0 2px 8px rgba(0,0,0,0.15);"
                 onmouseover="this.style.transform='translateY(-2px)'; this.style.boxShadow='0 4px 12px rgba(108,184,255,0.25)'"
                 onmouseout="this.style.transform=''; this.style.boxShadow='0 2px 8px rgba(0,0,0,0.15)'">
                <div style="font-weight:600; font-size:15px; margin-bottom:6px; color:var(--text);">
                  ${typeof it.title === 'string' ? it.title : (it.title?.en || it.title?.uk || `Listing ${idx + 1}`)}
                </div>
                <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
                  ${it.pricePln ? `<span style="color:var(--primary); font-weight:700; font-size:16px; font-family:inherit; font-variant-numeric:normal; font-feature-settings:normal; letter-spacing:0;">PLN ${formatPln(it.pricePln)}</span>` : ''}
                  ${it.city && typeof it.city === 'string' ? `<span style="color:var(--muted); font-size:13px;">📍 ${it.city}</span>` : ''}
                  ${it.type && typeof it.type === 'string' ? `<span style="color:var(--muted); font-size:13px;">🏠 ${it.type}</span>` : ''}
                  ${it.source ? `<span style="color:var(--muted); font-size:11px; padding:2px 6px; background:rgba(255,255,255,0.08); border-radius:4px; text-transform:uppercase;">${it.source}</span>` : ''}
                  ${it.size ? `<span style="color:var(--muted); font-size:12px;">${it.size} m²</span>` : ''}
                </div>
              </a>
            `).join('')}
          </div>
          <div style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.1); color:var(--muted); font-size:12px;">
            ${state.lang === 'uk' ? 'Знайдено' : 'Found'} ${items.length} ${state.lang === 'uk' ? 'оголошень' : 'listings'} ${sourceInfo ? `(${sourceInfo})` : ''}. ${state.lang === 'uk' ? 'Клікніть для переходу на сайт-джерело.' : 'Click to open on source site.'}
          </div>`;
        addMessageHtml('bot', html);
      } catch (err) {
        // Remove "Searching..." message
        const msgWrap = $('#chat-messages');
        if (msgWrap.lastChild && msgWrap.lastChild.textContent.includes('Search')) {
          msgWrap.removeChild(msgWrap.lastChild);
        }
        
        // Check if it's a connection error - show demo data instead of error
        const errText = String(err?.message || err?.toString() || err || '');
        const isConnectionError = errText.includes('Failed to fetch') || 
                                  errText.includes('Connection refused') || 
                                  errText.includes('ERR_CONNECTION_REFUSED') ||
                                  errText.includes('NetworkError') ||
                                  errText.includes('Backend not available in standalone mode') ||
                                  err.name === 'TypeError';
        
        if (isConnectionError) {
          // Try cached snapshot before showing backend-required message
          try {
            const fb = await tryFallbackData(state.filters);
            if (Array.isArray(fb) && fb.length > 0) {
              const html = `
            <div style="margin-bottom:12px; font-weight:600; color:var(--primary);">
              <span class="emoji">📦</span> ${summarizeFilters(state.filters).replace('Searching: ', '').replace('Шукаю: ', '')} (cached)
            </div>
            <div style="display:grid; gap:10px;">
              ${fb.slice(0, 10).map((it, idx) => `
                <a href="${it.url || '#'}" target="_blank" rel="noopener noreferrer" 
                   style="display:block; padding:14px; background:rgba(255,255,255,0.06); border-radius:12px; border:1px solid rgba(255,255,255,0.12); 
                          text-decoration:none; color:var(--text); transition:all 0.2s ease;">
                  <div style="font-weight:600; font-size:15px; margin-bottom:6px;">
                    ${typeof it.title === 'string' ? it.title : (it.title?.en || it.title?.uk || `Listing ${idx + 1}`)}
                  </div>
                  <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
                    ${it.pricePln ? `<span style=\"color:var(--primary); font-weight:700; font-size:16px;\">PLN ${formatPln(it.pricePln)}</span>` : ''}
                    ${it.city ? `<span style=\"color:var(--muted); font-size:13px;\">📍 ${it.city}</span>` : ''}
                    ${it.type ? `<span style=\"color:var(--muted); font-size:13px;\">🏠 ${it.type}</span>` : ''}
                    ${it.source ? `<span style=\"color:var(--muted); font-size:11px; padding:2px 6px; background:rgba(255,255,255,0.08); border-radius:4px;\">${it.source}</span>` : ''}
                  </div>
                </a>
              `).join('')}
            </div>
            <div style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(255,255,255,0.1); color:var(--muted); font-size:12px;">
              ${state.lang === 'uk' ? 'Показано кешовані оголошення.' : 'Showing cached listings.'}
            </div>`;
              addMessageHtml('bot', html);
              return;
            }
          } catch {}

          // Backend is not available - show clear message with instructions
          const html = `
            <div style="padding:16px; background:rgba(255,193,7,0.1); border-radius:12px; border:1px solid rgba(255,193,7,0.3);">
              <div style="font-weight:600; font-size:15px; margin-bottom:8px; color:var(--text);">
                <span class="emoji">⚠️</span> Backend not available
              </div>
              <div style="font-size:13px; color:var(--muted); line-height:1.6; margin-bottom:12px;">
                The backend server is required to search for apartments. Please start it:
              </div>
              <div style="padding:12px; background:rgba(0,0,0,0.2); border-radius:8px; font-family:'Courier New', monospace; font-size:12px; color:var(--text); margin-bottom:8px;">
                cd server && npm run start
              </div>
              <div style="font-size:12px; color:var(--muted);">
                Or use: <code style="background:rgba(0,0,0,0.2); padding:2px 6px; border-radius:4px;">./start.sh</code>
              </div>
            </div>`;
          addMessageHtml('bot', html);
          
          // Try to reconnect in background
          setTimeout(async () => {
            const available = await checkBackend(1);
            if (available) {
              state.backendAvailable = true;
              addMessage('bot', '<span class="emoji">✅</span> Backend connected! You can now search for apartments.');
            }
          }, 3000);
        } else {
          // Only log non-connection errors (unexpected errors)
          if (!errText.includes('Backend not available') && !errText.includes('standalone mode')) {
            console.error('[Chat] Error:', err);
          }
          addMessage('bot', state.lang === 'uk' 
            ? 'Помилка пошуку. Перевірте консоль браузера (F12).'
            : 'Search error. Check browser console (F12).');
        }
      }
    } else {
      const msg = state.lang === 'uk'
        ? 'Опишіть місто, діапазон цін (PLN) та тип: квартира/студія/кімната. Наприклад: "Warszawa, 2000-2500 PLN, mieszkanie"'
        : 'Describe city, price range (PLN) and type: apartment/studio/room. Example: "Warszawa, 2000-2500 PLN, mieszkanie"';
      setTimeout(() => addMessage('bot', msg), 300);
    }
  }

  function parseFiltersFromText(text) {
    const t = (text || '').toLowerCase();
    const out = { filters: {}, any: false };
    const toNum = (s) => parseInt((s || '').replace(/[^0-9]/g, ''), 10);
    
    // Parse price range - improved for formats like "2000-2500 PLN" or "2000-2500"
    let m = t.match(/(\d[\d\s,]{2,})\s*[-–—]\s*(\d[\d\s,]{2,})\s*(?:pln|zł)?/i);
    if (m) {
      out.filters.priceMin = toNum(m[1]);
      out.filters.priceMax = toNum(m[2]);
    } else {
      // Try two separate numbers (can be separated by comma, space, or other chars)
      const nums = Array.from(t.matchAll(/(\d[\d\s,]{3,})\s*(?:pln|zł)?/gi)).map(x => toNum(x[1])).filter(n => n >= 100 && n <= 50000);
      if (nums.length >= 2) {
        out.filters.priceMin = Math.min(...nums);
        out.filters.priceMax = Math.max(...nums);
      } else if (nums.length === 1) {
        out.filters.priceMax = nums[0];
      }
    }
    
    // Parse type - improved matching with "rent" handling
    if (/kawalerk|studio|студ/i.test(t)) out.filters.type = 'studio';
    else if (/pokój|pokoju|room|кімнат/i.test(t)) out.filters.type = 'room';
    else if (/mieszkan|apartment|квартир|flat/i.test(t)) out.filters.type = 'apartment';
    // If "rent" is mentioned but no specific type, default to apartment
    if (!out.filters.type && (/wynajem|rent|оренд/i.test(t))) {
      out.filters.type = 'apartment';
    }
    
    // Parse city - improved with accents and variations
    const cityMap = {
      'warsaw': 'warszawa', 'warszawa': 'warszawa', 'варшава': 'warszawa', 'warszawie': 'warszawa',
      'krakow': 'krakow', 'kraków': 'krakow', 'krakowie': 'krakow', 'краків': 'krakow',
      'wroclaw': 'wroclaw', 'wrocław': 'wroclaw', 'wroclawiu': 'wroclaw', 'вроцлав': 'wroclaw',
      'poznan': 'poznan', 'poznań': 'poznan', 'poznaniu': 'poznan', 'познань': 'poznan',
      'gdansk': 'gdansk', 'gdańsk': 'gdansk', 'gdansku': 'gdansk', 'гданськ': 'gdansk',
      'gdynia': 'gdynia', 'gdyni': 'gdynia', 'гдиня': 'gdynia', 'ґдиня': 'gdynia',
      'szczecin': 'szczecin', 'szczecinie': 'szczecin', 'щецин': 'szczecin',
      'katowice': 'katowice', 'katowicach': 'katowice', 'катовіце': 'katowice',
      'lublin': 'lublin', 'lublinie': 'lublin', 'люблін': 'lublin',
      'bialystok': 'bialystok', 'białystok': 'bialystok', 'bialystoku': 'bialystok', 'білосток': 'bialystok',
      'lodz': 'lodz', 'łódź': 'lodz', 'lodzi': 'lodz', 'лодзь': 'lodz'
    };
    
    for (const [k, v] of Object.entries(cityMap)) {
      if (t.includes(k)) {
        out.filters.city = v;
        break;
      }
    }
    
    // If we have at least city OR (price OR type), consider it valid
    out.any = out.filters.city || out.filters.priceMin != null || out.filters.priceMax != null || out.filters.type;
    
    return out;
  }

  function summarizeFilters(f) {
    const parts = [];
    if (f.city && f.city !== 'any') parts.push(`${f.city}`);
    if (f.type && f.type !== 'any') parts.push(`${f.type}`);
    if (f.priceMin != null || f.priceMax != null) {
      const lo = f.priceMin != null ? formatPln(f.priceMin) : '0';
      const hi = f.priceMax != null ? formatPln(f.priceMax) : '∞';
      parts.push(`PLN ${lo}-${hi}`);
    }
    return 'Search: ' + (parts.join(', ') || (state.lang === 'uk' ? 'уточніть критерії' : 'specify criteria'));
  }

  // Try reading cached snapshot from server or static file
  async function tryFallbackData(filters) {
    // Try API endpoint first
    try {
      const res = await fetch('/api/latest', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const key = `${filters.city}:${filters.type || 'any'}:${filters.priceMin || ''}-${filters.priceMax || ''}`;
        const items = data?.results?.[key] || [];
        return items.filter(it => {
          if (filters.priceMin != null && it.pricePln < filters.priceMin) return false;
          if (filters.priceMax != null && it.pricePln > filters.priceMax) return false;
          return true;
        });
      }
    } catch {}

    // Fallback to static file served by backend
    try {
      const res = await fetch('/data/latest.json', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const key = `${filters.city}:${filters.type || 'any'}:${filters.priceMin || ''}-${filters.priceMax || ''}`;
        const items = data?.results?.[key] || [];
        return items.filter(it => {
          if (filters.priceMin != null && it.pricePln < filters.priceMin) return false;
          if (filters.priceMax != null && it.pricePln > filters.priceMax) return false;
          return true;
        });
      }
    } catch {}

    return [];
  }


  function openChat() {
    $('#chat-panel').classList.add('open', 'fullscreen');
    $('#chat-panel').setAttribute('aria-hidden', 'false');
    document.body.classList.add('chat-active');
    $('#chat-text').focus();
  }
  function closeChat() {
    $('#chat-panel').classList.remove('open', 'fullscreen');
    $('#chat-panel').setAttribute('aria-hidden', 'true');
    document.body.classList.remove('chat-active');
  }

  function bindEvents() {
    const applyBtn = $('#apply-filters');
    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        state.filters = getFilters();
        renderResults();
      });
    }
    const resetBtn = $('#reset-filters');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        $('#price-min').value = '';
        $('#price-max').value = '';
        $('#type').value = 'any';
        $('#city').value = 'any';
        state.filters = getFilters();
        showInitialState();
      });
    }

    // Language toggle disabled - always EN
    // $('#lang-toggle').addEventListener('click', () => {
    //   state.lang = state.lang === 'uk' ? 'en' : 'uk';
    //   translateUI();
    //   if (hasActiveFilters(state.filters)) {
    //     renderResults();
    //   } else {
    //     showInitialState();
    //   }
    // });

    const fab = $('#chat-fab'); if (fab) fab.addEventListener('click', openChat);
    const close = $('#chat-close'); if (close) close.addEventListener('click', closeChat);

    // Chat form handler
    const chatForm = $('#chat-form');
    const chatInput = $('#chat-text');
    
    if (!chatForm) {
      console.error('[App] Chat form not found!');
    }
    if (!chatInput) {
      console.error('[App] Chat input not found!');
    }
    
    if (chatForm && chatInput) {
      chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const val = chatInput.value.trim();
        console.log('[Chat] Form submitted with value:', val);
        
        if (!val) {
          console.log('[Chat] Empty input, ignoring');
          return;
        }
        
        // Clear input
        chatInput.value = '';
        
        // Add user message
        addMessage('user', val);
        console.log('[Chat] User message added');
        
        // Hide hero text if visible
        const messages = $('#chat-messages');
        if (messages) {
          const hero = messages.querySelector('.hero');
          if (hero) {
            messages.classList.remove('empty');
            hero.remove();
            console.log('[Chat] Hero text removed');
          }
        }
        
        // Process request
        try {
          console.log('[Chat] Calling botReply...');
          await botReply(val);
          console.log('[Chat] botReply completed');
        } catch (err) {
          console.error('[Chat] Error in botReply:', err);
          addMessage('bot', state.lang === 'uk' 
            ? 'Вибач, сталася помилка. Спробуй ще раз.'
            : 'Sorry, an error occurred. Please try again.');
        }
      });
      
      // Also handle Enter key
      chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          chatForm.dispatchEvent(new Event('submit'));
        }
      });
      
      console.log('[App] Chat form initialized');
    }

    // Results will appear only after clicking Apply
  }

  async function checkBackend(retries = 3) {
    for (let i = 0; i < retries; i++) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 2000);
        const res = await fetch('/api/health', { method: 'GET', signal: controller.signal });
        clearTimeout(timeout);
        if (res.ok) {
          return true;
        }
      } catch {
        // Wait before retry (except on last attempt)
        if (i < retries - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
    }
    return false;
  }

  function init() {
    console.log('[App] Initializing...');
    
    // Always check backend and retry if needed
    checkBackend(3).then(available => {
      state.backendAvailable = available;
      if (available) {
        console.log('[App] ✅ Backend connected - ready to search');
      } else {
        console.log('[App] ⚠️ Backend not available - will retry on search');
        // Show a message in chat that backend is needed
        setTimeout(() => {
          if ($('#chat-messages').children.length <= 1) {
            // Only show if chat is empty (just hero text)
            const html = `
              <div style="padding:12px; background:rgba(255,193,7,0.08); border-radius:8px; border:1px solid rgba(255,193,7,0.2); font-size:13px; color:var(--muted);">
                <span class="emoji">ℹ️</span> Backend server is starting. If search doesn't work, run: <code style="background:rgba(0,0,0,0.2); padding:2px 4px; border-radius:3px;">cd server && npm run start</code>
              </div>`;
            addMessageHtml('bot', html);
          }
        }, 2000);
      }
    }).catch(() => {
      state.backendAvailable = false;
    });

    // populate cities
    const cities = [
      { value: 'any', labelUk: 'Будь-яке', labelEn: 'Any' },
      { value: 'warszawa', labelUk: 'Варшава', labelEn: 'Warsaw' },
      { value: 'krakow', labelUk: 'Краків', labelEn: 'Krakow' },
      { value: 'wroclaw', labelUk: 'Вроцлав', labelEn: 'Wroclaw' },
      { value: 'poznan', labelUk: 'Познань', labelEn: 'Poznan' },
      { value: 'gdansk', labelUk: 'Ґданськ', labelEn: 'Gdansk' },
      { value: 'gdynia', labelUk: 'Ґдиня', labelEn: 'Gdynia' },
      { value: 'szczecin', labelUk: 'Щецин', labelEn: 'Szczecin' },
      { value: 'katowice', labelUk: 'Катовіце', labelEn: 'Katowice' },
      { value: 'lublin', labelUk: 'Люблін', labelEn: 'Lublin' },
      { value: 'bialystok', labelUk: 'Білосток', labelEn: 'Bialystok' },
      { value: 'lodz', labelUk: 'Лодзь', labelEn: 'Lodz' }
    ];
    const citySel = document.getElementById('city');
    if (citySel) {
      citySel.innerHTML = cities.map(c => `<option value="${c.value}">${state.lang === 'uk' ? c.labelUk : c.labelEn}</option>`).join('');
      citySel.value = state.filters.city || 'any';
    }
    translateUI();
    showInitialState();
    bindEvents();
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    // DOM already loaded
    init();
  }
})();


