// 글꼴 줄이기 통합(integrations/prune-fonts.mjs)을 임시 폴더의 작은 빌드 결과로 직접 돌려 본다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import pruneFonts from '../integrations/prune-fonts.mjs';

const face = (name, range) =>
  `@font-face{font-family:Demo;font-weight:400;src:url(/_astro/${name}.woff2)format("woff2"),url(/_astro/${name}.woff)format("woff");unicode-range:${range}}`;
const CSS = `${face('latin', 'U+0-7F')}${face('hangul', 'U+AC00-D7A3')}${face('greek', 'U+370-3FF')}body{font-family:Demo}.dot::before{content:"·"}`;

async function run(body, css = CSS) {
  const dir = await mkdtemp(join(tmpdir(), 'prune-fonts-'));
  await mkdir(join(dir, '_astro'));
  await mkdir(join(dir, 'en'));
  await writeFile(join(dir, '_astro', 'Base.OLDHASH1.css'), css);
  for (const name of ['latin', 'hangul', 'greek']) {
    await writeFile(join(dir, '_astro', `${name}.woff2`), name);
    await writeFile(join(dir, '_astro', `${name}.woff`), name);
  }
  const html = `<!doctype html><html><head><link rel="stylesheet" href="/_astro/Base.OLDHASH1.css"></head><body>${body}</body></html>`;
  await writeFile(join(dir, 'index.html'), html);
  await writeFile(join(dir, 'en', 'index.html'), html);
  const log = [];
  const logger = { info: (m) => log.push(m), warn: (m) => log.push(`WARN ${m}`) };
  await pruneFonts().hooks['astro:build:done']({ dir: pathToFileURL(`${dir}/`), logger });
  const assets = (await readdir(join(dir, '_astro'))).sort();
  const sheet = assets.find((f) => f.endsWith('.css'));
  const result = {
    assets, sheet, log,
    css: await readFile(join(dir, '_astro', sheet), 'utf8'),
    pages: [await readFile(join(dir, 'index.html'), 'utf8'), await readFile(join(dir, 'en', 'index.html'), 'utf8')],
  };
  await rm(dir, { recursive: true });
  return result;
}

test('쓰는 글자의 woff2 조각만 남기고, 바뀐 CSS는 새 이름으로 모든 페이지에 연결한다', async () => {
  const r = await run('<p>Hello 지게차</p>');
  assert.deepEqual(r.assets.filter((f) => !f.endsWith('.css')), ['hangul.woff2', 'latin.woff2']);
  assert.ok(!r.css.includes('greek') && !r.css.includes('format("woff")'));
  assert.ok(r.css.includes('body{font-family:Demo}'), '글꼴 선언 밖의 CSS는 그대로');
  assert.notEqual(r.sheet, 'Base.OLDHASH1.css');
  for (const page of r.pages) assert.ok(page.includes(`/_astro/${r.sheet}"`) && !page.includes('OLDHASH1'));
});

test('숫자 참조(&#937; · &#x3A9;)로 적힌 글자도 쓰는 글자로 센다', async () => {
  for (const body of ['<p>&#937;</p>', '<p>&#x3A9;</p>']) {
    const r = await run(body);
    assert.ok(r.assets.includes('greek.woff2'), body);
  }
});

test('뜻을 모르는 이름 참조(&Omega; 등)가 있으면 글꼴 선언을 하나도 빼지 않고 경고한다', async () => {
  const r = await run('<p>Hello &Omega;</p>');
  for (const name of ['latin', 'hangul', 'greek']) assert.ok(r.assets.includes(`${name}.woff2`), `${name} 조각이 빠졌다`);
  assert.ok(r.log.some((line) => line.startsWith('WARN') && line.includes('&Omega;')));
});

test('글꼴 선언이 없는 빌드는 건드리지 않는다', async () => {
  const r = await run('<p>Hello</p>', 'body{margin:0}');
  assert.equal(r.sheet, 'Base.OLDHASH1.css');
  assert.equal(r.css, 'body{margin:0}');
});

test('HTML이 직접 가리키는 글꼴 파일은 CSS에 선언이 남지 않아도 지우지 않는다', async () => {
  const r = await run('<link rel="preload" as="font" href="/_astro/greek.woff2" crossorigin><p>Hello</p>');
  assert.ok(r.assets.includes('greek.woff2'), 'HTML이 가리키는 파일이 지워졌다');
  assert.ok(!r.assets.includes('hangul.woff2') && !r.css.includes('greek'), '쓰지 않는 선언과 파일은 그대로 뺀다');
});
