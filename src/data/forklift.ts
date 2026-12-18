// 자율 지게차 상세 페이지의 절 순서와 앵커(id).
// 메인 카드의 '포스터·논문' 링크가 #footprint 를 가리킨다.
import type { Lang } from '../i18n/ui';

export interface DetailSection {
  id: string;
  title: Record<Lang, string>;
  /** 아직 쓰지 않은 절. 배포 빌드에서는 숨긴다. */
  pending?: string;
}

export const FORKLIFT_SECTIONS: DetailSection[] = [
  { id: 'overview', title: { ko: '개요', en: 'Overview' } },
  { id: 'role', title: { ko: '내 역할', en: 'My role' } },
  { id: 'system', title: { ko: '시스템 구성', en: 'System configuration' } },
  { id: 'slam', title: { ko: '① 2D LiDAR SLAM · 자율 주행', en: '① 2D LiDAR SLAM · Autonomous navigation' } },
  { id: 'footprint', title: { ko: '② 비대칭 다각형 풋프린트 설계 (1저자 논문)', en: '② Asymmetric polygon footprint design (first-author paper)' } },
  { id: 'dataset', title: { ko: '③ 팔레트 데이터셋 · YOLO 학습', en: '③ Pallet dataset · YOLO training' } },
  { id: 'controller', title: { ko: '④ RGB 접근 제어기 시도 기록', en: '④ RGB approach controller: record of attempts' } },
  { id: 'next', title: { ko: '남은 과제 / 배운 점', en: 'Remaining work / Lessons learned' }, pending: '추후 직접 작성' },
];

export const sectionTitle = (s: DetailSection, lang: Lang) => s.title[lang] || s.title.ko;
