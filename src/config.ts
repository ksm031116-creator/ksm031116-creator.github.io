// 사이트 전체 설정. 값 하나만 바꾸면 되는 것들을 모아 둔다.
export const SITE = {
  url: 'https://ksm031116-creator.github.io',
  github: 'https://github.com/ksm031116-creator',
  email: 'ksm031116@gmail.com',
  /** CV 파일이 생기면 public/ 아래에 두고 경로를 적는다 (예: '/cv.pdf'). null이면 링크를 숨긴다. */
  cv: null as string | null,
  /** 실제로 열려 있는 언어. 영어 페이지를 공개하면 'en'을 추가한다(언어 전환·hreflang이 함께 켜짐). */
  liveLocales: ['ko', 'en'] as Array<'ko' | 'en'>,
  /** 영어 페이지 위쪽 "초안" 안내. 검토가 끝나면 false. */
  showEnglishDraftNotice: true,
  /** 꼬리말 저작권 연도 */
  copyrightYear: 2026,
};
