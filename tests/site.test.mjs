// 빌드한 뒤 실행: npm run build && node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const dist = process.env.DIST ?? 'dist';
const read = (file) => readFileSync(`${dist}/${file}`, 'utf8');
const walk = (dir = '') =>
  readdirSync(`${dist}/${dir}`, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(`${dir}${e.name}/`) : [`${dir}${e.name}`]);
const files = walk();
const pages = files.filter((f) => f.endsWith('.html'));
const styles = files.filter((f) => f.endsWith('.css')).map(read).join('\n');

const FACE = /@font-face\s*\{[^}]*\}/g;
/** unicode-range 값 → [시작, 끝] 목록 */
const ranges = (face) =>
  face.match(/unicode-range:([^;}]+)/i)[1].split(',').map((part) => {
    const [from, to] = part.trim().replace(/^u\+/i, '').split('-');
    return [parseInt(from.replace(/\?/g, '0'), 16), parseInt((to ?? from).replace(/\?/g, 'f'), 16)];
  });
const within = (list, cp) => list.some(([from, to]) => from <= cp && cp <= to);

test('글꼴: 페이지에 나오는 글자를 담은 woff2 조각만 싣는다', () => {
  // 화면에 그려질 수 있는 글자 = HTML 전체 + 글꼴 선언을 뺀 CSS(content 값)
  const text = pages.map(read).join('') + styles.replace(FACE, '');
  const used = new Set([...text].map((ch) => ch.codePointAt(0)));
  const faces = styles.match(FACE) ?? [];
  assert.ok(faces.length > 0, '글꼴 선언이 없다');

  const declared = new Set();
  const coverage = new Map();
  for (const face of faces) {
    const urls = [...face.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => m[1]);
    assert.deepEqual(urls.map((u) => u.split('.').pop()), ['woff2'], `woff2 하나만 선언: ${urls}`);
    assert.ok(existsSync(dist + urls[0]), `${urls[0]} 파일이 없다`);
    declared.add(urls[0].split('/').pop());
    const list = ranges(face);
    assert.ok([...used].some((cp) => within(list, cp)), `쓰이지 않는 조각: ${urls[0]}`);
    const style = `${face.match(/font-family:([^;]+)/)[1].replace(/["']/g, '').trim()} ${face.match(/font-weight:(\d+)/)[1]}`;
    coverage.set(style, [...(coverage.get(style) ?? []), ...list]);
  }
  const shipped = files.filter((f) => /\.woff2?$/.test(f)).map((f) => f.split('/').pop());
  assert.deepEqual(shipped.sort(), [...declared].sort(), '선언되지 않은 글꼴 파일이 dist에 있다');

  // 줄이는 과정에서 필요한 글자를 잃지 않았는지: 한글·영문·숫자·기본 문장부호
  assert.deepEqual([...coverage.keys()].sort(),
    ['Noto Serif KR 400', 'Noto Serif KR 600', 'Noto Serif KR 700', 'Pretendard 400', 'Pretendard 600']);
  const needed = [...used].filter((cp) => (cp >= 0x20 && cp <= 0x7e) || (cp >= 0xac00 && cp <= 0xd7a3));
  assert.ok(needed.length > 300);
  for (const [style, list] of coverage) {
    for (const cp of needed) assert.ok(within(list, cp), `${style}: '${String.fromCodePoint(cp)}' 조각이 빠졌다`);
  }
});

// ── 메타 태그 · hreflang · sitemap ──
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) ?? [];
const attr = (tag, key) => tag?.match(new RegExp(`\\b${key}="([^"]*)"`))?.[1];
const meta = (html, name) =>
  attr(tags(html, 'meta').find((m) => [attr(m, 'name'), attr(m, 'property')].includes(name)), 'content');
const SITE = 'https://ksm031116-creator.github.io';
const indexable = ['index.html', 'en/index.html', 'projects/forklift/index.html', 'en/projects/forklift/index.html'];
const urlOf = (file) => `${SITE}/${file.replace(/index\.html$/, '')}`;

test('sitemap: 색인할 네 페이지만 싣고, 언어 짝은 각 페이지의 hreflang과 같다', () => {
  const index = read('sitemap-index.xml');
  const parts = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(parts, [`${SITE}/sitemap-0.xml`]);
  const entries = [...read('sitemap-0.xml').matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  assert.deepEqual(entries.map((e) => e.match(/<loc>([^<]+)<\/loc>/)[1]).sort(), indexable.map(urlOf).sort());

  for (const file of indexable) {
    const entry = entries.find((e) => e.includes(`<loc>${urlOf(file)}</loc>`));
    const pairs = (list) => list.map((l) => `${attr(l, 'hreflang')} ${attr(l, 'href')}`).sort();
    const inPage = tags(read(file), 'link').filter((l) => attr(l, 'rel') === 'alternate' && attr(l, 'hreflang') !== 'x-default');
    assert.deepEqual(pairs(entry.match(/<xhtml:link\b[^>]*>/g) ?? []), pairs(inPage), `${file}: sitemap과 <head>의 hreflang이 다르다`);
  }
});

test('robots.txt: 모든 페이지를 허용하고 sitemap 위치를 알려 준다', () => {
  assert.ok(files.includes('robots.txt'), 'robots.txt가 없다');
  const lines = read('robots.txt').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  assert.ok(lines.includes('User-agent: *'));
  assert.ok(lines.includes(`Sitemap: ${SITE}/sitemap-index.xml`));
  assert.deepEqual(lines.filter((l) => /^disallow:\s*\S/i.test(l)), [], '막아 둔 경로가 있다');
});

test('head: 색인할 페이지마다 고유한 제목·설명, 자기 자신을 가리키는 canonical, 서로를 가리키는 hreflang', () => {
  const seen = { title: new Set(), description: new Set() };
  for (const file of indexable) {
    const html = read(file);
    const lang = file.startsWith('en/') ? 'en' : 'ko';
    const other = lang === 'ko' ? 'en' : 'ko';
    const self = urlOf(file);
    const links = tags(html, 'link');
    const alternate = (code) => attr(links.find((l) => attr(l, 'rel') === 'alternate' && attr(l, 'hreflang') === code), 'href');

    assert.equal(attr(tags(html, 'html')[0], 'lang'), lang);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const description = meta(html, 'description');
    assert.ok(title && description, `${file}: 제목이나 설명이 없다`);
    assert.ok(!seen.title.has(title) && !seen.description.has(description), `${file}: 다른 페이지와 제목·설명이 같다`);
    seen.title.add(title); seen.description.add(description);
    assert.equal(meta(html, 'robots'), undefined);

    assert.equal(attr(links.find((l) => attr(l, 'rel') === 'canonical'), 'href'), self);
    assert.equal(alternate(lang), self);
    // 상대 언어 페이지가 실제로 있고, 그 페이지도 이 페이지를 가리킨다
    const counterpart = alternate(other);
    const counterpartFile = `${counterpart.slice(SITE.length + 1)}index.html`;
    assert.ok(indexable.includes(counterpartFile), `${file}: ${counterpart} 페이지가 없다`);
    assert.ok(read(counterpartFile).includes(`hreflang="${lang}" href="${self}"`));
    assert.equal(alternate('x-default'), lang === 'ko' ? self : counterpart);

    // 링크 미리보기(카카오톡·슬랙)
    assert.equal(meta(html, 'og:title'), title);
    assert.equal(meta(html, 'og:description'), description);
    assert.equal(meta(html, 'og:url'), self);
    assert.equal(meta(html, 'og:locale'), lang === 'ko' ? 'ko_KR' : 'en_US');
    assert.equal(meta(html, 'og:locale:alternate'), lang === 'ko' ? 'en_US' : 'ko_KR');
  }
});

test('head: 404는 색인·공유 대상이 아니므로 주소를 알리는 태그를 두지 않는다', () => {
  const html = read('404.html');
  assert.equal(meta(html, 'robots'), 'noindex');
  for (const name of ['og:url', 'og:image', 'og:locale:alternate']) assert.equal(meta(html, name), undefined, name);
  assert.deepEqual(tags(html, 'link').filter((l) => ['canonical', 'alternate'].includes(attr(l, 'rel'))), []);
});

// ── 접근성 ──
test('접근성: 영어 페이지에 남은 한글 고유명사는 lang="ko"로 감싼다', () => {
  for (const file of indexable.filter((f) => f.startsWith('en/'))) {
    const body = read(file).split('<body>')[1].replace(/<script[\s\S]*?<\/script>/g, '');
    const outside = body.replace(/<(\w+)\b[^>]*\blang="ko"[^>]*>[\s\S]*?<\/\1>/g, '');
    assert.deepEqual(outside.match(/[가-힣]+/g) ?? [], [], `${file}: lang 표시가 없는 한글`);
  }
  // 한국어 페이지는 그대로 둔다
  assert.ok(!read('index.html').includes('<span lang="ko">'));
});

test('접근성: 영어 초안 안내는 이름이 있는 랜드마크 안에 둔다', () => {
  for (const file of indexable) {
    const notice = tags(read(file), 'aside').filter((a) => /\bdraft-notice\b/.test(attr(a, 'class') ?? ''));
    assert.equal(notice.length, file.startsWith('en/') ? 1 : 0, file);
    if (notice.length) assert.ok(attr(notice[0], 'aria-label'), `${file}: 랜드마크 이름이 없다`);
  }
});

// ── 링크 · 이미지 ──
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
/** 사이트 안 경로 → dist 파일 이름 */
const target = (path) => (path.endsWith('/') ? `${path.slice(1)}index.html` : path.slice(1));

test('링크: 사이트 안 주소는 모두 실제 파일과 id를 가리키고, 폴더 주소는 /로 끝난다', () => {
  for (const file of pages) {
    const html = read(file);
    const base = new URL(urlOf(file === '404.html' ? 'index.html' : file));
    const refs = [
      ...tags(html, 'a').map((t) => attr(t, 'href')),
      ...tags(html, 'link').filter((t) => !['canonical', 'alternate'].includes(attr(t, 'rel'))).map((t) => attr(t, 'href')),
      ...['img', 'source', 'video', 'script'].flatMap((n) => tags(html, n)).flatMap((t) => [attr(t, 'src'), attr(t, 'poster'),
        ...(attr(t, 'srcset') ?? '').split(',').map((s) => s.trim().split(/\s+/)[0])]),
    ].filter(Boolean);
    assert.ok(refs.length > 5, file);
    for (const ref of refs) {
      if (/^(https?:|mailto:)/.test(ref)) continue;
      assert.ok(ref.startsWith('/') || ref.startsWith('#'), `${file}: 상대 경로 ${ref} (404 페이지에서 깨진다)`);
      const url = new URL(ref, base);
      const dest = target(url.pathname);
      assert.ok(files.includes(dest), `${file}: ${ref} → ${dest} 없음`);
      if (dest.endsWith('.html')) assert.ok(url.pathname.endsWith('/'), `${file}: ${ref} 는 /로 끝나야 한다`);
      if (url.hash) assert.ok(ids(read(dest)).has(decodeURIComponent(url.hash.slice(1))), `${file}: ${ref} 의 id가 없다`);
    }
  }
});

// 공개하기로 한 바깥 주소. 새 링크를 넣을 때는 공개 저장소인지 확인하고 여기에 더한다.
const PUBLIC_LINKS = [
  'https://github.com/ksm031116-creator',
  'https://github.com/ksm031116-creator/Galaxy-Repo',
  'https://github.com/ksm031116-creator/Korean-Sign-Language-Study-and-Travel-Plan',
  'https://github.com/ksm031116-creator/CI_TEST_Agent',
  'https://github.com/NO1CXXDER/Expandra',
];

test('링크: 바깥 주소는 공개하기로 한 GitHub 주소뿐이고, 새 창 링크에는 rel="noopener"가 있다', () => {
  for (const file of pages) {
    for (const a of tags(read(file), 'a')) {
      const href = attr(a, 'href');
      if (attr(a, 'target') === '_blank') assert.match(attr(a, 'rel') ?? '', /\bnoopener\b/, `${file}: ${href}`);
      if (!/^https?:/.test(href)) continue;
      assert.ok(PUBLIC_LINKS.includes(href), `${file}: 공개하기로 한 목록에 없는 바깥 주소 ${href}`);
    }
    // 그 밖의 태그가 다른 사이트에서 파일을 불러오지 않는다(글꼴·스크립트·이미지 모두 자체 호스팅)
    for (const tag of ['link', 'script', 'img', 'source', 'video', 'iframe'].flatMap((n) => tags(read(file), n))) {
      const url = attr(tag, 'src') ?? (['canonical', 'alternate'].includes(attr(tag, 'rel')) ? undefined : attr(tag, 'href'));
      assert.ok(!/^(https?:)?\/\//.test(url ?? ''), `${file}: 바깥에서 불러오는 파일 ${url}`);
    }
  }
  assert.ok(!/url\(["']?(https?:)?\/\//.test(styles), 'CSS가 바깥 파일을 불러온다');
});

test('이미지: 모두 alt와 크기(width·height)가 있고, 내용이 있는 이미지는 alt가 비어 있지 않다', () => {
  for (const file of pages) {
    const html = read(file);
    // 장식(alt="")으로 둘 수 있는 것: 낭독기에서 숨긴 썸네일 링크 안의 그림, 404 머리의 사이트 아이콘
    const decorative = new Set([
      ...[...html.matchAll(/<(a|div)\b[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/\1>/g)].flatMap((m) => tags(m[0], 'img')),
      ...tags(html, 'img').filter((img) => attr(img, 'src') === '/favicon.svg'),
    ]);
    for (const img of tags(html, 'img')) {
      assert.ok(/\salt="/.test(img), `${file}: alt 없음 ${img}`);
      assert.ok(attr(img, 'width') && attr(img, 'height'), `${file}: 크기 없음 ${img}`);
      if (!decorative.has(img)) assert.ok((attr(img, 'alt') ?? '').trim().length >= 5, `${file}: alt가 비었다 ${img}`);
    }
  }
});

// ── dist 점검 ──
test('dist: 웹에 올릴 파일만 있고, 개발용 표시나 내 컴퓨터 경로가 들어 있지 않다', () => {
  const allowed = /\.(html|css|xml|txt|svg|ico|png|jpg|webp|woff2|mp4)$/;
  assert.deepEqual(files.filter((f) => !allowed.test(f)), [], '배포하지 않는 종류의 파일');
  assert.deepEqual(files.filter((f) => f.endsWith('.mp4')), ['video/forklift_demo.mp4']);
  for (const f of files) {
    const size = readFileSync(`${dist}/${f}`).length;
    assert.ok(size > 0, `${f}: 빈 파일`);
    assert.ok(size < 12 * 1024 * 1024, `${f}: ${size}바이트 (12MB를 넘는 파일)`);
  }
  for (const f of files.filter((f) => /\.(html|css|xml|txt|svg)$/.test(f))) {
    const text = read(f);
    for (const marker of [/TODO/, /\[미정\]/, /[A-Za-z]:[\\/]Users/, /AppData/, /localhost|127\.0\.0\.1/,
      /(?<![\d.])(?:10|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}(?:\.\d{1,3})?(?![\d.])/]) {
      assert.ok(!marker.test(text), `${f}: ${marker} 가 들어 있다`);
    }
  }
});
