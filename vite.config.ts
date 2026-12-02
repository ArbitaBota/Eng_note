import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(import.meta.dirname, 'data');

/**
 * 루트의 data/ 폴더를 그대로 /data/ 경로로 제공한다.
 * - dev: 미들웨어로 서빙
 * - build: dist/data/ 로 복사 (JSON은 수정하지 않음)
 * JSON은 번들에 넣지 않고 런타임에 fetch 하므로, dist/data/ 파일만 바꿔도 동작한다.
 */
function serveDataFolder(): Plugin {
  return {
    name: 'serve-data-folder',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url ?? '').split('?')[0]);
        const m = url.match(/\/data\/([^/]+\.json)$/);
        if (!m) return next();
        const file = path.join(DATA_DIR, m[1]);
        if (!fs.existsSync(file)) return next();
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        fs.createReadStream(file).pipe(res);
      });
    },
    generateBundle() {
      if (!fs.existsSync(DATA_DIR)) return;
      for (const f of fs.readdirSync(DATA_DIR)) {
        if (!f.endsWith('.json')) continue;
        this.emitFile({ type: 'asset', fileName: `data/${f}`, source: fs.readFileSync(path.join(DATA_DIR, f)) });
      }
    },
  };
}

// GitHub Pages 주소가 https://<user>.github.io/<repo>/ 이므로 빌드 시 base를 저장소 이름으로.
// 다른 저장소 이름으로 배포하면 BASE_PATH 환경변수로 덮어쓰기.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? process.env.BASE_PATH ?? '/Eng_note/' : '/',
  plugins: [
    react(),
    serveDataFolder(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: '영어 노트',
        short_name: '영어노트',
        description: '나만의 영어 공부 앱 — 오픽',
        lang: 'ko',
        theme_color: '#F2F4F6',
        background_color: '#F2F4F6',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json,webmanifest}'],
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            // 콘텐츠 JSON: 캐시를 먼저 보여 주고 뒤에서 새 버전 받아 두기
            urlPattern: ({ url }) => url.pathname.includes('/data/') && url.pathname.endsWith('.json'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'content-json' },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-files',
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
}));
