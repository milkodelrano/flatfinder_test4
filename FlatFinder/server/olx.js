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
  if (priceMin) params.append('search[filter_float_price:from]', String(priceMin));
  if (priceMax) params.append('search[filter_float_price:to]', String(priceMax));
  // Attempt to map type to OLX categories/filters
  let path;
  if (type === 'room') {
    path = citySlug ? `/nieruchomosci/stancje-pokoje/${citySlug}/` : '/nieruchomosci/stancje-pokoje/';
  } else {
    path = citySlug ? `/nieruchomosci/mieszkania/${citySlug}/` : '/nieruchomosci/mieszkania/';
    if (type === 'studio') {
      // Heuristic: one room filter
      params.append('search[filter_enum_number_of_rooms][0]', 'one');
    }
  }
  return `https://www.olx.pl${path}?${params.toString()}`;
}

export async function fetchFromOlx({ city, type, priceMin, priceMax }) {
  const url = buildUrl({ city, priceMin, priceMax, type });
  console.log('[OLX] Fetching:', url);
  
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/118.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pl-PL,pl;q=0.9',
        'Referer': 'https://www.olx.pl/'
      }
    });
    
    const html = await res.text();
    const $ = cheerio.load(html);
    const items = [];
    
    // Try multiple selectors for OLX listings
    const listingSelectors = [
      "a[data-cy='listing-ad-title']",
      'a[href*="/oferta/"]',
      'a[href*="/d/oferta/"]',
      '[data-cy="l-card"] a',
      '.offer-wrapper a',
      'div[data-cy] a'
    ];
    
    for (const selector of listingSelectors) {
      $(selector).each((_, el) => {
        const link = $(el);
        const title = link.text().trim();
        let href = link.attr('href');
        
        if (!title || !href || title.length < 5) return;
        
        // Normalize URL
        if (!href.startsWith('http')) {
          href = href.startsWith('/') ? `https://www.olx.pl${href}` : `https://www.olx.pl/${href}`;
        }
        
        // Find parent card for additional info
        const card = link.closest('div, article, [data-cy]');
        const cardText = card.text() || '';
        
        // Extract price - try multiple patterns
        const pricePatterns = [
          card.find("p[data-testid='ad-price']").text(),
          card.find('.price').text(),
          cardText.match(/([0-9\s,]{4,})\s*zł/i)?.[0] || '',
          cardText.match(/([0-9\s,]{4,})\s*PLN/i)?.[0] || ''
        ];
        
        let pricePln;
        for (const priceText of pricePatterns) {
          if (priceText) {
            const match = priceText.match(/([0-9\s,]{3,})\s*(?:zł|PLN|pln)/i);
            if (match) {
              pricePln = parseInt((match[1] || '').replace(/[^0-9]/g, ''), 10);
              if (pricePln && pricePln > 100 && pricePln < 50000) break;
            }
          }
        }
        
        // Extract image
        const img = card.find('img').first().attr('src') || 
                   card.find('img').first().attr('data-src') ||
                   card.find('img').first().attr('data-lazy') || '';
        
        // Extract location
        const locationSelectors = [
          "p[data-testid='location-date']",
          '.location',
          '[data-testid="location"]'
        ];
        let cityText = city || '';
        for (const locSel of locationSelectors) {
          const locEl = card.find(locSel);
          if (locEl.length) {
            cityText = locEl.text().trim().split('-')[0]?.trim() || cityText;
            break;
          }
        }
        
        // Extract area if available
        const areaMatch = cardText.match(/(\d+(?:[.,]\d+)?)\s*m[²2]/i);
        const area = areaMatch ? Math.round(parseFloat(areaMatch[1].replace(',', '.'))) : undefined;
        
        items.push({
          source: 'olx',
          title: title.trim(),
          url: href,
          pricePln: pricePln && pricePln > 100 ? pricePln : undefined,
          img: img.startsWith('http') ? img : img ? `https://www.olx.pl${img}` : '',
          city: cityText || city || '',
          type,
          size: area,
        });
      });
      
      if (items.length > 0) break; // Found items, stop trying other selectors
    }
    
    console.log(`[OLX] Found ${items.length} items`);
    return items.slice(0, 30);
  } catch (err) {
    console.error('[OLX] Error:', err.message);
    return [];
  }
}


