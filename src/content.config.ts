import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** 미정 항목 메모. 개발 서버(npm run dev)에서만 노란 TODO로 보이고, 배포 빌드에서는 숨는다. */
const todo = z.string().optional();

// 연구·프로젝트·개발 중 항목. 언어별 폴더(ko/, en/)에 파일 하나 = 항목 하나.
const works = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/works' }),
  schema: ({ image }) =>
    z.object({
      kind: z.enum(['research', 'project', 'wip']),
      /** 같은 구역 안에서의 순서 (작을수록 위) */
      order: z.number(),
      title: z.string(),
      date: z.string().optional(),
      summary: z.string().optional(),
      url: z.url().optional(),
      /** 주소는 받았지만 아직 비공개인 저장소. true면 배포 빌드에서 링크를 걸지 않는다(개발 서버에서만 링크). 공개되면 지운다. */
      urlNotPublic: z.boolean().optional(),
      /** '진행 중' 같은 상태. project는 칩으로, wip는 오른쪽 날짜 자리에 표시 */
      status: z.string().optional(),
      thumb: image().optional(),
      thumbAlt: z.string().optional(),
      /** 이미지가 없을 때 쓰는 글자 타일. big 안의 \n은 줄바꿈 */
      tile: z
        .object({
          big: z.string(),
          small: z.string().optional(),
          tone: z.enum(['navy', 'gray', 'rust']),
        })
        .optional(),
      todo,
    }),
});

const link = z.object({ label: z.string(), href: z.string(), todo });

// 메인 페이지 내용(언어별 YAML 하나씩: ko.yaml, en.yaml)
const home = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/home' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      photo: image(),
      photoAlt: z.string(),
      bio: z.object({ short: z.array(z.string()), long: z.array(z.string()) }),
      feature: z.object({
        title: z.string(),
        pitch: z.string(),
        meta: z.array(z.string()),
        videoLabel: z.string(),
        videoCaption: z.string(),
        poster: image(),
        stats: z.array(z.object({ big: z.string(), text: z.string() })),
        cards: z.array(
          z.object({
            tag: z.string(),
            title: z.string(),
            image: image(),
            alt: z.string(),
            text: z.string(),
            /** '영상에서 보기' 버튼이 이동할 시점(초) */
            jump: z.number().optional(),
            links: z.array(link).optional(),
          }),
        ),
        note: z.string(),
        stack: z.array(z.string()),
      }),
      wipNote: z.string(),
      activities: z.object({
        items: z.array(z.object({ text: z.string(), date: z.string().optional(), todo })),
        footnote: z.string(),
      }),
      certs: z.array(z.object({ name: z.string(), date: z.string().optional(), todo })),
    }),
});

export const collections = { works, home };
