/**
 * PDFの中の画像を、解像度を下げたJPEGに置き換える。文字、図形、しおり、リンクには手を加えない。
 * 画像の復元と符号化は codec に任せる。ブラウザではcanvasを使い、テストでは代わりの処理を渡す。
 */
import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
  PDFString,
} from '../vendor/pdf-lib.esm.min.js';
import { jpegInfo, MAX_PIXELS, targetSize, toRgba, undoPredictor } from './image.js';
import { collectGarbage, deflateStreams, stripUnused } from './optimize.js';

/** 置き換え後のデータがこの割合より大きい場合は、元の画像を残す。 */
const KEEP_RATIO = 0.9;

export class PdfError extends Error {
  /** @param {'encrypted' | 'unreadable'} code */
  constructor(code, cause) {
    super(code, { cause });
    this.code = code;
  }
}

const name = (text) => PDFName.of(text);
const numberOf = (dict, key) => {
  const value = dict.lookup(name(key));
  return value instanceof PDFNumber ? value.asNumber() : undefined;
};

/** Filter を名前の配列にする。 */
function filtersOf(dict) {
  const filter = dict.lookup(name('Filter'));
  if (filter instanceof PDFName) return [filter.asString().slice(1)];
  if (filter instanceof PDFArray) return filter.asArray().map((item) => dict.context.lookup(item).asString().slice(1));
  return [];
}

/** 最後のフィルタに対する DecodeParms。 */
function lastParams(dict, count) {
  const params = dict.lookup(name('DecodeParms'));
  if (params instanceof PDFDict) return count === 1 ? params : undefined;
  if (params instanceof PDFArray) {
    const last = params.lookup(count - 1);
    return last instanceof PDFDict ? last : undefined;
  }
  return undefined;
}

/**
 * 色空間を、扱える種類（gray、rgb、cmyk、indexed）に分ける。扱えない場合は null を返す。
 * cmyk は、JPEGの画像に限って扱う。
 */
function colorKind(space, context) {
  if (space instanceof PDFName) {
    const id = space.asString();
    if (id === '/DeviceGray' || id === '/CalGray') return { kind: 'gray' };
    if (id === '/DeviceRGB' || id === '/CalRGB') return { kind: 'rgb' };
    if (id === '/DeviceCMYK') return { kind: 'cmyk' };
    return null;
  }
  if (!(space instanceof PDFArray) || space.size() === 0) return null;
  const family = space.lookup(0);
  const id = family instanceof PDFName ? family.asString() : '';
  if (id === '/CalGray') return { kind: 'gray' };
  if (id === '/CalRGB') return { kind: 'rgb' };
  if (id === '/ICCBased') {
    const profile = space.lookup(1);
    const count = profile instanceof PDFRawStream ? numberOf(profile.dict, 'N') : undefined;
    return count === 1 ? { kind: 'gray' } : count === 3 ? { kind: 'rgb' } : count === 4 ? { kind: 'cmyk' } : null;
  }
  if (id === '/Indexed' && space.size() >= 4) {
    const base = colorKind(space.lookup(1), context);
    if (!base || base.kind === 'indexed' || base.kind === 'cmyk') return null;
    const table = space.lookup(3);
    let palette;
    if (table instanceof PDFString || table instanceof PDFHexString) palette = table.asBytes();
    else if (table instanceof PDFRawStream) palette = decodePDFRawStream(table).decode();
    else return null;
    return { kind: 'indexed', palette, paletteColors: base.kind === 'gray' ? 1 : 3 };
  }
  return null;
}

/** Decode の配列を数の配列にする。指定がなければ null を返す。 */
function decodeArray(dict) {
  const decode = dict.lookup(name('Decode'));
  if (!(decode instanceof PDFArray)) return null;
  return decode.asArray().map((item) => {
    const value = dict.context.lookup(item);
    return value instanceof PDFNumber ? value.asNumber() : NaN;
  });
}
const isPairs = (values, low, high) => values.every((value, index) => value === (index % 2 === 0 ? low : high));

/**
 * 画像を読み、codec に渡す形にする。扱えない画像は、理由を skip に入れて返す。
 * 理由は REASONS（main.js）のキーと対応する。
 * @returns {{ skip: string } | { width: number, height: number, rgb: boolean, source: object }}
 */
function readImage(stream) {
  const { dict } = stream;
  const filters = filtersOf(dict);
  const last = filters.at(-1);
  // 型抜き用の画像と白黒2値の画像は、すでに小さく、JPEGにすると文字の輪郭が崩れる。
  if (dict.has(name('ImageMask')) && dict.lookup(name('ImageMask')).toString() === 'true') return { skip: 'bilevel' };
  if (last === 'CCITTFaxDecode' || last === 'JBIG2Decode') return { skip: 'bilevel' };
  if (last === 'JPXDecode') return { skip: 'jpx' };
  const width = numberOf(dict, 'Width');
  const height = numberOf(dict, 'Height');
  if (!width || !height) return { skip: 'format' };
  if (width * height > MAX_PIXELS) return { skip: 'large' };
  // 特定の色を透明にする画像は、JPEGにすると色が変わり、透明にならなくなる。
  if (dict.lookup(name('Mask')) instanceof PDFArray) return { skip: 'format' };

  const color = colorKind(dict.lookup(name('ColorSpace')), dict.context);
  if (!color) return { skip: 'color' };
  if (filters.slice(0, -1).some((filter) => filter === 'DCTDecode')) return { skip: 'format' };
  const decode = decodeArray(dict);

  if (last === 'DCTDecode') {
    let jpeg = stream.contents;
    if (filters.length > 1) {
      // 外側のフィルタだけを外す。ライブラリはJPEGを展開できないため、JPEGの手前までの辞書を作って渡す。
      const outer = dict.context.obj({});
      outer.set(name('Filter'), dict.context.obj(filters.slice(0, -1).map((filter) => name(filter))));
      jpeg = decodePDFRawStream(PDFRawStream.of(outer, stream.contents)).decode();
    }
    const info = jpegInfo(jpeg);
    if (!info) return { skip: 'format' };
    if (color.kind === 'cmyk') {
      // ブラウザは、Adobeの目印があるCMYKのJPEGを、値が反転しているものとして読む。
      // PDFでは反転を Decode で指定するため、両方がそろった画像だけが同じ色になる。
      if (info.components !== 4 || !info.adobe || !decode || !isPairs(decode, 1, 0)) return { skip: 'cmyk' };
    } else {
      if (info.components !== (color.kind === 'gray' ? 1 : color.kind === 'rgb' ? 3 : 0)) return { skip: 'format' };
      if (decode && !isPairs(decode, 0, 1)) return { skip: 'format' };
    }
    return { width: info.width, height: info.height, rgb: color.kind === 'rgb', cmyk: color.kind === 'cmyk', source: { jpeg } };
  }

  if (color.kind === 'cmyk') return { skip: 'cmyk' };
  if (last !== 'FlateDecode' && last !== 'LZWDecode' && last !== undefined) return { skip: 'format' };
  const bits = numberOf(dict, 'BitsPerComponent');
  if (bits === 1 && color.kind !== 'indexed') return { skip: 'bilevel' };
  if (color.kind === 'indexed' ? ![1, 2, 4, 8].includes(bits) : bits !== 8) return { skip: 'format' };
  if (decode && !(color.kind === 'indexed' ? decode[0] === 0 && decode[1] === 2 ** bits - 1 : isPairs(decode, 0, 1))) return { skip: 'format' };
  let data = decodePDFRawStream(stream).decode();
  const params = lastParams(dict, filters.length);
  const predictor = (params && numberOf(params, 'Predictor')) ?? 1;
  if (predictor !== 1) {
    const colors = (params && numberOf(params, 'Colors')) ?? 1;
    if (((params && numberOf(params, 'BitsPerComponent')) ?? 8) !== 8) return { skip: 'format' };
    data = undoPredictor(data, { predictor, colors, columns: (params && numberOf(params, 'Columns')) ?? 1 });
  }
  const rgba = toRgba(data, { width, height, bits, ...color });
  return { width, height, rgb: color.kind === 'rgb', source: { rgba, width, height } };
}

/** 画像ごとに、その画像を使うページのうち最大の大きさ（インチ）を求める。 */
function pageSizes(doc) {
  const sizes = new Map();
  let largest = { width: 0, height: 0 };
  const visit = (resources, size, seen) => {
    const objects = resources instanceof PDFDict ? resources.lookup(name('XObject')) : undefined;
    if (!(objects instanceof PDFDict)) return;
    for (const [, value] of objects.entries()) {
      const target = value instanceof PDFRef ? doc.context.lookup(value) : value;
      if (!(target instanceof PDFRawStream) || seen.has(target)) continue;
      seen.add(target);
      const subtype = target.dict.lookup(name('Subtype'));
      if (subtype === name('Form')) visit(target.dict.lookup(name('Resources')), size, seen);
      if (subtype !== name('Image') || !(value instanceof PDFRef)) continue;
      const known = sizes.get(value) ?? { width: 0, height: 0 };
      sizes.set(value, { width: Math.max(known.width, size.width), height: Math.max(known.height, size.height) });
    }
  };
  for (const page of doc.getPages()) {
    let size;
    try {
      const box = page.getSize();
      size = { width: box.width / 72, height: box.height / 72 };
    } catch {
      continue;
    }
    if (!(size.width > 0 && size.height > 0)) continue;
    largest = { width: Math.max(largest.width, size.width), height: Math.max(largest.height, size.height) };
    try {
      visit(page.node.Resources(), size, new Set());
    } catch {
      // 資源の辞書が壊れたページの画像は、最大のページの大きさで扱う。
    }
  }
  // ページから直接たどれない画像（注釈の中など）と、ページがない場合の値。
  const fallback = largest.width > 0 ? largest : { width: 8.27, height: 11.69 };
  return { sizes, fallback };
}

async function deflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * @param {Uint8Array} bytes 元のPDF
 * @param {{ dpi?: number, quality?: number, lossless?: boolean, editData?: boolean }} setting
 *   解像度の上限と、JPEGの品質（0〜1）。lossless が真のとき、画像を置き換えない。
 *   editData が偽のとき、アプリケーションの編集用データを残す（既定は削除）。
 * @param {{ render: Function }} codec
 *   render(source, width, height) は、{ jpeg(quality), gray(), close() } を持つ値を返す。
 * @param {(progress: { done: number, total: number }) => void} [onProgress]
 * @returns {Promise<{ bytes: Uint8Array, images: number, replaced: number, pages: number,
 *   kept: Record<string, { count: number, bytes: number }>, imageBytes: number,
 *   removed: { apps: string[], editData: number, thumbnails: number, objects: number, bytes: number },
 *   deflated: { count: number, saved: number } }>}
 *   kept は元のまま残した画像の理由ごとの集計、imageBytes は処理後の画像の合計のバイト数。
 *   removed は外した編集用データとサムネイルの数と、取り除いたデータの数とバイト数。
 */
export async function compressPdf(bytes, setting, codec, onProgress = () => {}) {
  let doc;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
  } catch (error) {
    throw new PdfError('unreadable', error);
  }
  // 暗号化されたPDFは、画像のデータを読めない。
  if (doc.isEncrypted) throw new PdfError('encrypted');

  // 先に不要なデータを取り除き、表示に使わない画像を数えたり置き換えたりしないようにする。
  const removed = { ...stripUnused(doc, { editData: setting.editData !== false }), ...collectGarbage(doc) };

  const images = [];
  const masks = new Set();
  const fixed = new Set();
  for (const [ref, object] of doc.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFRawStream) || object.dict.lookup(name('Subtype')) !== name('Image')) continue;
    images.push([ref, object]);
    const maskRef = object.dict.get(name('SMask'));
    const mask = object.dict.lookup(name('SMask'));
    if (!(maskRef instanceof PDFRef) || !(mask instanceof PDFRawStream)) continue;
    masks.add(maskRef);
    // Matte のある透明度は、画像と透明度の画素が1対1で対応している必要がある。
    if (mask.dict.has(name('Matte'))) fixed.add(ref).add(maskRef);
  }

  const { sizes, fallback } = pageSizes(doc);
  // 透明度の画像はページの資源に載らないため、親の画像と同じページの大きさで扱う。
  for (const [ref, object] of images) {
    const maskRef = object.dict.get(name('SMask'));
    if (maskRef instanceof PDFRef && sizes.has(ref) && !sizes.has(maskRef)) sizes.set(maskRef, sizes.get(ref));
  }

  let replaced = 0;
  let done = 0;
  let imageBytes = 0;
  /** 元のまま残した画像の、理由ごとの枚数とバイト数。 */
  const kept = {};
  onProgress({ done, total: images.length });
  for (const [ref, stream] of images) {
    const before = stream.contents.length;
    let reason = setting.lossless ? 'lossless' : 'format';
    if (!setting.lossless && !fixed.has(ref)) {
      try {
        reason = await replaceImage(stream, masks.has(ref), sizes.get(ref) ?? fallback, setting, codec);
      } catch {
        // 読めない画像と、端末のメモリに収まらない画像は、元のまま残す。
        reason = 'failed';
      }
    }
    if (reason === null) replaced += 1;
    else {
      kept[reason] ??= { count: 0, bytes: 0 };
      kept[reason].count += 1;
      kept[reason].bytes += before;
    }
    imageBytes += stream.contents.length;
    done += 1;
    onProgress({ done, total: images.length });
  }

  const deflated = await deflateStreams(doc);
  const output = await doc.save({ useObjectStreams: true, addDefaultPage: false, updateFieldAppearances: false });
  return { bytes: output, images: images.length, replaced, pages: doc.getPageCount(), kept, imageBytes, removed, deflated };
}

/** 置き換えた場合は null、残した場合は理由を返す。 */
async function replaceImage(stream, isMask, page, { dpi, quality }, codec) {
  const image = readImage(stream);
  if (image.skip) return image.skip;
  const size = targetSize(image.width, image.height, page, dpi);
  const rendered = await codec.render(image.source, size.width, size.height);
  let data;
  try {
    // 透明度の画像はグレーの1成分で持つ必要がある。ブラウザが作るJPEGは3成分のため、可逆圧縮で書く。
    data = isMask ? await deflate(await rendered.gray()) : await rendered.jpeg(quality);
  } finally {
    rendered.close();
  }
  if (data.length >= stream.contents.length * KEEP_RATIO) return 'small';

  const { dict } = stream;
  dict.set(name('Width'), PDFNumber.of(size.width));
  dict.set(name('Height'), PDFNumber.of(size.height));
  dict.set(name('BitsPerComponent'), PDFNumber.of(8));
  dict.set(name('Filter'), name(isMask ? 'FlateDecode' : 'DCTDecode'));
  dict.delete(name('DecodeParms'));
  // カラーの画像は元の色空間（ICCプロファイルを含む）を残す。グレーと色の表の画像は、出力が3成分になるため書き換える。
  if (isMask) dict.set(name('ColorSpace'), name('DeviceGray'));
  else if (!image.rgb) dict.set(name('ColorSpace'), name('DeviceRGB'));
  // ブラウザがCMYKのJPEGをRGBに直して読むため、出力はRGBになる。反転の指定は不要になる。
  dict.delete(name('Decode'));
  stream.updateContents(data);
  return null;
}

/**
 * 指定の大きさ以下になるまで、設定を画質の高い順に試す。どの設定でも届かない場合は、最後の結果を返す。
 * @param {Uint8Array} bytes
 * @param {{ id: string, dpi?: number, quality?: number, lossless?: boolean, editData?: boolean }[]} settings 画質の高い順
 * @param {number} limit 上限のバイト数
 * @param {(progress: { done: number, total: number, attempt: number }) => void} [onProgress]
 */
export async function compressToLimit(bytes, settings, limit, codec, onProgress = () => {}) {
  let result;
  for (const [index, setting] of settings.entries()) {
    result = await compressPdf(bytes, setting, codec, (progress) => onProgress({ ...progress, attempt: index + 1 }));
    result.setting = setting;
    if (result.bytes.length <= limit) break;
    // 画像を1枚も置き換えられない場合は、解像度を変えても結果が同じになる。
    if (!setting.lossless && result.replaced === 0) break;
  }
  return result;
}
