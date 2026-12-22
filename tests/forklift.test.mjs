import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const page = (lang) => readFileSync(`dist/${lang === 'ko' ? '' : 'en/'}projects/forklift/index.html`, 'utf8');
for (const lang of ['ko', 'en']) {
  const html = page(lang);
  test(`${lang}: includes the team demo inside the case study`, () => {
    assert.ok(html.includes('id="demo-video"'), 'demo is absent');
    assert.deepEqual([...html.matchAll(/data-scene="(\d+)"/g)].map(m => +m[1]), [0,51,82,118,160,202]);
    assert.ok(html.includes('2026.04.01') && html.includes('2026.11.30'), 'use full project dates');
    assert.ok(html.includes('Ghost LiDAR') && html.includes('robot_photo'));
    assert.equal(html.includes('class="draft-notice"'),lang==='en');
    if (lang === 'en') assert.ok(!/[가-힣]/.test(html.replace(/<script[\s\S]*?<\/script>/g, '')), 'Korean copy left in the English study');
  });

  test(`${lang}: role boundaries and navigation evidence`, () => {
    for (const token of ['solvePnP', 'ToF', 'scan_normalizer', '360', 'LDS-02', 'MaixSense A075V', 'ROS 2 Humble', 'ROS 2 Jazzy', 'cyclonedds', 'slam_toolbox', 'AMCL', 'Nav2', 'explore_lite']) {
      assert.ok(html.includes(token), `missing ${token}`);
    }
    assert.ok(html.includes(lang === 'ko' ? '팀원' : 'teammates'));
    for (const t of [82,118]) assert.ok(html.includes(`data-jump="${t}"`));
  });
  test(`${lang}: footprint experiment and validation caveats`, () => {
    for (const token of ['2026.09.22', '10.5 cm', '19.5 cm', '32 cm', '5.5 cm', '6.2 cm', 'Gazebo','1,528', '1,094', 'left_hole', 'right_hole', 'YOLOv8m', '150']) {
      assert.ok(html.includes(token), `missing ${token}`);
    }
    const paragraphs = [...html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map(m => m[1]);
    assert.ok(paragraphs.some(p => p.includes('0.987') && p.includes(lang === 'ko' ? '같은 환경에서 찍은 소규모 데이터셋' : 'small dataset collected in the same environment')));
    assert.ok(html.includes(lang === 'ko' ? '학습은 완료하지 못했습니다' : 'did not finish training'));
    for (const src of ['robot_photo', 'slam_pipeline', 'robot_dimensions', 'footprint_diagram', 'collision_monitor', 'yolo_val_batch']) {
      assert.ok(html.includes(src), `missing ${src}`);
    }
  });

  test(`${lang}: controller log keeps session, daily and real-world outcomes separate`, () => {
    const cells = html.match(/<tbody\b[^>]*>([\s\S]+?)<\/tbody>/)?.[1] ?? '';
    const attempts = [...cells.matchAll(/<tr\b[^>]*>([\s\S]+?)<\/tr>/g)].map(m => m[1]);
    assert.equal(attempts.length,7,'seven dated attempts');
    for (const [i, tokens] of [
      [1,['5.3°','RGB PnP']], [2,['21:01','80%']], [3,['odom','v8']],
      [4,['33.1','90','120','yaw']], [5,['watchdog','USB']],
      [6,['v8-rgb1','25 cm','17/17',lang === 'ko' ? '인계 완료 기록' : 'recorded a completed handoff']],
    ]) {
      for (const token of tokens) assert.ok(attempts[i].includes(token), `missing ${token} from row ${i + 1}`);
    }
    assert.equal((html.match(/scope="col"/g) ?? []).length, 4);
    assert.equal((html.match(/scope="row"/g) ?? []).length, 7);
  });
  test(`${lang}: renders only the completed sections`, () => {
    assert.deepEqual([...html.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(m => m[1]),
      ['overview','role','system','slam','footprint','dataset','controller']);
    assert.ok(!/\[미정\]|TODO:|href="#next"/.test(html));
  });
}
