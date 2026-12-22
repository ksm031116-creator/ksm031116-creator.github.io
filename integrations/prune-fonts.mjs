// 빌드가 끝난 뒤 dist/ 의 글꼴을 "이 사이트에 실제로 나오는 글자" 기준으로 줄인다.
//
// Fontsource·Pretendard의 CSS는 한글 전체를 100개 안팎의 조각(@font-face + unicode-range)으로 선언한다.
// 브라우저는 필요한 조각만 내려받지만, 선언 자체가 수백 개라 CSS가 커지고 쓰지 않는 글꼴 파일도 함께 배포된다.
// 그래서 빌드된 HTML에 나오는 글자를 모아, 그 글자가 속한 조각만 남긴다. 문구를 고치면 다음 빌드에서 다시 계산된다.
import { createHash } from 'node:crypto';
import { readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FACE = /@font-face\s*\{[^}]*\}/g;
const FONT_FILE = /\.woff2?$/;
const WOFF_FALLBACK = /,\s*url\([^)]*\)\s*format\(["']woff["']\)/g;

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(entries.map((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)])));
  return nested.flat();
}

/** "U+AC00-D7A3, U+26, U+4??" → [[시작, 끝], ...] */
function parseRanges(face) {
  const value = face.match(/unicode-range:([^;}]+)/i)?.[1];
  if (!value) return null;
  return value.split(',').map((part) => {
    const [from, to] = part.trim().replace(/^u\+/i, '').split('-');
    return [parseInt(from.replace(/\?/g, '0'), 16), parseInt((to ?? from).replace(/\?/g, 'f'), 16)];
  });
}

/** 뜻을 아는 이름 참조. 이 밖의 이름 참조(&Omega; 등)는 어떤 글자인지 알 수 없다. */
const KNOWN_ENTITIES = { amp: 0x26, lt: 0x3c, gt: 0x3e, quot: 0x22, apos: 0x27, nbsp: 0xa0 };

/** 글자 모음. HTML의 숫자 참조(&#39; 등)도 풀어서 넣는다. unknown에는 뜻을 모르는 이름 참조를 담는다. */
function codePoints(text) {
  const set = new Set();
  const unknown = new Set();
  for (const ch of text) set.add(ch.codePointAt(0));
  for (const m of text.matchAll(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi)) {
    const ref = m[1];
    if (ref[0] !== '#') {
      if (ref in KNOWN_ENTITIES) set.add(KNOWN_ENTITIES[ref]);
      else unknown.add(m[0]);
    } else {
      set.add(ref[1].toLowerCase() === 'x' ? parseInt(ref.slice(2), 16) : Number(ref.slice(1)));
    }
  }
  return { set, unknown };
}

export default function pruneFonts() {
  return {
    name: 'prune-fonts',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const files = await walk(out);
        const read = async (list) => Promise.all(list.map(async (file) => ({ file, text: await readFile(file, 'utf8') })));
        const pages = await read(files.filter((f) => f.endsWith('.html')));
        const sheets = await read(files.filter((f) => f.endsWith('.css')));

        // 화면에 그려질 수 있는 글자: 모든 HTML + 글꼴 선언을 뺀 CSS(content 값)
        const { set: used, unknown } = codePoints(
          pages.map((p) => p.text).join('') + sheets.map((s) => s.text.replace(FACE, '')).join(''),
        );
        // 어떤 글자인지 모르는 참조가 있으면 조각을 잘못 뺄 수 있으므로, 이번 빌드는 선언을 모두 남긴다.
        const keepAll = unknown.size > 0;
        if (keepAll) {
          logger.warn(`뜻을 모르는 문자 참조(${[...unknown].join(' ')})가 있어 글꼴 선언을 줄이지 않았습니다. 글자를 직접 적어 주세요.`);
        }
        const isUsed = (ranges) => keepAll || [...used].some((cp) => ranges.some(([from, to]) => from <= cp && cp <= to));

        let total = 0;
        let kept = 0;
        for (const sheet of sheets) {
          const next = sheet.text.replace(FACE, (face) => {
            total += 1;
            const ranges = parseRanges(face);
            if (ranges && !isUsed(ranges)) return '';
            kept += 1;
            // woff2는 지금 쓰이는 모든 브라우저가 지원한다. 같은 조각의 woff 사본은 뺀다.
            return face.includes('format("woff2")') || face.includes("format('woff2')") ? face.replace(WOFF_FALLBACK, '') : face;
          });
          if (next === sheet.text) continue;

          // 내용이 바뀌었으니 파일 이름의 해시도 바꿔, 예전 CSS가 캐시에 남아 새 글자를 못 그리는 일을 막는다.
          const oldName = basename(sheet.file);
          const hash = createHash('sha256').update(next).digest('base64url').slice(0, 8);
          const newName = oldName.replace(/\.[^.]+\.css$/, `.${hash}.css`);
          await writeFile(sheet.file, next);
          if (newName !== oldName) {
            await rename(sheet.file, join(sheet.file, '..', newName));
            for (const page of pages) {
              if (!page.text.includes(oldName)) continue;
              page.text = page.text.replaceAll(oldName, newName);
              await writeFile(page.file, page.text);
            }
          }
          sheet.text = next;
        }
        if (total === 0) return;
        if (kept === 0) throw new Error('prune-fonts: 남는 글꼴 선언이 없습니다. 페이지 글자를 읽지 못한 것 같습니다.');

        // 남은 CSS도 HTML(preload 등)도 가리키지 않는 글꼴 파일을 dist/ 에서 지운다.
        const referenced = new Set([
          ...sheets.flatMap((s) => [...s.text.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map((m) => basename(m[1]))),
          ...pages.flatMap((p) => [...p.text.matchAll(/["'=]([^"'=\s>]+\.woff2?)["'\s>]/g)].map((m) => basename(m[1]))),
        ]);
        const unused = files.filter((f) => FONT_FILE.test(f) && !referenced.has(basename(f)));
        await Promise.all(unused.map((f) => rm(f)));
        logger.info(`글꼴 선언 ${total}개 중 ${kept}개 유지 · 쓰지 않는 글꼴 파일 ${unused.length}개 제외 (글자 ${used.size}종 기준)`);
      },
    },
  };
}
