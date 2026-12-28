import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBrief, grade, kindOf, KINDS, SCENARIOS, TRAITS } from '../js/kinds.js';

describe('種類の一覧', () => {
  test('6種類あり、必要な項目がそろっている', () => {
    assert.equal(KINDS.length, 6);
    for (const kind of KINDS) {
      for (const key of ['name', 'term', 'shape', 'since']) assert.ok(kind[key], `${kind.id}.${key}`);
      for (const key of ['good', 'bad', 'products', 'uses']) assert.ok(kind[key].length > 0, `${kind.id}.${key}`);
    }
  });
});

describe('選ぶ練習', () => {
  test('正解はすべて一覧にある種類で、6種類とも出題される', () => {
    for (const scenario of SCENARIOS) assert.ok(kindOf(scenario.answer), scenario.text);
    assert.equal(new Set(SCENARIOS.map((scenario) => scenario.answer)).size, KINDS.length);
  });

  test('採点する', () => {
    const all = SCENARIOS.map((scenario) => scenario.answer);
    assert.equal(grade(all).correct, SCENARIOS.length);
    assert.equal(grade([]).correct, 0);
    assert.deepEqual(grade(['relational', 'relational']).results.slice(0, 2), [true, false]);
  });
});

describe('要件を伝える文', () => {
  test('性質を選ばないと、文を作らない', () => {
    assert.deepEqual(buildBrief('予約', []), { text: '', kinds: [] });
  });

  test('選んだ性質と名前を文に入れ、候補の種類を返す', () => {
    const brief = buildBrief(' 予約と支払い ', ['exact', 'meaning']);
    assert.match(brief.text, /^「予約と支払い」には/);
    assert.match(brief.text, /1件の食い違いも重複も許されません/);
    assert.match(brief.text, /意味の近いもの/);
    assert.deepEqual(brief.kinds, ['relational', 'vector']);
  });

  test('名前が空のときは「このデータ」とする', () => {
    assert.match(buildBrief('', ['fast']).text, /^「このデータ」/);
  });

  test('性質はすべて一覧にある種類を指す', () => {
    for (const trait of TRAITS) assert.ok(kindOf(trait.kind));
  });
});
