import express from 'express';
import cors from 'cors';
import NodeCache from 'node-cache';
import { writeFile, mkdir, readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { fetchFromOlx } from './olx.js';
import { fetchFromOtodom } from './otodom.js';
import { fetchFromMorizon } from './morizon.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const cache = new NodeCache({ stdTTL: 60 }); // cache 60s

app.use(cors());
// Serve static data snapshots (e.g., /data/latest.json)
app.use('/data', express.static(join(__dirname, '..', 'data')));

// Background scraping to keep a fresh snapshot available even if live parsing fails
async function saveLatestData() {
  try {
    const configs = [
      { city: 'warszawa', type: 'apartment', priceMin: 0, priceMax: 4500 },
      { city: 'warszawa', type: 'studio',    priceMin: 0, priceMax: 3000 },
      { city: 'krakow',   type: 'apartment', priceMin: 0, priceMax: 4000 },
      { city: 'wroclaw',  type: 'apartment', priceMin: 0, priceMax: 4000 },
      { city: 'gdansk',   type: 'apartment', priceMin: 0, priceMax: 4500 },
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

        // Sort similar to API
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
      } catch {
        results[key] = [];
      }
    }

    const dataDir = join(__dirname, '..', 'data');
    await mkdir(dataDir, { recursive: true });
    await writeFile(join(dataDir, 'latest.json'), JSON.stringify({
      generatedAt: new Date().toISOString(),
      results,
    }, null, 2), 'utf-8');

    // Clear cache so API returns fresh data ordering next time
    cache.flushAll();
  } catch (e) {
    console.error('[Background] saveLatestData failed:', e?.message || e);
  }
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Expose latest snapshot (used by frontend fallback)
app.get('/api/latest', async (_req, res) => {
  try {
    const file = await readFile(join(__dirname, '..', 'data', 'latest.json'), 'utf-8');
    res.json(JSON.parse(file));
  } catch {
    res.status(404).json({ error: 'no_snapshot' });
  }
});

app.get('/api/search', async (req, res) => {
  const city = (req.query.city || 'any').toString();
  const type = (req.query.type || 'any').toString();
  const priceMin = parseInt(req.query.priceMin, 10) || undefined;
  const priceMax = parseInt(req.query.priceMax, 10) || undefined;
  const source = (req.query.source || 'all').toString(); // 'olx' | 'otodom' | 'morizon' | 'all'

  const key = `search:${source}:${city}:${type}:${priceMin || ''}:${priceMax || ''}`;
  const cached = cache.get(key);
  if (cached) return res.json(cached);

  try {
    let items = [];
    if (source === 'olx') {
      items = await fetchFromOlx({ city, type, priceMin, priceMax }).catch(() => []);
    } else if (source === 'otodom') {
      items = await fetchFromOtodom({ city, type, priceMin, priceMax }).catch(() => []);
    } else if (source === 'morizon') {
      items = await fetchFromMorizon({ city, type, priceMin, priceMax }).catch(() => []);
    } else {
      // Search all sources in parallel: Morizon, Otodom, OLX
      console.log(`[API] Searching all sources: Morizon, Otodom, OLX for ${city}, ${type}, ${priceMin || '?'}-${priceMax || '?'} PLN`);
      const [morizon, otodom, olx] = await Promise.all([
        fetchFromMorizon({ city, type, priceMin, priceMax }).catch((e) => {
          console.error('[API] Morizon error:', e.message);
          return [];
        }),
        fetchFromOtodom({ city, type, priceMin, priceMax }).catch((e) => {
          console.error('[API] Otodom error:', e.message);
          return [];
        }),
        fetchFromOlx({ city, type, priceMin, priceMax }).catch((e) => {
          console.error('[API] OLX error:', e.message);
          return [];
        }),
      ]);
      console.log(`[API] Results: Morizon=${morizon.length}, Otodom=${otodom.length}, OLX=${olx.length}`);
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
    
    // Sort by quality: prioritize offers with price, image, and area
    dedup.sort((a, b) => {
      let scoreA = 0;
      let scoreB = 0;
      
      // Price is important (valid price = +10)
      if (a.pricePln && a.pricePln > 0) scoreA += 10;
      if (b.pricePln && b.pricePln > 0) scoreB += 10;
      
      // Image is important (+5)
      if (a.img && a.img.length > 10) scoreA += 5;
      if (b.img && b.img.length > 10) scoreB += 5;
      
      // Area/rooms info (+3)
      if (a.size || a.beds != null) scoreA += 3;
      if (b.size || b.beds != null) scoreB += 3;
      
      // Morizon offers prioritized (+2) - usually better quality
      if (a.source === 'morizon') scoreA += 2;
      if (b.source === 'morizon') scoreB += 2;
      
      // If scores equal, sort by price (lower is better)
      if (scoreB === scoreA) {
        const priceA = a.pricePln || 999999;
        const priceB = b.pricePln || 999999;
        return priceA - priceB;
      }
      
      return scoreB - scoreA; // Higher score first
    });
    
    const result = { items: dedup.slice(0, 50) };
    cache.set(key, result);
    res.json(result);
  } catch (e) {
    res.status(500).json({ items: [], error: 'scrape_failed' });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`FlatFinder API running on http://localhost:${port}`);
  // Kick off background scrape shortly after start, then on interval
  setTimeout(() => saveLatestData(), 2000);
  setInterval(() => saveLatestData(), 15 * 60 * 1000);
});


