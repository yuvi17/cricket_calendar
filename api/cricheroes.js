/**
 * Vercel Serverless Function — CricHeroes Proxy
 *
 * Routes: /api/cricheroes/[...path]
 *
 * Forwards requests to cricheroes.com with all headers required to satisfy
 * Cloudflare's browser checks, then returns the response to the client
 * with CORS headers so the React frontend can fetch it.
 *
 * This replaces the Vite proxy (used only in dev) for production.
 */

const CRICHEROES_BASE = 'https://cricheroes.com';

const PROXY_HEADERS = {
  'accept': '*/*',
  'accept-language': 'en-GB,en-US;q=0.9,en;q=0.8',
  'user-agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
    '(KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36',
  'x-nextjs-data': '1',
  'referer': 'https://cricheroes.com/team-profile/1698808/sculptor-xi/members',
  'sec-fetch-dest': 'empty',
  'sec-fetch-mode': 'cors',
  'sec-fetch-site': 'same-origin',
  'sec-ch-ua': '"Chromium";v="148", "Google Chrome";v="148", "Not/A)Brand";v="99"',
  'sec-ch-ua-mobile': '?0',
  'sec-ch-ua-platform': '"macOS"',
  'priority': 'u=1, i',
};

export default async function handler(req, res) {
  // Extract the path after /api/cricheroes
  // Vercel gives us req.url = /api/cricheroes/some/path?query=1
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname.replace(/^\/api\/cricheroes/, '') || '/';
  const search = url.search || '';
  const targetUrl = `${CRICHEROES_BASE}${pathname}${search}`;

  // CORS preflight
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: 'GET',
      headers: PROXY_HEADERS,
      redirect: 'follow',
    });

    // Forward content-type from upstream
    const contentType = upstream.headers.get('content-type') || 'application/json';
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'no-store');

    const body = await upstream.text();
    return res.status(upstream.status).send(body);
  } catch (err) {
    console.error('[cricheroes proxy] Error:', err.message);
    return res.status(502).json({ error: `Proxy error: ${err.message}` });
  }
}
