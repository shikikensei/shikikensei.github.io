import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { jpegInfo, targetSize, toRgba, undoPredictor } from '../js/image.js';

describe('jpegInfo', () => {
  const jpeg = (components, marker = 0xc0) =>
    Uint8Array.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x01, 0x02,
      0xff, marker, 0x00, 0x11, 0x08, 0x01, 0x2c, 0x02, 0x58, components, 0, 0, 0,
    ]);

  test('幅、高さ、色成分の数を読む', () => {
    assert.deepEqual(jpegInfo(jpeg(3)), { width: 600, height: 300, components: 3, adobe: false });
    assert.deepEqual(jpegInfo(jpeg(4, 0xc2)), { width: 600, height: 300, components: 4, adobe: false });
  });

  test('Adobeの目印を見分ける', () => {
    const bytes = Uint8Array.from([0xff, 0xd8, 0xff, 0xee, 0x00, 0x07, 0x41, 0x64, 0x6f, 0x62, 0x65, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x02, 0x00, 0x03, 4, 0, 0, 0]);
    assert.deepEqual(jpegInfo(bytes), { width: 3, height: 2, components: 4, adobe: true });
  });

  test('JPEGでないデータと、大きさの情報がないデータは null', () => {
    assert.equal(jpegInfo(Uint8Array.from([0x89, 0x50, 0x4e, 0x47])), null);
    assert.equal(jpegInfo(jpeg(3, 0xc4)), null);
  });
});

describe('undoPredictor', () => {
  test('PNGの5種類の予測を元に戻す', () => {
    // 幅3、1成分。行の先頭の1バイトが予測の種類。
    const data = Uint8Array.from([
      0, 10, 20, 30,
      1, 10, 10, 10,
      2, 1, 1, 1,
      3, 1, 1, 1,
      4, 1, 1, 1,
    ]);
    assert.deepEqual(
      [...undoPredictor(data, { predictor: 15, colors: 1, columns: 3 })],
      [10, 20, 30, 10, 20, 30, 11, 21, 31, 6, 14, 23, 7, 15, 24],
    );
  });

  test('成分が複数のときは、同じ成分の左の値を使う', () => {
    const data = Uint8Array.from([1, 1, 2, 3, 1, 1, 1]);
    assert.deepEqual([...undoPredictor(data, { predictor: 11, colors: 3, columns: 2 })], [1, 2, 3, 2, 3, 4]);
  });

  test('TIFFの予測を元に戻す', () => {
    const data = Uint8Array.from([5, 1, 1, 250, 10, 0]);
    assert.deepEqual([...undoPredictor(data, { predictor: 2, colors: 1, columns: 3 })], [5, 6, 7, 250, 4, 4]);
  });

  test('予測なしはそのまま返す', () => {
    const data = Uint8Array.from([1, 2, 3]);
    assert.equal(undoPredictor(data, { predictor: 1, colors: 1, columns: 3 }), data);
  });
});

describe('toRgba', () => {
  test('グレーとカラー', () => {
    assert.deepEqual([...toRgba(Uint8Array.from([7, 200]), { width: 2, height: 1, kind: 'gray' })], [7, 7, 7, 255, 200, 200, 200, 255]);
    assert.deepEqual([...toRgba(Uint8Array.from([1, 2, 3]), { width: 1, height: 1, kind: 'rgb' })], [1, 2, 3, 255]);
  });

  test('色の表を使う画像は、行ごとにバイトの境界へ詰められている', () => {
    const palette = Uint8Array.from([0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255]);
    // 幅3、2ビット。1行目は 01 10 11、2行目は 00 01 00。
    const rgba = toRgba(Uint8Array.from([0b01101100, 0b00010000]), { width: 3, height: 2, kind: 'indexed', bits: 2, palette });
    assert.deepEqual([...rgba.slice(0, 12)], [255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255]);
    assert.deepEqual([...rgba.slice(12)], [0, 0, 0, 255, 255, 0, 0, 255, 0, 0, 0, 255]);
  });

  test('グレーの色の表', () => {
    const rgba = toRgba(Uint8Array.from([0b10000000]), { width: 1, height: 1, kind: 'indexed', bits: 1, palette: Uint8Array.from([9, 90]), paletteColors: 1 });
    assert.deepEqual([...rgba], [90, 90, 90, 255]);
  });

  test('データが足りなければ例外', () => {
    assert.throws(() => toRgba(new Uint8Array(5), { width: 2, height: 1, kind: 'rgb' }));
  });
});

describe('targetSize', () => {
  const a4 = { width: 8.27, height: 11.69 };

  test('ページいっぱいの画像を上限の解像度まで縮める', () => {
    const size = targetSize(2481, 3507, a4, 150);
    assert.equal(size.resized, true);
    assert.equal(Math.round(size.dpi), 300);
    assert.deepEqual([size.width, size.height], [1241, 1754]);
  });

  test('横に細長い画像は、幅から解像度を求める', () => {
    const size = targetSize(2481, 100, a4, 150);
    assert.deepEqual([size.width, size.height], [1241, 50]);
  });

  test('上限より粗い画像と、縮小が1割に満たない画像は画素数を変えない', () => {
    assert.deepEqual(targetSize(800, 600, a4, 150), { width: 800, height: 600, dpi: 800 / 8.27, resized: false });
    assert.equal(targetSize(1300, 1800, a4, 150).resized, false);
  });
});
