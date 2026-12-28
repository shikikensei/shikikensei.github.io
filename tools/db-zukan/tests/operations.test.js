import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { companions, db, gear, searches } from '../js/data.js';
import { toKeyValue } from '../js/shapes.js';
import { ask, getByKey, matchWords, nearest, QUESTIONS, reach, receiveRental, scanValues, touched } from '../js/operations.js';

describe('分けた表への問い合わせ', () => {
  test('テントを借りた会員', () => {
    assert.deepEqual(ask(db, 'who').rows.map((row) => row.name), ['アオイ', 'ミナト']);
  });

  test('アオイさんが借りた用品', () => {
    assert.deepEqual(ask(db, 'what').rows.map((row) => row.gear), ['テント', '寝袋', '焚き火台', '断熱マット']);
  });

  test('会員ごとの合計を足すと、全体の合計になる', () => {
    const rows = ask(db, 'total').rows;
    assert.equal(rows.find((row) => row.name === 'アオイ').total, 12000);
    assert.equal(rows.reduce((sum, row) => sum + row.total, 0), 21600);
  });

  test('すべての問い合わせに SQL と手順がある', () => {
    for (const { id } of QUESTIONS) {
      const answer = ask(db, id);
      assert.match(answer.sql, /^SELECT/);
      assert.equal(answer.steps.length, 3);
    }
  });
});

describe('貸出の受け付け', () => {
  const before = { stock: 2, lent: 0 };

  test('最後まで進めば、在庫が減り貸出が増える', () => {
    for (const atomic of [false, true]) {
      const after = receiveRental(before, { atomic, interrupted: false });
      assert.deepEqual([after.stock, after.lent, after.consistent], [1, 1, true]);
    }
  });

  test('ひとまとめにしない場合、途中で止まると在庫だけが減る', () => {
    const after = receiveRental(before, { atomic: false, interrupted: true });
    assert.deepEqual([after.stock, after.lent, after.consistent], [1, 0, false]);
  });

  test('ひとまとめにした場合、途中で止まると元に戻る', () => {
    const after = receiveRental(before, { atomic: true, interrupted: true });
    assert.deepEqual([after.stock, after.lent, after.consistent], [2, 0, true]);
  });
});

describe('キーバリュー型', () => {
  const entries = toKeyValue(db);

  test('名前を指定すると、1回の参照で値が返る', () => {
    assert.deepEqual(getByKey(entries, '在庫:テント'), { value: '2', lookups: 1 });
    assert.equal(getByKey(entries, '在庫:ない品物').value, null);
  });

  test('値の内容で探すと、全部の組を調べる', () => {
    const result = scanValues(entries, 'テント');
    assert.deepEqual(result.keys, ['借りた用品:アオイ', '借りた用品:ミナト']);
    assert.equal(result.lookups, entries.length);
  });
});

describe('つながりをたどる', () => {
  test('段数を増やすと、届く会員が増える', () => {
    assert.deepEqual([...reach(companions, 1, 1).keys()].sort(), [1, 2, 3]);
    assert.deepEqual([...reach(companions, 1, 2).keys()].sort(), [1, 2, 3, 4, 5]);
    assert.equal(reach(companions, 1, 4).size, 8);
  });

  test('線の向きを区別せず、最も少ない段数を返す', () => {
    const distance = reach(companions, 8, 3);
    assert.equal(distance.get(6), 1);
    assert.equal(distance.get(7), 1);
    assert.equal(distance.get(4), 2);
    assert.equal(distance.get(1), undefined);
  });
});

describe('行ごとと列ごとの持ち方', () => {
  const size = { rows: 100, columns: 6 };

  test('合計は、行ごとの持ち方では全部の値を読み、列ごとの持ち方では1列だけを読む', () => {
    assert.deepEqual(touched({ layout: 'row', operation: 'sum', ...size }), { values: 600, needed: 100, groups: 100 });
    assert.deepEqual(touched({ layout: 'column', operation: 'sum', ...size }), { values: 100, needed: 100, groups: 1 });
  });

  test('1件の取り出しと追加は、列ごとの持ち方では全部の列に及ぶ', () => {
    for (const operation of ['get', 'add']) {
      assert.deepEqual(touched({ layout: 'row', operation, ...size }), { values: 6, needed: 6, groups: 1 });
      assert.deepEqual(touched({ layout: 'column', operation, ...size }), { values: 6, needed: 6, groups: 6 });
    }
  });
});

describe('意味の近さと文字の一致', () => {
  const find = (id) => searches.find((search) => search.id === id);
  const names = (id) => nearest(gear, find(id).pos, 3).map(({ item }) => item.name);

  test('近い順に返す', () => {
    assert.deepEqual(names('warm').sort(), ['寝袋', '断熱マット', '湯たんぽ'].sort());
    assert.deepEqual(names('light').slice(0, 2).sort(), ['ヘッドライト', 'ランタン'].sort());
    assert.deepEqual(names('rain').slice(0, 2).sort(), ['タープ', 'テント'].sort());
    assert.deepEqual(names('cook').slice(0, 2).sort(), ['ガスこんろ', '焚き火台'].sort());
    const distances = nearest(gear, find('warm').pos, 10).map(({ distance }) => distance);
    assert.deepEqual(distances, [...distances].sort((a, b) => a - b));
  });

  test('文の形の質問は、文字の一致では見つからない', () => {
    for (const id of ['warm', 'light', 'rain', 'cook']) assert.deepEqual(matchWords(gear, find(id).text), []);
  });

  test('品名そのものは、文字の一致で見つかる。意味の近さは別の品物も返す', () => {
    assert.deepEqual(matchWords(gear, 'テント').map((item) => item.name), ['テント']);
    assert.equal(names('word')[0], 'テント');
    assert.equal(names('word').length, 3);
  });
});
