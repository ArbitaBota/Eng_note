// public/icon.svg → PNG 아이콘 생성 (Playwright 필요). 아이콘을 바꿀 때만 실행.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
const svg = fs.readFileSync('public/icon.svg', 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, pad] of [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['apple-touch-icon.png', 180, 0]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}body{background:#1B64DA}</style><div style="width:${size}px;height:${size}px;padding:${pad}px;box-sizing:border-box">${svg.replace('rx="112"', 'rx="0"').replace('<svg ', `<svg width="${size}" height="${size}" `)}</div>`);
  await page.screenshot({ path: `public/${name}` });
}
await browser.close();
