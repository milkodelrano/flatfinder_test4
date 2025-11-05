import { fetchFromOlx } from '../../server/olx.js';
import { fetchFromOtodom } from '../../server/otodom.js';
import { fetchFromMorizon } from '../../server/morizon.js';

export default async function handler(req, res) {
  // Vercel KV for storage
  let kv;
  try {
    const kvModule = await import('@vercel/kv');
    kv = kvModule.kv;
  } catch (e) {
    kv = null;
  }
  // Verify this is a cron request from Vercel
  // Vercel automatically adds 'x-vercel-cron' header for scheduled cron jobs
  const isVercelCron = req.headers['x-vercel-cron'] === '1';
  
  // For manual triggers (testing), allow Bearer token auth
  const authHeader = req.headers.authorization;
  const isValidManual = authHeader === `Bearer ${process.env.CRON_SECRET}`;
  
  if (!isVercelCron && !isValidManual) {
    return res.status(401).json({ 
      error: 'Unauthorized',
      message: 'This endpoint can only be called by Vercel cron jobs or with valid CRON_SECRET'
    });
  }

  try {
    const configs = [
      { city: 'warszawa', type: 'apartment', priceMin: 0, priceMax: 4500 },
      { city: 'warszawa', type: 'studio', priceMin: 0, priceMax: 3000 },
      { city: 'krakow', type: 'apartment', priceMin: 0, priceMax: 4000 },
      { city: 'wroclaw', type: 'apartment', priceMin: 0, priceMax: 4000 },
      { city: 'gdansk', type: 'apartment', priceMin: 0, priceMax: 4500 },
    ];

    const results = {};
    for (const cfg of configs) {
      const key = `${cfg.city}:${cfg.type}:${cfg.priceMin || ''}-${cfg.priceMax || ''}`;
      try {
        const [morizon, otodom, olx] = await Promise.all([
          fetchFromMorizon(cfg).catch(() => []),
          fetchFromOtodom(cfg).catch(() => []),
          fetchFromOlx(cfg).catch(() => []),
        ]);
        const items = [...morizon, ...otodom, ...olx];

        // Deduplicate
        const seen = new Set();
        const dedup = [];
        for (const it of items) {
          const uid = it.url || `${it.title}-${it.pricePln}-${it.city}`;
          if (seen.has(uid)) continue;
          seen.add(uid);
          dedup.push(it);
        }

        // Sort
        dedup.sort((a, b) => {
          let sa = 0, sb = 0;
          if (a.pricePln && a.pricePln > 0) sa += 10;
          if (b.pricePln && b.pricePln > 0) sb += 10;
          if (a.img && a.img.length > 10) sa += 5;
          if (b.img && b.img.length > 10) sb += 5;
          if (a.size || a.beds != null) sa += 3;
          if (b.size || b.beds != null) sb += 3;
          if (a.source === 'morizon') sa += 2;
          if (b.source === 'morizon') sb += 2;
          if (sa === sb) {
            const pa = a.pricePln || 999999;
            const pb = b.pricePln || 999999;
            return pa - pb;
          }
          return sb - sa;
        });

        results[key] = dedup.slice(0, 50);
        console.log(`[Cron] Saved ${dedup.length} items for key: ${key}`);
      } catch (err) {
        console.error(`[Cron] Error processing ${key}:`, err);
        results[key] = [];
      }
    }

    const snapshot = {
      generatedAt: new Date().toISOString(),
      results,
    };

    console.log('[Cron] Snapshot keys:', Object.keys(results));
    console.log('[Cron] Total items in snapshot:', Object.values(results).reduce((sum, arr) => sum + arr.length, 0));

    // Save to KV storage
    try {
      if (kv) {
        await kv.set('latest:snapshot', snapshot);
        console.log('[Cron] ✅ Snapshot saved to KV storage');
        console.log('[Cron] Snapshot size:', JSON.stringify(snapshot).length, 'bytes');
      } else {
        console.log('[Cron] ⚠️ KV not available, skipping storage');
      }
    } catch (e) {
      console.error('[Cron] ❌ KV storage error:', e);
    }

    res.json({ success: true, generatedAt: snapshot.generatedAt });
  } catch (e) {
    console.error('[Cron] Update failed:', e);
    res.status(500).json({ error: e.message });
  }
}

