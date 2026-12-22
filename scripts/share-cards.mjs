// Optional art export, not part of the Astro build. No network or browser profile needed.
// node scripts/share-cards.mjs <path-to-Chrome-or-Edge> <scratch-directory>
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const [browser, scratch] = process.argv.slice(2);
if (!browser || !scratch) throw new Error('Pass the Chromium executable and a writable scratch directory.');
const tmp = await mkdtemp(join(scratch, 'share-'));
const local = path => new URL('../' + path, import.meta.url);
const output = fileURLToPath(local('public/og/'));
await mkdir(output, { recursive: true });
const font = path => `<link rel="stylesheet" href="${local('node_modules/' + path)}">`;
const copy = {
  ko: {
    name: '권승민', portfolio: '포트폴리오', affiliation: '호서대학교 컴퓨터공학부 · NCLab',
    featured: '대표 프로젝트', forklift: '자율 지게차', team: 'Ghost LiDAR 팀',
    work: ['2D LiDAR SLAM · 자율 주행', '팔레트 인식 · RGB 접근'],
  },
  en: {
    name: 'Kwon Seungmin', portfolio: 'Portfolio', affiliation: 'Hoseo University · NCLab',
    featured: 'Featured project', forklift: 'Autonomous Forklift', team: 'Team Ghost LiDAR',
    work: ['2D LiDAR SLAM · Autonomous navigation', 'Pallet recognition · RGB approach'],
  },
};

// The two forks continue past the circular photo mask. Coordinates use a 750 × 1000 view of the supplied photo.
const artwork = `<svg viewBox="0 0 610 630" width="610" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs><clipPath id="crop">
    <circle cx="330" cy="521" r="329"/>
    <path d="M392 728 678 862 680 868 674 881 391 739Z M502 680 716 764 716 771 710 781 501 692Z"/>
  </clipPath></defs>
  <g fill="none" stroke="#555046">
    <circle cx="289" cy="315" r="258" stroke-dasharray="2 6" stroke-width="2"/>
    <circle cx="289" cy="315" r="243" stroke="#72654b"/>
    <path stroke="#c9b27a" stroke-width="3" d="M46 315A243 243 0 0 1 289 72"/>
    <path d="M289 41v36M289 553v36M15 315h36M527 315h36"/>
  </g>
  <circle cx="289" cy="72" r="6" fill="#c9b27a"/>
  <g transform="translate(58,-49.7) scale(.7)" clip-path="url(#crop)">
    <image width="750" height="1000" href="${local('src/assets/forklift/figures/robot_photo.jpg')}"/>
  </g>
</svg>`;

function card(lang, detail) {
  const c = copy[lang];
  const main = detail ? c.forklift : c.name;
  const lines = detail ? c.work : [c.affiliation];
  const title = detail && lang === 'en' ? main.replace(' ', '<br>') : main;
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8">
    ${font('@fontsource/noto-serif-kr/700.css')}
    ${font('pretendard/dist/web/static/Pretendard-Regular.css')}
    ${font('pretendard/dist/web/static/Pretendard-SemiBold.css')}
    <style>
      *{margin:0;box-sizing:border-box}
      body{position:relative;overflow:hidden;width:1200px;height:630px;background:#161616;color:#ececec;font:400 30px/1.45 Pretendard,sans-serif}
      main{position:absolute;left:72px;top:62px;bottom:66px;width:555px;display:flex;flex-direction:column;justify-content:space-between;align-items:flex-start}
      header,footer{display:flex;align-items:center;gap:23px;font-weight:600}
      header{color:#c9b27a;font-size:29px}
      header img{width:68px;height:68px;margin:-6px -6px -6px -11px}
      header:after{content:'';height:1px;width:78px;background:#78694d}
      h1{font:700 ${lang === 'en' ? (detail ? 72 : 67) : (detail ? 88 : 106)}px/1.13 'Noto Serif KR',serif;letter-spacing:-.045em;margin:0 0 26px -4px;white-space:nowrap}
      p{color:#bfbeb9;font-size:${lang === 'en' && detail ? 25 : 30}px;line-height:1.5}
      footer{border-top:1px solid #44413a;width:100%;padding-top:24px;font-size:28px;line-height:1.25}
      footer span{font-size:23px;color:#c9b27a;font-weight:600}
      svg{position:absolute;right:0;top:0}
    </style><body>
      <main><header><img src="${local('public/favicon.svg')}">${detail ? c.name : c.portfolio}</header>
        <section><h1>${title}</h1><p>${lines.join('<br>')}</p></section>
        <footer><span>${detail ? c.team : c.featured}</span>${detail ? '2026.04 – 11' : c.forklift}</footer>
      </main>${artwork}
    </body></html>`;
}

for (const lang of ['ko','en']) {
  for (const kind of ['home','forklift']) {
    const name = `${kind}-${lang}`;
    const html = join(tmp, `${name}.html`);
    const image = join(tmp, `${name}.png`);
    await writeFile(html, card(lang, kind === 'forklift'));
    execFileSync(browser, [
      '--headless', '--disable-extensions', '--disable-background-networking', '--no-first-run',
      '--no-default-browser-check', `--user-data-dir=${join(tmp, 'profile')}`,
      '--hide-scrollbars', '--window-size=1200,630', '--force-device-scale-factor=1',
      '--virtual-time-budget=4500', `--screenshot=${image}`, pathToFileURL(html).href,
    ], { stdio: 'pipe', timeout: 30000 });
    const { width, height, size } = await sharp(image).jpeg({ quality: 93, chromaSubsampling: '4:4:4' })
      .toFile(join(output, `${name}.jpg`));
    if (width !== 1200 || height !== 630) throw new Error(`Check browser capture settings: ${width} × ${height}`);
    console.log(name, width, height, size);
  }
}
