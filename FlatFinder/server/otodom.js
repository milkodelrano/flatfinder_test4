import * as cheerio from 'cheerio';

const CITY_MAP = {
  warszawa: 'warszawa',
  krakow: 'krakow',
  wroclaw: 'wroclaw',
  poznan: 'poznan',
  gdansk: 'gdansk',
  gdynia: 'gdynia',
  szczecin: 'szczecin',
  katowice: 'katowice',
  lublin: 'lublin',
  bialystok: 'bialystok',
  lodz: 'lodz',
};

function buildUrl({ city, priceMin, priceMax, type }) {
  const citySlug = CITY_MAP[city];
  const params = new URLSearchParams();
  // Always enforce RENT (wynajem)
  if (priceMin) params.append('priceMin', String(priceMin));
  if (priceMax) params.append('priceMax', String(priceMax));
  // Type mapping: studio/kawalerka = 1 room, room = pokoj, apartment = mieszkanie
  let base = '/pl/oferty/wynajem/mieszkanie';
  if (type === 'room') {
    base = '/pl/oferty/wynajem/pokoj';
  } else if (type === 'studio') {
    // Studio/kawalerka = one room apartment
    params.append('roomsNumber', 'ONE');
  }
  const path = citySlug ? `${base}/${citySlug}` : base;
  const fullUrl = `https://www.otodom.pl${path}?${params.toString()}`;
  console.log('[Otodom] Fetching:', fullUrl);
  return fullUrl;
}

function pickImage(obj) {
  return (
    obj?.images?.[0]?.medium ||
    obj?.images?.[0]?.large ||
    obj?.images?.[0]?.small ||
    obj?.photos?.[0]?.medium ||
    obj?.photos?.[0]?.large ||
    obj?.photos?.[0]?.thumbnail ||
    ''
  );
}

function coerceNumber(n) {
  if (typeof n === 'number') return n;
  if (typeof n === 'string') return parseInt(n.replace(/\s+/g, ''), 10) || undefined;
  return undefined;
}

function mapOffer(o, fallbackCity, type) {
  // Extract URL from various possible fields
  let slug = o?.slug || o?.url || o?.href || o?.id || '';
  // Normalize URL - ensure it's full otodom.pl URL
  if (slug && !slug.startsWith('http')) {
    // If starts with /pl/, prepend domain, otherwise add /pl/oferty/wynajem/ prefix
    if (slug.startsWith('/pl/')) {
      slug = `https://www.otodom.pl${slug}`;
    } else if (slug.startsWith('/')) {
      slug = `https://www.otodom.pl/pl${slug}`;
    } else if (slug) {
      slug = `https://www.otodom.pl/pl/oferty/wynajem/mieszkanie/${slug}`;
    }
  }
  const url = slug || '';
  const price = o?.totalPrice?.value ?? o?.price?.value ?? o?.price ?? undefined;
  const area = o?.area ?? o?.property?.area ?? undefined;
  const rooms = o?.rooms ?? o?.property?.rooms ?? undefined;
  return {
    source: 'otodom',
    title: o?.title || o?.name || '',
    url,
    pricePln: coerceNumber(price),
    img: pickImage(o),
    city: o?.locationLabel || o?.location || fallbackCity || '',
    type,
    size: coerceNumber(area),
    beds: coerceNumber(rooms),
  };
}

function extractOffersFromNextData(data, fallbackCity, type) {
  const candidates = [];
  const pushMapped = (arr) => {
    if (Array.isArray(arr)) {
      for (const o of arr) {
        const mapped = mapOffer(o, fallbackCity, type);
        if (mapped.url && mapped.title) candidates.push(mapped);
      }
    }
  };
  // Known paths seen across versions
  pushMapped(data?.props?.pageProps?.data?.searchAds?.items);
  pushMapped(data?.props?.pageProps?.adList);
  pushMapped(data?.props?.pageProps?.results?.items);
  // Generic deep scan for arrays of objects that look like offers
  const stack = [data];
  const seen = new Set();
  while (stack.length) {
    const node = stack.pop();
    if (!node || typeof node !== 'object') continue;
    if (seen.has(node)) continue; seen.add(node);
    if (Array.isArray(node)) {
      if (node.length && typeof node[0] === 'object') {
        const arr = node
          .map((o) => {
            try { return mapOffer(o, fallbackCity, type); } catch { return null; }
          })
          .filter((x) => x && x.url && x.title);
        if (arr.length) candidates.push(...arr);
      }
    } else {
      for (const k of Object.keys(node)) stack.push(node[k]);
    }
  }
  // Deduplicate by URL
  const unique = [];
  const urls = new Set();
  for (const it of candidates) {
    if (!it.url || urls.has(it.url)) continue;
    urls.add(it.url);
    unique.push(it);
  }
  return unique;
}

export async function fetchFromOtodom({ city, type, priceMin, priceMax }) {
  const url = buildUrl({ city, priceMin, priceMax, type });
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
      'Accept-Language': 'pl-PL,pl;q=0.9,en-US;q=0.8,en;q=0.7',
      'Cache-Control': 'no-cache',
      'Pragma': 'no-cache'
    }
  });
  const html = await res.text();
  const $ = cheerio.load(html);
  let items = [];
  const nextDataText = $('#__NEXT_DATA__').html() || $('script#__NEXT_DATA__').html();
  if (nextDataText) {
    try {
      const data = JSON.parse(nextDataText);
      items = extractOffersFromNextData(data, city, type);
    } catch (_) {
      // ignore JSON parse errors
    }
  }
  // Fallback: try scrape visible cards with multiple selectors
  if (items.length === 0) {
    const linkSelectors = [
      'a[href*="/pl/oferty/"]',
      'a[href*="/oferty/"]',
      'a[href*="/oferta/"]',
      '[data-cy*="listing"] a',
      'article a[href*="oferty"]'
    ];
    
    for (const linkSel of linkSelectors) {
      $(linkSel).each((_, el) => {
        let href = $(el).attr('href') || '';
        if (!href || (!href.includes('/oferty/') && !href.includes('/oferta/'))) return;
        
        // Normalize href to full URL
        if (!href.startsWith('http')) {
          href = href.startsWith('/') ? `https://www.otodom.pl${href}` : `https://www.otodom.pl/${href}`;
        }
        
        // Find parent container
        const parent = $(el).closest('article, [data-cy], [class*="listing"], [class*="offer"], [class*="card"]');
        const text = parent.length ? parent.text() : $(el).text();
        
        // Extract title - try multiple patterns
        const titleSelectors = ['h2', 'h3', '[data-cy="listing-item-title"]', '.title', '[class*="title"]'];
        let title = '';
        for (const titleSel of titleSelectors) {
          const titleEl = parent.find(titleSel).first();
          if (titleEl.length) {
            title = titleEl.text().trim();
            if (title.length > 5) break;
          }
        }
        if (!title) title = $(el).text().trim() || $(el).attr('title') || '';
        
        // Extract price - try multiple patterns
        const pricePatterns = [
          text.match(/([0-9\s,]{4,})\s*zł/i),
          text.match(/([0-9\s,]{4,})\s*PLN/i),
          text.match(/PLN\s*([0-9\s,]{4,})/i),
          text.match(/cena[:\s]+([0-9\s,]{4,})/i)
        ];
        let pricePln;
        for (const pattern of pricePatterns) {
          if (pattern) {
            pricePln = coerceNumber(pattern[1]);
            if (pricePln && pricePln > 100 && pricePln < 50000) break;
          }
        }
        
        // Extract image
        const img = parent.find('img').first().attr('src') || 
                   parent.find('img').first().attr('data-src') ||
                   parent.find('img').first().attr('data-lazy') || '';
        
        // Extract area
        const areaMatch = text.match(/(\d+(?:[.,]\d+)?)\s*m[²2]/i);
        const area = areaMatch ? Math.round(parseFloat(areaMatch[1].replace(',', '.'))) : undefined;
        
        if (title && title.length > 5 && href.includes('otodom.pl')) {
          items.push({
            source: 'otodom',
            title: title.trim(),
            url: href,
            pricePln: pricePln && pricePln > 100 ? pricePln : undefined,
            img: img.startsWith('http') ? img : img ? `https://www.otodom.pl${img}` : '',
            city: city || '',
            type,
            size: area,
          });
        }
      });
      
      if (items.length > 0) break; // Found items, stop trying
    }
  }
  
  console.log(`[Otodom] Found ${items.length} items`);
  return items.slice(0, 50); // Limit to 50 items
}


