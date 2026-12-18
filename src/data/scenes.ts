// 시연 영상과 장면 표. 장면(시점·문구·내 담당 ●)은 이 파일에서만 고친다.
import type { Lang } from '../i18n/ui';

export const DEMO_VIDEO = {
  /** public/video/ 에 있는 웹용 파일 (H.264 720p, 무음, faststart) */
  src: '/video/forklift_demo.mp4',
  type: 'video/mp4',
};

export interface Scene {
  /** 시작 시점(초) */
  t: number;
  /** 내가 맡은 부분이 나오는 장면이면 true (●) */
  mine: boolean;
  label: Record<Lang, string>;
}

export const SCENES: Scene[] = [
  { t: 0, mine: true, label: { ko: 'RGB 접근 테스트', en: 'RGB approach test' } },
  { t: 51, mine: false, label: { ko: '인식 화면 (RGB·Depth·ROI)', en: 'Recognition view (RGB·Depth·ROI)' } },
  { t: 82, mine: true, label: { ko: '지도 생성·자율 탐색', en: 'Map building · autonomous exploration' } },
  { t: 118, mine: true, label: { ko: '목적지 지정 주행', en: 'Navigation to a set goal' } },
  { t: 160, mine: false, label: { ko: 'Yaw 정렬 도킹', en: 'Yaw-aligned docking' } },
  { t: 202, mine: false, label: { ko: 'Yaw 비정렬 도킹', en: 'Yaw-misaligned docking' } },
];

export const sceneLabel = (s: Scene, lang: Lang) => s.label[lang] || s.label.ko;
