// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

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
      i18n: { defaultLocale: 'ko', locales: { ko: 'ko-KR', en: 'en-US' } },
    }),
  ],
});
