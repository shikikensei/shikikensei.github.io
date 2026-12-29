import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { clips } from '../js/clips/all.js';
import { clock, linear, ramp, schedule, stepAt, visible } from '../js/timeline.js';

describe('時刻の計算', () => {
  test('範囲の外は0か1になる', () => {
    for (const f of [linear, ramp]) {
      assert.equal(f(-1, 0, 2), 0);
      assert.equal(f(1, 0, 2), 0.5);
      assert.equal(f(3, 0, 2), 1);
    }
  });

  test('現れてから消えるまでの濃さ', () => {
    assert.deepEqual([0, 1, 2, 4].map((t) => visible(t, 1, 3)), [0, 0, 1, 0]);
  });

  test('場面の番号は、開始時刻ちょうどで切り替わる', () => {
    const { starts, duration } = schedule([{ sec: 5 }, { sec: 3 }, { sec: 4 }]);
    assert.deepEqual(starts, [0, 5, 8]);
    assert.equal(duration, 12);
    assert.deepEqual([0, 4.9, 5, 8, 12].map((t) => stepAt(starts, t)), [0, 0, 1, 2, 2]);
  });

  test('時刻の表記', () => assert.equal(clock(68.9), '1:08'));
});

describe('動画の一覧', () => {
  test('IDが重複しない', () => assert.equal(new Set(clips.map(({ id }) => id)).size, clips.length));

  for (const { title, steps } of clips) {
    test(`${title}: 説明を読み終えられる長さがある（1秒に11文字まで）`, () => {
      for (const { name, text, sec } of steps) assert.ok(text.length / sec <= 11, `${name}: ${text.length}文字、${sec}秒`);
    });
  }
});
