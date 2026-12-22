// Run after npm run build: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const routes = ['index.html', 'en/index.html', 'projects/forklift/index.html', 'en/projects/forklift/index.html'];
const page = route => readFileSync(`dist/${route}`, 'utf8');
const attr = (tag, key) => tag?.match(new RegExp(`\\b${key}="([^"]+)"`))?.[1];
const tags = (html, name) => html.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) ?? [];

test('every route, including the error page, uses the same scalable tab icon and touch icon', async () => {
  for (const route of [...routes, '404.html']) {
    const links = tags(page(route), 'link');
    for (const [rel, url] of [['icon','/favicon.svg'], ['icon','/favicon.ico'], ['apple-touch-icon','/apple-touch-icon.png']]) {
      assert.ok(links.some(l => attr(l,'rel') === rel && attr(l,'href') === url), `${route}: missing ${url}`);
    }
  }
  const icon = readFileSync('dist/favicon.svg', 'utf8');
  assert.ok(!/<(?:text|script|image)\b|href=|url\(/i.test(icon), 'standalone SVG paths only');
  const touch = await sharp('dist/apple-touch-icon.png').metadata();
  assert.deepEqual([touch.width,touch.height], [180,180]);
  const ico = readFileSync('dist/favicon.ico');
  assert.equal(ico.readUInt16LE(2),1);
  const sizes = Array.from({length:ico.readUInt16LE(4)}, (_,i)=>ico[6+16*i]);
  for (const size of [16,32,48]) assert.ok(sizes.includes(size));
});

const meta = (html, name) => attr(tags(html, 'meta').find(m => [attr(m,'name'),attr(m,'property')].includes(name)), 'content');

test('each localized home and project link has a distinct 1200×630 social image', async () => {
  const urls = new Set();
  for (const route of routes) {
    const html = page(route);
    const src = meta(html,'og:image');
    assert.ok(src, `no preview for ${route}`);
    const url = new URL(src);
    assert.equal(url.protocol, 'https:');
    assert.equal(url.origin,new URL(meta(html,'og:url')).origin);
    assert.equal(meta(html,'og:image:width'),'1200');
    assert.equal(meta(html,'og:image:height'),'630');
    assert.equal(meta(html,'og:image:type'),'image/jpeg');
    assert.equal(meta(html,'twitter:card'),'summary_large_image');
    assert.equal(meta(html,'twitter:image'),src);
    assert.equal(meta(html,'twitter:image:alt'),meta(html,'og:image:alt'));
    assert.match(meta(html,'og:image:alt'),route.startsWith('en/') ? /forklift/i : /지게차/);
    const image = await sharp('dist' + url.pathname).metadata();
    assert.deepEqual([image.format, image.width, image.height],['jpeg',1200,630]);
    assert.ok(!image.exif && !image.xmp);
    urls.add(src);
  }
  assert.equal(urls.size,routes.length);
  assert.equal(meta(page('404.html'),'og:image'),undefined);
});

test('a missing page has a bilingual heading and language-specific links back to the site root', () => {
  const html = page('404.html');
  const heading = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]*>/g,'');
  assert.match(heading, /404.*페이지를 찾을 수 없습니다/);
  assert.match(html, /lang="en"[^>]*>Page not found/);
  const links = tags(html, 'a');
  for (const [lang, home] of [['ko','/'],['en','/en/']]) {
    assert.ok(links.some(a => attr(a,'href') === home && attr(a,'hreflang') === lang && attr(a,'lang') === lang));
  }
  assert.equal(meta(html, 'robots'), 'noindex');
  assert.ok(!tags(html, 'link').some(l => attr(l,'rel') === 'canonical'));
  assert.equal(tags(html, 'script').length,0);
});
