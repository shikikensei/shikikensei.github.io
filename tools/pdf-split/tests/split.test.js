import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { PDFDocument, PDFName, PDFRawStream, PDFString, StandardFonts } from '../vendor/pdf-lib.esm.min.js';
import { openPdf, PdfError } from '../js/split.js';

const name = (text) => PDFName.of(text);

/** 乱数で埋めた、圧縮しても小さくならないデータ。 */
function noise(length, seed) {
  const out = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    out[i] = seed >>> 8;
  }
  return out;
}

/**
 * 1ページに画像を1枚ずつ置いたPDF。画像の大きさは sizes のバイト数。ページの幅は 200＋ページ番号（0から）。
 * shared を true にすると、全ページが1つの資源の辞書を共有する。
 */
async function sample(sizes, { shared = false, change = () => {} } = {}) {
  const doc = await PDFDocument.create();
  const { context } = doc;
  const images = sizes.map((size, index) =>
    context.register(
      context.stream(noise(size, index + 1), { Type: 'XObject', Subtype: 'Image', Width: size, Height: 1, ColorSpace: 'DeviceGray', BitsPerComponent: 8 }),
    ),
  );
  const all = context.register(context.obj({ XObject: Object.fromEntries(images.map((ref, index) => [`Im${index}`, ref])) }));
  images.forEach((ref, index) => {
    const page = doc.addPage([200 + index, 300]);
    page.node.set(name('Resources'), shared ? all : context.obj({ XObject: { [`Im${index}`]: ref } }));
    page.node.set(name('Contents'), context.register(context.flateStream(`q 100 0 0 100 0 0 cm /Im${index} Do Q`)));
  });
  await change(doc);
  return doc.save();
}

async function split(bytes, limit) {
  const parts = [];
  for await (const part of (await openPdf(bytes)).parts(limit)) parts.push(part);
  return parts;
}
const ranges = (parts) => parts.map(({ first, last }) => [first, last]);
const imageCount = (doc) =>
  doc.context.enumerateIndirectObjects().filter(([, object]) => object instanceof PDFRawStream && object.dict.get(name('Subtype')) === name('Image')).length;

describe('PDFの分割', () => {
  for (const shared of [false, true]) {
    test(`上限以下になるようにページの順に分ける（資源の共有 ${shared}）`, async () => {
      const parts = await split(await sample([40000, 40000, 40000, 90000, 10000], { shared }), 100000);
      assert.deepEqual(ranges(parts), [[1, 2], [3, 3], [4, 4], [5, 5]]);
      for (const { first, last, bytes, over } of parts) {
        assert.ok(bytes.length <= 100000 && !over);
        const doc = await PDFDocument.load(bytes);
        assert.deepEqual(doc.getPages().map((page) => page.getWidth()), Array.from({ length: last - first + 1 }, (_, i) => 199 + first + i));
        assert.equal(imageCount(doc), last - first + 1);
      }
    });
  }

  test('画像のデータが元と一致する', async () => {
    const parts = await split(await sample([5000, 5000]), 8000);
    const doc = await PDFDocument.load(parts[1].bytes);
    const image = doc.getPage(0).node.Resources().lookup(name('XObject')).lookup(name('Im1'));
    assert.deepEqual(image.contents, noise(5000, 2));
  });

  test('1ページで上限を超える場合は、そのページだけのファイルにする', async () => {
    const parts = await split(await sample([1000, 50000, 1000]), 20000);
    assert.deepEqual(parts.map(({ first, last, over }) => [first, last, over]), [[1, 1, false], [2, 2, true], [3, 3, false]]);
  });

  test('ほかのページへのリンクがあっても、リンク先のページを含めない', async () => {
    const bytes = await sample([30000, 30000, 30000], {
      change: (doc) => {
        const refs = doc.getPages().map((page) => page.ref);
        for (const page of doc.getPages()) {
          page.node.set(name('Annots'), doc.context.obj(refs.map((ref) => ({ Type: 'Annot', Subtype: 'Link', Rect: [0, 0, 9, 9], Dest: [ref, 'Fit'] }))));
        }
      },
    });
    const parts = await split(bytes, 40000);
    assert.equal(parts.length, 3);
    for (const { bytes: output } of parts) assert.equal(imageCount(await PDFDocument.load(output)), 1);
  });

  test('親から引き継ぐページの大きさと向きを残す', async () => {
    const bytes = await sample([20000, 20000], {
      change: (doc) => {
        const tree = doc.catalog.Pages();
        tree.set(name('MediaBox'), doc.context.obj([0, 0, 500, 600]));
        tree.set(name('Rotate'), doc.context.obj(90));
        for (const page of doc.getPages()) page.node.delete(name('MediaBox'));
      },
    });
    for (const { bytes: output } of await split(bytes, 25000)) {
      const page = (await PDFDocument.load(output)).getPage(0);
      assert.deepEqual([page.getWidth(), page.getHeight(), page.getRotation().angle], [500, 600, 90]);
    }
  });

  test('資源を持たない部品（Form）があるページは、画像を外さない', async () => {
    const bytes = await sample([20000, 20000], {
      shared: true,
      change: (doc) => {
        const form = doc.context.register(doc.context.stream('/Im1 Do', { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 9, 9] }));
        const page = doc.getPage(0).node;
        page.Resources().lookup(name('XObject')).set(name('Fm0'), form);
        page.set(name('Contents'), doc.context.register(doc.context.stream('/Fm0 Do')));
      },
    });
    const parts = await split(bytes, 30000);
    assert.equal(imageCount(await PDFDocument.load(parts[0].bytes)), 2);
  });

  test('入力欄の値と文書の題名を引き継ぐ', async () => {
    const bytes = await sample([20000, 20000], {
      change: async (doc) => {
        doc.setTitle('題名');
        doc.catalog.set(name('Lang'), PDFString.of('ja'));
        await doc.embedFont(StandardFonts.Helvetica);
        doc.getPages().forEach((page, index) => {
          const field = doc.getForm().createTextField(`field${index}`);
          field.setText(`value${index}`);
          field.addToPage(page);
        });
      },
    });
    const parts = await split(bytes, 30000);
    assert.equal(parts.length, 2);
    for (const [index, { bytes: output }] of parts.entries()) {
      const doc = await PDFDocument.load(output);
      assert.equal(doc.getTitle(), '題名');
      assert.deepEqual(doc.getForm().getFields().map((field) => [field.getName(), field.getText()]), [[`field${index}`, `value${index}`]]);
    }
  });

  test('PDFでないデータと暗号化されたPDFを、種類を分けて断る', async () => {
    await assert.rejects(openPdf(new TextEncoder().encode('not a pdf')), (error) => error instanceof PdfError && error.code === 'unreadable');
    const doc = await PDFDocument.create();
    doc.addPage();
    doc.encrypt({ userPassword: 'a', ownerPassword: 'b' });
    await assert.rejects(openPdf(await doc.save()), (error) => error instanceof PdfError && error.code === 'encrypted');
  });
});
