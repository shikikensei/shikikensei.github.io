import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { companions } from '../js/data.js';
import { reach, receiveRental } from '../js/operations.js';
import * as model from '../js/motion/model.js';

describe('索引', () => {
  const { rows, perPage, fanout, target } = model.TABLE;

  test('並びは番号順でなく、1から件数までの番号が1回ずつ現れる', () => {
    const keys = model.storedKeys(rows);
    const sorted = keys.toSorted((a, b) => a - b);
    assert.notDeepEqual(keys, sorted);
    assert.deepEqual(sorted, Array.from({ length: rows }, (_, i) => i + 1));
    assert.ok(keys.includes(target));
  });

  test('端から読むページ数は件数に比例し、索引を使うページ数は段数で決まる', () => {
    const sizes = [rows, rows * 100, rows * 10000];
    assert.deepEqual(sizes.map((size) => model.scanPages(size, perPage)), [16, 1600, 160000]);
    assert.deepEqual(sizes.map((size) => model.lookupPages(size, fanout)), [3, 5, 6]);
  });

  test('段は、見出しが1ページに収まる件数を超えたときに増える', () => {
    assert.equal(model.indexLevels(16, 16), 1);
    assert.equal(model.indexLevels(17, 16), 2);
    assert.equal(model.indexLevels(256, 16), 2);
    assert.equal(model.indexLevels(257, 16), 3);
  });
});

describe('結合', () => {
  const boxes = model.buildBoxes(model.joinGear);

  test('どの用品も1つの箱だけに入り、2つ入る箱がある', () => {
    assert.equal(boxes.flat().length, model.joinGear.length);
    assert.ok(boxes.some((items) => items.length > 1));
    assert.ok(boxes.every((items) => items.length <= 2), '図の箱には2つまでしか描けない');
  });

  test('箱を使った結果は、全部の組を比べた結果と一致する', () => {
    const byBox = model.probe(model.joinRentals, boxes).map(({ match }) => match);
    const byAll = model.joinRentals.map((rental) => model.joinGear.find((item) => item.id === rental.gearId));
    assert.deepEqual(byBox, byAll);
    assert.ok(byBox.every(Boolean));
  });
});

describe('トランザクション', () => {
  test('表のページの操作と同じ結果になる', () => {
    for (const [done, rollback, options] of [
      [1, false, { atomic: false, interrupted: true }],
      [1, true, { atomic: true, interrupted: true }],
      [2, false, { atomic: true, interrupted: false }],
    ]) {
      const { stock, lent } = receiveRental(model.tent, options);
      assert.deepEqual(model.lend(done, { rollback }), { stock, lent });
    }
  });
});

describe('同時の書き込み', () => {
  test('重なると1個分の変更が失われ、順番に行うと2個分減る', () => {
    assert.equal(model.runCounters(model.OVERLAPPED).at(-1).stock, model.LANTERNS - 1);
    assert.equal(model.runCounters(model.LOCKED).at(-1).stock, model.LANTERNS - 2);
  });
});

describe('デッドロック', () => {
  test('互いに待つと循環になる', () => {
    assert.deepEqual(model.findCycle({ stock: 'p1', sales: 'p2' }, { p1: 'sales', p2: 'stock' }), ['p1', 'p2']);
  });

  test('同じ順番でロックすると循環しない', () => {
    assert.deepEqual(model.findCycle({ stock: 'p1', sales: 'p1' }, { p2: 'stock' }), []);
  });
});

describe('障害からの回復', () => {
  test('バックアップに確定済みの変更だけを反映する', () => {
    const recovered = model.applyLog(model.initialStock, model.log, model.log.length, { recovery: true });
    assert.deepEqual(recovered, { テント: 1, タープ: 3, 寝袋: 3, ランタン: 3 });
  });

  test('故障の前のデータベースには、未確定の変更も入っている', () => {
    assert.equal(model.applyLog(model.initialStock, model.log, model.log.length).タープ, 2);
  });
});

describe('キーバリュー型', () => {
  test('同じ名前は同じ棚になり、図の10件は別々の棚に入る', () => {
    assert.equal(model.shelfOf('在庫:テント'), model.shelfOf('在庫:テント'));
    const shelves = model.stockEntries.map(({ shelf }) => shelf);
    assert.equal(new Set(shelves).size, shelves.length);
    assert.ok(shelves.every((shelf) => shelf >= 1 && shelf <= model.SHELVES));
  });
});

describe('グラフ型', () => {
  test('段ごとに、その段の会員が持つ線だけを調べる', () => {
    assert.deepEqual(model.edgesPerHop(companions, reach(companions, 1, 3), 3), [2, 4, 4]);
  });
});
