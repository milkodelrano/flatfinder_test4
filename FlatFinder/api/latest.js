export default async function handler(req, res) {
  // Vercel KV is optional
  let kv;
  try {
    const kvModule = await import('@vercel/kv');
    kv = kvModule.kv;
  } catch (e) {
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

  try {
    // Try to get from KV storage
    if (kv) {
      console.log('[API Latest] Reading from Vercel KV...');
      const data = await kv.get('latest:snapshot');
      if (data) {
        console.log('[API Latest] ✅ Got snapshot from KV');
        console.log('[API Latest] Generated at:', data.generatedAt);
        console.log('[API Latest] Keys:', Object.keys(data.results || {}));
        console.log('[API Latest] Total items:', Object.values(data.results || {}).reduce((sum, arr) => sum + arr.length, 0));
        return res.json(data);
      }
      console.log('[API Latest] No snapshot in KV');
    } else {
      console.log('[API Latest] KV not available');
    }
  } catch (e) {
    console.error('[API Latest] KV error:', e);
  }

  // Fallback: try to read from static file (if deployed with it)
  try {
    const fs = await import('fs/promises');
    const path = await import('path');
    const filePath = path.join(process.cwd(), 'data', 'latest.json');
    const fileContent = await fs.readFile(filePath, 'utf-8');
    return res.json(JSON.parse(fileContent));
  } catch (e) {
    // File not found
  }

  res.status(404).json({ error: 'no_snapshot' });
}

