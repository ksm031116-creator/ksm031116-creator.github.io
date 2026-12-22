// 내용 문자열의 **굵게** 표시만 HTML로 바꾼다. 나머지는 모두 이스케이프한다.
const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const inline = (s: string) => escape(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

const HANGUL = /[가-힣]+(?:[ ·][가-힣]+)*/g;
export const hasKorean = (s: string) => /[가-힣]/.test(s);
/** 영어 페이지에 한글로 남겨 둔 고유명사를 lang="ko"로 감싼다(화면 낭독기가 한국어로 읽도록). */
export const markKorean = (s: string) => escape(s).replace(HANGUL, '<span lang="ko">$&</span>');

/** 초 → m:ss */
export const fmtTime = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
