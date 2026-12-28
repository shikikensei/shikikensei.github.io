// 図の座標は手で置いているため、記録を変えたときに点や文字が重ならないことを確かめる。
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { gear, searches } from '../js/data.js';
import { itemLayout, MAP, overlaps, queryLayout } from '../js/map.js';

const inside = (area) => area.left >= 0 && area.top >= 0 && area.right <= MAP.width && area.bottom <= MAP.height;

describe('意味の近さの図', () => {
  test('用品の点と品名が、図の中に収まり、互いに重ならない', () => {
    const layouts = gear.map((item) => ({ name: item.name, boxes: itemLayout(item).boxes }));
    for (const { name, boxes } of layouts) for (const area of boxes) assert.ok(inside(area), name);
    for (const [index, a] of layouts.entries()) {
      for (const b of layouts.slice(index + 1)) {
        for (const first of a.boxes) for (const second of b.boxes) assert.ok(!overlaps(first, second), `${a.name} と ${b.name}`);
      }
    }
  });

  for (const search of searches) {
    test(`「${search.text}」の印と文字が、用品の点と品名に重ならない`, () => {
      const query = queryLayout(search.pos, gear);
      for (const area of query.boxes) {
        assert.ok(inside(area));
        for (const item of gear) {
          for (const other of itemLayout(item).boxes) assert.ok(!overlaps(area, other), item.name);
        }
      }
    });
  }
});
