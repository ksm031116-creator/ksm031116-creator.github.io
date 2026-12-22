// 화면 고정 문구 사전. 내용(소개·프로젝트 등)은 src/content/ 에 둔다.
export const languages = { ko: '한국어', en: 'English' } as const;
export type Lang = keyof typeof languages;
export const defaultLang: Lang = 'ko';

const ko = {
  'lang.nav': '언어 선택',
  'bio.label': '소개',
  'bio.short': '짧게',
  'bio.long': '길게',
  'hero.toFeature': '자율 지게차 시연 보기',
  'feature.label': '대표 프로젝트',
  'feature.mine': '내가 맡은 일',
  'feature.more': '자세히 보기 — 시도·원인·개선 기록',
  'video.scenes': '영상 장면',
  'video.mineLegend': '내가 맡은 부분이 나오는 장면',
  'video.mineSr': '(내 담당)',
  'video.watchAt': '영상에서 보기',
  'video.fallback': '이 브라우저에서는 영상을 재생할 수 없습니다.',
  'section.research': '그 밖의 연구 · 과제',
  'section.projects': '프로젝트',
  'section.wip': '개발 중',
  'section.activities': '발표 · 활동',
  'section.certs': '자격증',
  'footer.updated': '최종 수정',
  'draft.notice': 'This English version is a draft.',
  /** 초안 안내 영역의 이름(화면 낭독기용, 화면에는 보이지 않음) */
  'draft.label': 'Notice',
  'detail.back': '← 첫 화면으로',
  'detail.toc': '목차',
  'notFound.title': '페이지를 찾을 수 없습니다',
  'notFound.home': '첫 화면으로',
};

export type UIKey = keyof typeof ko;

// 영어 문구. 빈 키는 한국어로 대체된다.
const en: Partial<Record<UIKey, string>> = {
  'lang.nav': 'Language',
  'bio.label': 'About',
  'bio.short': 'Short',
  'bio.long': 'Long',
  'hero.toFeature': 'Watch the autonomous forklift demo',
  'feature.label': 'Featured project',
  'feature.mine': 'What I worked on',
  'feature.more': 'Read more — a record of attempts, causes, and improvements',
  'video.scenes': 'Video scenes',
  'video.mineLegend': 'Scenes showing the parts I worked on',
  'video.mineSr': '(my part)',
  'video.watchAt': 'Watch in the video at',
  'video.fallback': 'This browser cannot play the video.',
  'section.research': 'Other research projects',
  'section.projects': 'Projects',
  'section.wip': 'In development',
  'section.activities': 'Talks · Activities',
  'section.certs': 'Certifications',
  'footer.updated': 'Last updated',
  'detail.back': '← Back to home',
  'detail.toc': 'Contents',
  'notFound.title': 'Page not found',
  'notFound.home': 'Home',
};

export const ui: Record<Lang, Partial<Record<UIKey, string>>> = { ko, en };

export function useTranslations(lang: Lang) {
  return (key: UIKey): string => ui[lang][key] ?? ko[key];
}

/** 언어별 경로: ko는 접두사 없음, en은 /en 접두사 */
export function localePath(lang: Lang, path: string): string {
  return lang === defaultLang ? path : `/${lang}${path}`;
}
