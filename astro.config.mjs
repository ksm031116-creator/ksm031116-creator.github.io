// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import pruneFonts from './integrations/prune-fonts.mjs';

export default defineConfig({
  site: 'https://ksm031116-creator.github.io',
  output: 'static',
  trailingSlash: 'always',
  // Astro 7 기본값('jsx')은 인라인 요소 사이 공백을 지운다. 한국어 문장 띄어쓰기를 지키려고 HTML 방식 유지.
  compressHTML: true,
  i18n: {
    defaultLocale: 'ko',
    locales: ['ko', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      // 각 페이지 <head>의 hreflang(ko, en)과 같은 값을 쓴다.
      i18n: { defaultLocale: 'ko', locales: { ko: 'ko', en: 'en' } },
    }),
    // 빌드 결과에서 쓰지 않는 글꼴 조각을 뺀다(개발 서버에는 영향 없음).
    pruneFonts(),
  ],
});
