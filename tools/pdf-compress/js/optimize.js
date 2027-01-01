/**
 * 画質を変えない軽量化。表示に使わないデータを外し、参照されなくなったデータを取り除き、無圧縮のデータを圧縮する。
 * 画像、文字、図形の内容には手を加えない。
 */
import { PDFArray, PDFDict, PDFName, PDFRawStream, PDFRef, PDFStream } from '../vendor/pdf-lib.esm.min.js';

const name = (text) => PDFName.of(text);

/** これより短い無圧縮のデータは、圧縮しても減る量が小さいためそのままにする。 */
const MIN_DEFLATE = 256;

/**
 * ページとカタログから、表示に使わないデータへの参照を外す。データそのものは collectGarbage が取り除く。
 *   PieceInfo  作成したアプリケーションが再編集のために保存したデータ（Illustratorの編集機能の保持など）
 *   Thumb      ページのサムネイル。閲覧ソフトはページから作り直せる
 * @param {{ editData: boolean }} options editData が偽のとき、PieceInfo を残す
 * @returns {{ apps: string[], editData: number, thumbnails: number }} apps は PieceInfo にあったアプリケーション名
 */
export function stripUnused(doc, { editData }) {
  const apps = new Set();
  let removed = 0;
  let thumbnails = 0;
  const holders = [doc.catalog, ...doc.getPages().map((page) => page.node)];
  for (const holder of holders) {
    if (editData && holder.has(name('PieceInfo'))) {
      let info;
      try {
        info = holder.lookup(name('PieceInfo'));
      } catch {
        info = undefined;
      }
      if (info instanceof PDFDict) for (const key of info.keys()) apps.add(key.decodeText());
      holder.delete(name('PieceInfo'));
      removed += 1;
    }
    if (holder !== doc.catalog && holder.has(name('Thumb'))) {
      holder.delete(name('Thumb'));
      thumbnails += 1;
    }
  }
  return { apps: [...apps], editData: removed, thumbnails };
}

/**
 * どこからも参照されていないデータを取り除く。ライブラリは読み込んだデータをすべて書き出すため、
 * 参照を外しただけでは容量が減らない。
 * @returns {{ objects: number, bytes: number }} 取り除いた数と、そのデータ部分のバイト数
 */
export function collectGarbage(doc) {
  const { context } = doc;
  const reachable = new Set();
  const stack = Object.values(context.trailerInfo).filter(Boolean);
  while (stack.length > 0) {
    const item = stack.pop();
    if (item instanceof PDFRef) {
      if (reachable.has(item)) continue;
      reachable.add(item);
      const target = context.indirectObjects.get(item);
      if (target) stack.push(target);
    } else if (item instanceof PDFDict) stack.push(...item.values());
    else if (item instanceof PDFArray) stack.push(...item.asArray());
    else if (item instanceof PDFStream) stack.push(item.dict);
  }
  let objects = 0;
  let bytes = 0;
  for (const [ref, object] of context.enumerateIndirectObjects()) {
    if (reachable.has(ref)) continue;
    if (object instanceof PDFRawStream) bytes += object.contents.length;
    context.delete(ref);
    objects += 1;
  }
  return { objects, bytes };
}

async function deflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * 無圧縮のデータを可逆圧縮する。
 * @returns {Promise<{ count: number, saved: number }>} 圧縮した数と、減ったバイト数
 */
export async function deflateStreams(doc) {
  let count = 0;
  let saved = 0;
  for (const [, object] of doc.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream) || object.contents.length < MIN_DEFLATE) continue;
    const { dict } = object;
    if (dict.has(name('Filter'))) continue;
    // 文書情報（XMP）は、PDFを開かずに読むソフトがあるため、無圧縮のまま残す。
    if (dict.get(name('Type')) === name('Metadata')) continue;
    const packed = await deflate(object.contents);
    if (packed.length >= object.contents.length) continue;
    saved += object.contents.length - packed.length;
    dict.set(name('Filter'), name('FlateDecode'));
    dict.delete(name('DecodeParms'));
    object.updateContents(packed);
    count += 1;
  }
  return { count, saved };
}
