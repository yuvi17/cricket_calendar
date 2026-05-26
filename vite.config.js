import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const CRICHEROES_BASE = 'https://cricheroes.com';

// Browser-like headers required by CricHeroes (Next.js _next/data endpoints)
// Headers that satisfy Cloudflare's browser checks on cricheroes.com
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

export default defineConfig({
  // SPA mode: serve index.html for all non-asset routes
  appType: 'spa',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Proxy all /api/cricheroes/* calls to cricheroes.com, injecting required headers.
      // This replaces the Express proxy server entirely in development.
      '/api/cricheroes': {
        target: CRICHEROES_BASE,
        changeOrigin: true,
        // Strip /api/cricheroes prefix so the path goes directly to cricheroes.com
        rewrite: (path) => path.replace(/^\/api\/cricheroes/, ''),
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            Object.entries(PROXY_HEADERS).forEach(([k, v]) => {
              proxyReq.setHeader(k, v);
            });
          });
        },
      },
    },
  },
});
