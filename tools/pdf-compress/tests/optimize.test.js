import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { PDFDocument, PDFName, PDFRawStream, StandardFonts } from '../vendor/pdf-lib.esm.min.js';
import { collectGarbage, deflateStreams, stripUnused } from '../js/optimize.js';
import { compressPdf, compressToLimit } from '../js/compress.js';

const name = (text) => PDFName.of(text);
const noCodec = { render: async () => { throw new Error('画像の処理は呼ばれないはず'); } };

/** Illustratorが保存するPDFと同じ形で、各ページに編集用データとサムネイルを付けたPDF。 */
async function sample({ pages = 2, privateBytes = 50_000 } = {}) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([200, 200]);
    page.drawText(`Page ${i + 1}`, { x: 20, y: 100, size: 12, font });
    const data = doc.context.register(doc.context.stream(new Uint8Array(privateBytes).fill(65 + i), {}));
    const priv = doc.context.register(doc.context.obj({ AIPrivateData1: data, NumBlock: 1 }));
    page.node.set(name('PieceInfo'), doc.context.obj({ Illustrator: { Private: priv, LastModified: 'D:20270101' } }));
    page.node.set(name('Thumb'), doc.context.register(doc.context.stream(new Uint8Array(3000).fill(7), { Width: 10, Height: 10 })));
  }
  return doc.save({ useObjectStreams: false });
}

const streams = (doc) => doc.context.enumerateIndirectObjects().map(([, object]) => object).filter((object) => object instanceof PDFRawStream);

describe('stripUnused と collectGarbage', () => {
  test('編集用データとサムネイルの参照を外し、データを取り除く', async () => {
    const doc = await PDFDocument.load(await sample());
    assert.deepEqual(stripUnused(doc, { editData: true }), { apps: ['Illustrator'], editData: 2, thumbnails: 2 });
    // 編集用データ2個、その辞書2個、サムネイル2個。
    assert.deepEqual(collectGarbage(doc), { objects: 6, bytes: 2 * 50_000 + 2 * 3000 });
    const reloaded = await PDFDocument.load(await doc.save());
    assert.equal(reloaded.getPageCount(), 2);
    assert.equal(reloaded.getPage(0).node.has(name('PieceInfo')), false);
    assert.equal(reloaded.getPage(0).node.Resources().lookup(name('Font')).keys().length, 1);
  });

  test('editData が偽なら編集用データを残す', async () => {
    const doc = await PDFDocument.load(await sample());
    assert.deepEqual(stripUnused(doc, { editData: false }), { apps: [], editData: 0, thumbnails: 2 });
    assert.deepEqual(collectGarbage(doc), { objects: 2, bytes: 6000 });
    assert.equal(doc.getPage(0).node.has(name('PieceInfo')), true);
  });

  test('参照されているデータは取り除かない', async () => {
    const doc = await PDFDocument.load(await sample());
    const before = doc.context.enumerateIndirectObjects().length;
    assert.deepEqual(collectGarbage(doc), { objects: 0, bytes: 0 });
    assert.equal(doc.context.enumerateIndirectObjects().length, before);
  });
});

describe('deflateStreams', () => {
  test('無圧縮のデータを圧縮し、内容を変えない', async () => {
    const doc = await PDFDocument.load(await sample());
    const target = streams(doc).find((stream) => stream.contents.length === 50_000);
    const original = target.contents.slice();
    const result = await deflateStreams(doc);
    assert.ok(result.count >= 4);
    assert.equal(target.dict.get(name('Filter')), name('FlateDecode'));
    assert.deepEqual(new Uint8Array(inflateSync(target.contents)), original);
  });

  test('圧縮済みのデータと文書情報は変えない', async () => {
    const doc = await PDFDocument.create();
    doc.addPage();
    const packed = doc.context.register(doc.context.stream(new Uint8Array(5000), { Filter: 'DCTDecode' }));
    const meta = doc.context.register(doc.context.stream(new Uint8Array(5000).fill(32), { Type: 'Metadata', Subtype: 'XML' }));
    doc.catalog.set(name('Metadata'), meta);
    doc.catalog.set(name('Test'), packed);
    assert.deepEqual(await deflateStreams(doc), { count: 0, saved: 0 });
  });
});

describe('画質を変えない設定', () => {
  test('画像を処理せず、編集用データを取り除いて軽くする', async () => {
    const bytes = await sample({ pages: 3, privateBytes: 200_000 });
    const result = await compressPdf(bytes, { lossless: true }, noCodec);
    assert.ok(result.bytes.length < bytes.length / 50);
    assert.deepEqual([result.pages, result.removed.editData, result.removed.thumbnails, result.removed.apps], [3, 3, 3, ['Illustrator']]);
    assert.equal(result.removed.bytes, 3 * 200_000 + 3 * 3000);
  });

  test('editData が偽なら、編集用データの分は軽くならない', async () => {
    const bytes = await sample({ privateBytes: 200_000 });
    const result = await compressPdf(bytes, { lossless: true, editData: false }, noCodec);
    assert.equal(result.removed.editData, 0);
    const doc = await PDFDocument.load(result.bytes);
    assert.equal(doc.getPage(0).node.has(name('PieceInfo')), true);
  });

  test('指定の大きさに収まれば、画像の設定を試さない', async () => {
    const bytes = await sample({ privateBytes: 200_000 });
    const settings = [{ id: 'lossless', lossless: true }, { id: 'a', dpi: 100, quality: 0.5 }];
    const result = await compressToLimit(bytes, settings, 50_000, noCodec);
    assert.equal(result.setting.id, 'lossless');
  });
});
