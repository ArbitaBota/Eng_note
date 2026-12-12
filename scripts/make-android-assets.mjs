// 안드로이드 런처 아이콘·스플래시 생성 (Playwright 필요). 아이콘 디자인을 바꿀 때만 실행.
//   NODE_PATH=$(npm root -g) node scripts/make-android-assets.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');

const RES = 'android/app/src/main/res';
const BLUE = '#1B64DA';
// public/icon.svg 와 같은 그림 (선 3개 + 점). viewBox 512 기준.
const marks = `<path d="M150 176h132M150 256h212M150 336h160" stroke="#fff" stroke-width="40" stroke-linecap="round" fill="none"/><circle cx="364" cy="176" r="28" fill="#E8F3FF"/>`;
const full = (rx) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="${rx}" fill="${BLUE}"/>${marks}</svg>`;
// 적응형 아이콘 전경: 108dp 캔버스 중 가운데 66dp 안에 들어가게 축소
const fg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><g transform="translate(256 256) scale(0.62) translate(-256 -256)">${marks}</g></svg>`;

const browser = await chromium.launch({ args: ['--no-proxy-server'] });
const page = await browser.newPage();
async function render(svg, w, h, file, bg = 'transparent', iconSize = 0) {
  await page.setViewportSize({ width: w, height: h });
  const inner = iconSize
    ? `<div style="width:${iconSize}px;height:${iconSize}px">${svg.replace('<svg ', `<svg width="${iconSize}" height="${iconSize}" `)}</div>`
    : svg.replace('<svg ', `<svg width="${w}" height="${h}" `);
  await page.setContent(`<style>*{margin:0}html,body{width:${w}px;height:${h}px;background:${bg};display:flex;align-items:center;justify-content:center;overflow:hidden}</style>${inner}`);
  await page.screenshot({ path: file, omitBackground: bg === 'transparent' });
}

const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [d, k] of Object.entries(dens)) {
  const dir = path.join(RES, `mipmap-${d}`);
  await render(full(112), 48 * k, 48 * k, path.join(dir, 'ic_launcher.png'));
  await render(full(256), 48 * k, 48 * k, path.join(dir, 'ic_launcher_round.png'));
  await render(fg, 108 * k, 108 * k, path.join(dir, 'ic_launcher_foreground.png'));
}

// 스플래시: 기존 파일 크기 그대로, 배경 #F2F4F6 + 가운데 아이콘
const { default: sizeOf } = { default: (f) => { const b = fs.readFileSync(f); return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }; } };
for (const dir of fs.readdirSync(RES).filter((x) => x.startsWith('drawable'))) {
  const f = path.join(RES, dir, 'splash.png');
  if (!fs.existsSync(f)) continue;
  const { width, height } = sizeOf(f);
  await render(full(112), width, height, f, '#F2F4F6', Math.round(Math.min(width, height) * 0.22));
}

fs.writeFileSync(path.join(RES, 'values/ic_launcher_background.xml'),
  `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${BLUE}</color>\n</resources>\n`);
await browser.close();
console.log('done');
