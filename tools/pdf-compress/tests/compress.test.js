// PDFの読み書きを、canvasの代わりの処理を渡して検査する。
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { PDFDocument, PDFName, PDFRawStream, StandardFonts } from '../vendor/pdf-lib.esm.min.js';
import { compressPdf, compressToLimit, PdfError } from '../js/compress.js';

const name = (text) => PDFName.of(text);

/** 縮小後の大きさに比例する長さのデータを返す、canvasの代わりの処理。 */
function fakeCodec() {
  const calls = [];
  return {
    calls,
    render: async (source, width, height) => {
      calls.push({ source, width, height });
      return {
        jpeg: async (quality) => new Uint8Array(Math.round(width * height * quality * 0.1)).fill(0x4a),
        gray: async () => new Uint8Array(width * height).fill(128),
        close: () => {},
      };
    },
  };
}

/** 乱数で埋めた、圧縮しても小さくならない画像データ。 */
function noise(length) {
  const out = new Uint8Array(length);
  let seed = 2463534242;
  for (let i = 0; i < length; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    out[i] = seed >>> 8;
  }
  return out;
}

/** 4×4インチのページに、幅と高さが size 画素のカラー画像を1枚置いたPDF。 */
async function sample({ size = 1200, extra = {}, mask = false } = {}) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([288, 288]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText('Hello', { x: 20, y: 20, size: 12, font });
  const dict = { Type: 'XObject', Subtype: 'Image', Width: size, Height: size, ColorSpace: 'DeviceRGB', BitsPerComponent: 8, Filter: 'FlateDecode', ...extra };
  if (mask) {
    dict.SMask = doc.context.register(
      doc.context.stream(deflateSync(noise(size * size)), { Type: 'XObject', Subtype: 'Image', Width: size, Height: size, ColorSpace: 'DeviceGray', BitsPerComponent: 8, Filter: 'FlateDecode', ...mask }),
    );
  }
  const ref = doc.context.register(doc.context.stream(deflateSync(noise(size * size * 3)), dict));
  page.node.setXObject(name('Im1'), ref);
  return { bytes: await doc.save(), ref };
}

const imagesOf = async (bytes) => {
  const doc = await PDFDocument.load(bytes);
  return doc.context
    .enumerateIndirectObjects()
    .map(([, object]) => object)
    .filter((object) => object instanceof PDFRawStream && object.dict.lookup(name('Subtype')) === name('Image'));
};
const value = (stream, key) => stream.dict.lookup(name(key)).toString();

describe('compressPdf', () => {
  test('画像を上限の解像度のJPEGに置き換え、ページと文字を残す', async () => {
    const { bytes } = await sample();
    const codec = fakeCodec();
    const result = await compressPdf(bytes, { dpi: 150, quality: 0.7 }, codec);
    assert.deepEqual([result.images, result.replaced, result.pages], [1, 1, 1]);
    assert.ok(result.bytes.length < bytes.length / 10);
    assert.deepEqual([codec.calls[0].width, codec.calls[0].height], [600, 600]);
    assert.equal(codec.calls[0].source.rgba.length, 1200 * 1200 * 4);

    const [image] = await imagesOf(result.bytes);
    assert.deepEqual(
      ['Width', 'Height', 'Filter', 'ColorSpace', 'BitsPerComponent'].map((key) => value(image, key)),
      ['600', '600', '/DCTDecode', '/DeviceRGB', '8'],
    );
    assert.equal(image.contents.length, Math.round(600 * 600 * 0.7 * 0.1));
    const doc = await PDFDocument.load(result.bytes);
    assert.equal(doc.getPage(0).node.Resources().lookup(name('Font')).keys().length, 1);
  });

  test('上限より粗い画像は、置き換えても小さくならなければ残す', async () => {
    const { bytes } = await sample({ size: 100 });
    const codec = { render: async () => ({ jpeg: async () => new Uint8Array(100 * 100 * 3), gray: async () => new Uint8Array(1), close: () => {} }) };
    const result = await compressPdf(bytes, { dpi: 150, quality: 0.7 }, codec);
    assert.equal(result.replaced, 0);
    assert.equal(result.kept.small.count, 1);
    assert.equal(value((await imagesOf(result.bytes))[0], 'Filter'), '/FlateDecode');
  });

  test('透明度の画像はグレーの可逆圧縮で書く', async () => {
    const { bytes } = await sample({ mask: {} });
    const result = await compressPdf(bytes, { dpi: 150, quality: 0.7 }, fakeCodec());
    assert.equal(result.replaced, 2);
    const mask = (await imagesOf(result.bytes)).find((image) => value(image, 'ColorSpace') === '/DeviceGray');
    assert.deepEqual(['Width', 'Filter'].map((key) => value(mask, key)), ['600', '/FlateDecode']);
  });

  test('Matte のある透明度と、その親の画像は残す', async () => {
    const { bytes } = await sample({ mask: { Matte: [0, 0, 0] } });
    const codec = fakeCodec();
    const result = await compressPdf(bytes, { dpi: 150, quality: 0.7 }, codec);
    assert.deepEqual([result.images, result.replaced, codec.calls.length], [2, 0, 0]);
  });

  test('扱えない画像は残し、理由ごとに枚数と容量を数える', async () => {
    const cases = [
      [{ ImageMask: true }, 'bilevel'],
      [{ BitsPerComponent: 1, ColorSpace: 'DeviceGray' }, 'bilevel'],
      [{ Filter: 'JPXDecode' }, 'jpx'],
      [{ Decode: [1, 0, 1, 0, 1, 0] }, 'format'],
      [{ ColorSpace: 'DeviceCMYK' }, 'cmyk'],
      [{ ColorSpace: 'Lab' }, 'color'],
      [{ BitsPerComponent: 16 }, 'format'],
    ];
    for (const [extra, reason] of cases) {
      const { bytes } = await sample({ size: 400, extra });
      const codec = fakeCodec();
      const result = await compressPdf(bytes, { dpi: 72, quality: 0.5 }, codec);
      assert.deepEqual([result.replaced, codec.calls.length, Object.keys(result.kept)], [0, 0, [reason]], JSON.stringify(extra));
      assert.equal(result.kept[reason].count, 1);
      assert.equal(result.kept[reason].bytes, result.imageBytes);
    }
  });

  test('Decode が既定の値と同じ画像は置き換える', async () => {
    const { bytes } = await sample({ extra: { Decode: [0, 1, 0, 1, 0, 1] } });
    const result = await compressPdf(bytes, { dpi: 150, quality: 0.7 }, fakeCodec());
    assert.equal(result.replaced, 1);
    assert.equal((await imagesOf(result.bytes))[0].dict.has(name('Decode')), false);
  });

  test('codec が失敗した画像は残し、failed に数える', async () => {
    const { bytes } = await sample();
    const result = await compressPdf(bytes, { dpi: 150, quality: 0.7 }, { render: async () => { throw new Error('メモリ不足'); } });
    assert.deepEqual([result.replaced, result.kept.failed.count], [0, 1]);
  });

  test('CMYKのJPEGは、Adobeの目印と反転の指定がそろった場合だけ置き換える', async () => {
    const jpeg = (adobe) => Uint8Array.from([0xff, 0xd8, ...(adobe ? [0xff, 0xee, 0x00, 0x07, 0x41, 0x64, 0x6f, 0x62, 0x65] : []), 0xff, 0xc0, 0x00, 0x11, 0x08, 0x04, 0xb0, 0x04, 0xb0, 4, ...new Array(5000).fill(0)]);
    const run = async (adobe, extra) => {
      const doc = await PDFDocument.create();
      doc.addPage([288, 288]).node.setXObject(
        name('Im1'),
        doc.context.register(doc.context.stream(jpeg(adobe), { Subtype: 'Image', Width: 1200, Height: 1200, ColorSpace: 'DeviceCMYK', BitsPerComponent: 8, Filter: 'DCTDecode', ...extra })),
      );
      const codec = { render: async () => ({ jpeg: async () => new Uint8Array(100), gray: async () => new Uint8Array(1), close: () => {} }) };
      const result = await compressPdf(await doc.save(), { dpi: 100, quality: 0.5 }, codec);
      return [result, (await imagesOf(result.bytes))[0]];
    };
    const [result, image] = await run(true, { Decode: [1, 0, 1, 0, 1, 0, 1, 0] });
    assert.equal(result.replaced, 1);
    assert.equal(value(image, 'ColorSpace'), '/DeviceRGB');
    assert.equal(image.dict.has(name('Decode')), false);
    assert.equal((await run(true, {}))[0].kept.cmyk.count, 1);
    assert.equal((await run(false, { Decode: [1, 0, 1, 0, 1, 0, 1, 0] }))[0].kept.cmyk.count, 1);
  });

  test('JPEGの画像は、JPEGのデータのまま codec に渡す', async () => {
    const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x04, 0xb0, 0x04, 0xb0, 3, ...new Array(5000).fill(0)]);
    const doc = await PDFDocument.create();
    const page = doc.addPage([288, 288]);
    page.node.setXObject(
      name('Im1'),
      doc.context.register(doc.context.stream(jpeg, { Subtype: 'Image', Width: 1200, Height: 1200, ColorSpace: 'DeviceRGB', BitsPerComponent: 8, Filter: 'DCTDecode' })),
    );
    const codec = fakeCodec();
    codec.render = async (source, width, height) => {
      codec.calls.push({ source, width, height });
      return { jpeg: async () => new Uint8Array(100), gray: async () => new Uint8Array(1), close: () => {} };
    };
    const result = await compressPdf(await doc.save(), { dpi: 100, quality: 0.5 }, codec);
    assert.equal(result.replaced, 1);
    assert.deepEqual([codec.calls[0].source.jpeg.length, codec.calls[0].width], [jpeg.length, 400]);
  });

  test('PDFでないデータは PdfError', async () => {
    await assert.rejects(compressPdf(new TextEncoder().encode('これはPDFではない'), { dpi: 150, quality: 0.7 }, fakeCodec()), PdfError);
  });
});

describe('compressToLimit', () => {
  const settings = [
    { id: 'a', dpi: 200, quality: 0.8 },
    { id: 'b', dpi: 100, quality: 0.5 },
    { id: 'c', dpi: 50, quality: 0.5 },
  ];

  test('上限に収まった最初の設定で止める', async () => {
    const { bytes } = await sample();
    // 200 dpi では約51 KB、100 dpi では約8 KBになる。
    const result = await compressToLimit(bytes, settings, 20_000, fakeCodec());
    assert.equal(result.setting.id, 'b');
    assert.ok(result.bytes.length <= 20_000);
  });

  test('どの設定でも収まらなければ、最後の設定の結果を返す', async () => {
    const { bytes } = await sample();
    assert.equal((await compressToLimit(bytes, settings, 10, fakeCodec())).setting.id, 'c');
  });
});
