import { fetchFromOlx } from '../server/olx.js';
import { fetchFromOtodom } from '../server/otodom.js';
import { fetchFromMorizon } from '../server/morizon.js';

export default async function handler(req, res) {
  // Vercel KV is optional - will work without it too
  let kv;
  try {
    const kvModule = await import('@vercel/kv');
    kv = kvModule.kv;
  } catch (e) {
    // KV not available, will use no cache
    kv = null;
  }
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const city = (req.query.city || 'any').toString();
  const type = (req.query.type || 'any').toString();
  const priceMin = parseInt(req.query.priceMin, 10) || undefined;
  const priceMax = parseInt(req.query.priceMax, 10) || undefined;
  const source = (req.query.source || 'all').toString();

  const key = `search:${source}:${city}:${type}:${priceMin || ''}:${priceMax || ''}`;
  console.log('[API Search] Request:', { city, type, priceMin, priceMax, source });
  
  // Try to get from cache (if KV is available)
  try {
    if (kv) {
      const cached = await kv.get(key);
      if (cached) {
        console.log('[API Search] ✅ Returning cached result');
        return res.json(cached);
      }
      console.log('[API Search] No cache found, scraping...');
    }
  } catch (e) {
    console.log('[API Search] KV not available, scraping...');
  }

  try {
    console.log('[API Search] Starting scrape...');
    let items = [];
    if (source === 'olx') {
      items = await fetchFromOlx({ city, type, priceMin, priceMax }).catch(() => []);
    } else if (source === 'otodom') {
      items = await fetchFromOtodom({ city, type, priceMin, priceMax }).catch(() => []);
    } else if (source === 'morizon') {
      items = await fetchFromMorizon({ city, type, priceMin, priceMax }).catch(() => []);
    } else {
      // Search all sources in parallel
      const [morizon, otodom, olx] = await Promise.all([
        fetchFromMorizon({ city, type, priceMin, priceMax }).catch(() => []),
        fetchFromOtodom({ city, type, priceMin, priceMax }).catch(() => []),
        fetchFromOlx({ city, type, priceMin, priceMax }).catch(() => []),
      ]);
      items = [...morizon, ...otodom, ...olx];
    }

    // Deduplicate
    const dedup = [];
    const seen = new Set();
    for (const it of items) {
      const uid = it.url || `${it.title}-${it.pricePln}-${it.city}`;
      if (seen.has(uid)) continue;
      seen.add(uid);
      dedup.push(it);
    }

    // Sort by quality
    dedup.sort((a, b) => {
      let scoreA = 0;
      let scoreB = 0;
      if (a.pricePln && a.pricePln > 0) scoreA += 10;
      if (b.pricePln && b.pricePln > 0) scoreB += 10;
      if (a.img && a.img.length > 10) scoreA += 5;
      if (b.img && b.img.length > 10) scoreB += 5;
      if (a.size || a.beds != null) scoreA += 3;
      if (b.size || b.beds != null) scoreB += 3;
      if (a.source === 'morizon') scoreA += 2;
      if (b.source === 'morizon') scoreB += 2;
      if (scoreB === scoreA) {
        const priceA = a.pricePln || 999999;
        const priceB = b.pricePln || 999999;
        return priceA - priceB;
      }
      return scoreB - scoreA;
    });

    const result = { items: dedup.slice(0, 50) };
    console.log('[API Search] ✅ Scrape complete, items:', result.items.length);
    
    // Cache result (if KV is available)
    try {
      if (kv) {
        await kv.set(key, result, { ex: 60 }); // Cache for 60 seconds
        console.log('[API Search] Cached result');
      }
    } catch (e) {
      console.error('[API Search] Cache error:', e);
    }

    res.json(result);
  } catch (e) {
    console.error('[API Search] ❌ Error:', e);
    res.status(500).json({ items: [], error: 'scrape_failed' });
  }
}

