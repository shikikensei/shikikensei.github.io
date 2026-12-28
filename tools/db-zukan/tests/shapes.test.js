import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { db, gear, members, rentals } from '../js/data.js';
import { KINDS } from '../js/kinds.js';
import {
  addressCopies,
  RENTAL_COLUMNS,
  sampleOf,
  toColumns,
  toGearDocument,
  toKeyValue,
  toLedger,
  toRentalDocuments,
  toWideGearTable,
} from '../js/shapes.js';

describe('例題の記録', () => {
  test('貸出の会員番号と用品番号が、会員と用品の表にある', () => {
    for (const rental of rentals) {
      assert.ok(members.some((member) => member.id === rental.memberId));
      assert.ok(gear.some((item) => item.id === rental.gearId));
    }
  });

  test('料金は1泊の料金と泊数の積', () => {
    for (const rental of rentals) {
      assert.equal(rental.fee, gear.find((item) => item.id === rental.gearId).price * rental.nights);
    }
  });
});

describe('持ち方の組み替え', () => {
  test('どの持ち方でも、貸出の件数と料金の合計が変わらない', () => {
    const total = rentals.reduce((sum, rental) => sum + rental.fee, 0);
    const sum = (values) => values.reduce((a, b) => a + b, 0);
    assert.equal(sum(toLedger(db).map((row) => row.fee)), total);
    assert.equal(sum(toRentalDocuments(db).map((document) => document.料金)), total);
    assert.equal(sum(toColumns(rentals).find((column) => column.key === 'fee').values), total);
    assert.equal(toLedger(db).length, rentals.length);
  });

  test('1枚の表は、会員の住所を貸出の回数だけ持つ', () => {
    assert.equal(toLedger(db).filter((row) => row.address === '北町1-2').length, 4);
    assert.deepEqual(addressCopies(db, 1), { ledger: 4, tables: 1, documents: 4 });
    assert.deepEqual(addressCopies(db, 8), { ledger: 0, tables: 1, documents: 0 });
  });

  test('文書は会員と用品の情報を中に持つ', () => {
    const [first] = toRentalDocuments(db);
    assert.deepEqual(first.会員, { 名前: 'アオイ', 住所: '北町1-2' });
    assert.equal(first.用品.定員, '2人');
  });

  test('用品の文書は品物ごとに項目が違う', () => {
    assert.ok('定員' in toGearDocument(gear[0]));
    assert.ok(!('定員' in toGearDocument(gear[5])));
  });

  test('1枚の表に入れると、持たない項目が空欄になる', () => {
    const wide = toWideGearTable(gear);
    const filled = gear.reduce((sum, item) => sum + Object.keys(item.specs).length, 0);
    assert.equal(wide.cells, wide.columns.length * gear.length);
    assert.equal(wide.blanks, wide.cells - filled);
    assert.ok(wide.blanks > wide.cells / 2);
  });

  test('キーバリューの名前は重複しない', () => {
    const keys = toKeyValue(db).map(([key]) => key);
    assert.equal(new Set(keys).size, keys.length);
    assert.ok(keys.includes('在庫:テント'));
  });

  test('列ごとの持ち方は、列の数だけまとまりを持つ', () => {
    const columns = toColumns(rentals);
    assert.equal(columns.length, RENTAL_COLUMNS.length);
    for (const column of columns) assert.equal(column.values.length, rentals.length);
  });
});

describe('図鑑の見本', () => {
  test('6種類とも、同じ記録から見本を作る', () => {
    for (const kind of KINDS) assert.ok(sampleOf(db, kind.id).length > 0, kind.id);
    assert.throws(() => sampleOf(db, 'other'));
  });

  test('見本は例題の記録の値を使う', () => {
    assert.match(sampleOf(db, 'relational'), /会員1番 = アオイ、北町1-2/);
    assert.match(sampleOf(db, 'relational'), /貸出1番 = 会員1番が用品1番を2泊、6,000円/);
    assert.deepEqual(JSON.parse(sampleOf(db, 'document')), { 会員: { 名前: 'アオイ', 住所: '北町1-2' }, 用品: { 品名: 'テント' }, 料金: 6000 });
    assert.match(sampleOf(db, 'keyvalue'), /^在庫:テント → 2/);
    assert.match(sampleOf(db, 'graph'), /^アオイ ─同行─ ソラ/);
    assert.match(sampleOf(db, 'columnar'), /料金 = 6,000、3,000、800/);
    assert.match(sampleOf(db, 'vector'), /^テント = \[0\.20, 0\.72\]/);
  });
});
