// 검색 로봇 안내. 모든 페이지를 허용하고 sitemap 위치만 알려 준다. 주소는 astro.config 의 site 값을 따른다.
import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap-index.xml', site).href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
