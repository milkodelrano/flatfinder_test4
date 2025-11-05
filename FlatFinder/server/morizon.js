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
  const citySlug = CITY_MAP[city] || '';
  const params = new URLSearchParams();
  
  // Morizon uses different URL structure
  // Base path for rent (wynajem)
  let path = '/wynajem/mieszkania';
  
  // Add city if specified
  if (citySlug) {
    path = `/wynajem/mieszkania/${citySlug}`;
  }
  
  // Price filters
  if (priceMin) params.append('ps[rent][from]', String(priceMin));
  if (priceMax) params.append('ps[rent][to]', String(priceMax));
  
  // Room type filters for studio/kawalerka
  if (type === 'studio') {
    params.append('ps[rooms][0]', '1');
  } else if (type === 'room') {
    // For rooms, use different path
    path = citySlug ? `/wynajem/pokoje/${citySlug}` : '/wynajem/pokoje';
  }
  
  const fullUrl = `https://www.morizon.pl${path}?${params.toString()}`;
  console.log('[Morizon] Fetching:', fullUrl);
  return fullUrl;
}

function pickImage(offer) {
  return (
    offer?.photos?.[0]?.url ||
    offer?.photos?.[0]?.medium ||
    offer?.photos?.[0]?.large ||
    offer?.image ||
    offer?.thumbnail ||
    ''
  );
}

function coerceNumber(n) {
  if (typeof n === 'number') return n;
  if (typeof n === 'string') {
    const cleaned = n.replace(/[^0-9]/g, '');
    return parseInt(cleaned, 10) || undefined;
  }
  return undefined;
}

function mapOffer(offer, fallbackCity, type) {
  // Extract URL - Morizon uses slugs like /oferty/wynajem/mieszkanie/id-slug/
  let url = offer?.url || offer?.slug || offer?.id || '';
  if (url && !url.startsWith('http')) {
    if (url.startsWith('/')) {
      url = `https://www.morizon.pl${url}`;
    } else {
      url = `https://www.morizon.pl/oferty/wynajem/mieszkanie/${url}`;
    }
  }
  
  const price = offer?.price || offer?.rentPrice || offer?.pricePerMonth;
  const area = offer?.area || offer?.surface || offer?.size;
  const rooms = offer?.rooms || offer?.roomsNumber || offer?.roomCount;
  
  return {
    source: 'morizon',
    title: offer?.title || offer?.name || offer?.header || '',
    url: url || 'https://www.morizon.pl',
    pricePln: coerceNumber(price),
    img: pickImage(offer),
    city: offer?.city || offer?.location || fallbackCity || '',
    type: type || 'apartment',
    size: coerceNumber(area),
    beds: coerceNumber(rooms),
  };
}

function extractOffersFromData(data, fallbackCity, type) {
  const candidates = [];
  
  // Try common data structures in Morizon
  const pushMapped = (arr) => {
    if (Array.isArray(arr)) {
      for (const o of arr) {
        const mapped = mapOffer(o, fallbackCity, type);
        if (mapped.url && mapped.title) {
          candidates.push(mapped);
        }
      }
    }
  };
  
  // Try various paths in response
  pushMapped(data?.offers);
  pushMapped(data?.results);
  pushMapped(data?.items);
  pushMapped(data?.data?.offers);
  pushMapped(data?.data?.results);
  pushMapped(data?.props?.pageProps?.offers);
  pushMapped(data?.props?.pageProps?.results);
  
  // Deep scan for offer-like objects
  const stack = [data];
  const seen = new Set();
  while (stack.length && candidates.length < 20) {
    const node = stack.pop();
    if (!node || typeof node !== 'object') continue;
    if (seen.has(node)) continue;
    seen.add(node);
    
    if (Array.isArray(node) && node.length > 0) {
      const first = node[0];
      if (first && typeof first === 'object' && (first.title || first.name || first.price || first.area)) {
        pushMapped(node);
        continue;
      }
    }
    
    for (const k of Object.keys(node)) {
      stack.push(node[k]);
    }
  }
  
  // Deduplicate
  const unique = [];
  const urls = new Set();
  for (const it of candidates) {
    if (!it.url || urls.has(it.url)) continue;
    urls.add(it.url);
    unique.push(it);
  }
  
  return unique;
}

export async function fetchFromMorizon({ city, type, priceMin, priceMax }) {
  const url = buildUrl({ city, type, priceMin, priceMax });
  
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'pl-PL,pl;q=0.9,en-US;q=0.8,en;q=0.7',
        'Cache-Control': 'no-cache',
        'Referer': 'https://www.morizon.pl/'
      }
    });
    
    const html = await res.text();
    const $ = cheerio.load(html);
    let items = [];
    
    // Try to find JSON data in script tags
    $('script[type="application/json"], script#__NEXT_DATA__').each((_, el) => {
      try {
        const data = JSON.parse($(el).html());
        const extracted = extractOffersFromData(data, city, type);
        if (extracted.length > 0) {
          items = extracted;
        }
      } catch (_) {
        // Ignore parse errors
      }
    });
    
    // Fallback: scrape HTML directly with multiple selectors
    if (items.length === 0) {
      // Try different selectors for Morizon listings
      const selectors = [
        'article[class*="offer"]',
        '[data-offer-id]',
        '.property-item',
        '.offer-item',
        '[class*="ListingCard"]',
        '[class*="PropertyCard"]',
        'div[class*="offer"]',
        'div[class*="property"]'
      ];
      
      for (const selector of selectors) {
        $(selector).each((_, el) => {
          const card = $(el);
          
          // Find title and link - try multiple patterns
          const titleEl = card.find('h2 a, h3 a, h4 a, .title a, .offer-title a, [class*="title"] a, a[href*="/oferty"]').first();
          const title = titleEl.text().trim() || card.find('h2, h3, h4, .title, [class*="title"]').first().text().trim();
          const href = titleEl.attr('href') || card.find('a[href*="/oferty"], a[href*="/wynajem"]').first().attr('href') || '';
          
          if (!title || !href || title.length < 5) return;
          
          let url = href;
          if (!url.startsWith('http')) {
            url = url.startsWith('/') ? `https://www.morizon.pl${url}` : `https://www.morizon.pl/${url}`;
          }
          
          // Extract price - try multiple patterns
          const priceText = card.text();
          const pricePatterns = [
            /(\d[\d\s]{3,})\s*zł/i,
            /(\d[\d\s]{3,})\s*PLN/i,
            /cena[:\s]+(\d[\d\s]{3,})/i,
            /(\d[\d\s]{3,})\s*pln/i
          ];
          let pricePln;
          for (const pattern of pricePatterns) {
            const match = priceText.match(pattern);
            if (match) {
              pricePln = parseInt((match[1] || '').replace(/[^0-9]/g, ''), 10);
              if (pricePln && pricePln > 100) break;
            }
          }
          
          // Extract image
          const img = card.find('img').first().attr('src') || 
                     card.find('img').first().attr('data-src') || 
                     card.find('img').first().attr('data-lazy-src') || '';
          
          // Extract area
          const areaMatch = priceText.match(/(\d+(?:[.,]\d+)?)\s*m[²2]/i);
          const area = areaMatch ? parseFloat(areaMatch[1].replace(',', '.')) : undefined;
          
          // Extract rooms
          const roomsMatch = priceText.match(/(\d+)\s*(?:pok|room|izb)/i);
          const rooms = roomsMatch ? parseInt(roomsMatch[1], 10) : undefined;
          
          items.push({
            source: 'morizon',
            title: title.trim(),
            url,
            pricePln: pricePln && pricePln > 100 ? pricePln : undefined,
            img: img.startsWith('http') ? img : img ? `https://www.morizon.pl${img}` : '',
            city: city || '',
            type,
            size: area ? Math.round(area) : undefined,
            beds: rooms,
          });
        });
        
        if (items.length > 0) break; // Found items, stop trying other selectors
      }
    }
    
    console.log(`[Morizon] Found ${items.length} items`);
    return items.slice(0, 30); // Limit results
  } catch (err) {
    console.error('[Morizon] Error:', err.message);
    return [];
  }
}

