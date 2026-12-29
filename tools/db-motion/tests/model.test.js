import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import * as model from '../js/model.js';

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
  const boxes = model.buildBoxes(model.products);

  test('どの商品も1つの箱だけに入り、2つ入る箱がある', () => {
    assert.equal(boxes.flat().length, model.products.length);
    assert.ok(boxes.some((items) => items.length > 1));
  });

  test('箱を使った結果は、全部の組を比べた結果と一致する', () => {
    const byBox = model.probe(model.orders, boxes).map(({ match }) => match);
    const byAll = model.orders.map((order) => model.products.find((item) => item.id === order.product));
    assert.deepEqual(byBox, byAll);
    assert.ok(byBox.every(Boolean));
  });
});

describe('トランザクション', () => {
  const before = model.total(model.accounts);

  test('1回目の書き込みだけでは合計が減り、両方書くと元の合計になる', () => {
    assert.equal(model.total(model.transfer(1)), before - model.AMOUNT);
    assert.equal(model.total(model.transfer(2)), before);
  });

  test('取り消すと最初の残高に戻る', () => {
    assert.deepEqual(model.transfer(1, { rollback: true }), model.accounts);
  });
});

describe('同時の書き込み', () => {
  test('重なると1個分の変更が失われ、順番に行うと2個分減る', () => {
    assert.equal(model.runRegisters(model.OVERLAPPED).at(-1).stock, model.STOCK - 1);
    assert.equal(model.runRegisters(model.LOCKED).at(-1).stock, model.STOCK - 2);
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
    assert.deepEqual(recovered, { 豆: 15, 牛乳: 8, 卵: 24, 紅茶: 11 });
  });

  test('故障の前のデータベースには、未確定の変更も入っている', () => {
    assert.equal(model.applyLog(model.initialStock, model.log, model.log.length).牛乳, 5);
  });
});
