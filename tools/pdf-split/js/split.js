/**
 * PDFを、ページの順のまま、1ファイルの大きさが上限以下になるように分ける。DOMと保存領域に触れない。
 * 各ファイルには、そのページから参照をたどれるオブジェクトだけを、元の番号のまま入れる。
 */
import {
  decodePDFRawStream,
  PDFArray,
  PDFContext,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFPageLeaf,
  PDFPageTree,
  PDFRawStream,
  PDFRef,
  PDFStream,
  PDFStreamWriter,
} from '../vendor/pdf-lib.esm.min.js';

/** 文書全体の設定のうち、分けた後のファイルにも引き継ぐもの。 */
const CATALOG_KEYS = ['OCProperties', 'Lang', 'ViewerPreferences'];
const FORM_KEYS = ['DA', 'DR', 'Q', 'NeedAppearances'];
const INHERITED_KEYS = ['Resources', 'MediaBox', 'CropBox', 'Rotate'];
/** オブジェクト1つあたりの、番号と相互参照表の大きさの見積もり（バイト）。 */
const OBJECT_OVERHEAD = 48;
/** ヘッダー、相互参照表の辞書、末尾の情報の大きさの見積もり（バイト）。 */
const FILE_OVERHEAD = 1024;

export class PdfError extends Error {
  /** @param {'encrypted' | 'unreadable'} code */
  constructor(code, cause) {
    super(code, { cause });
    this.code = code;
  }
}

const name = (text) => PDFName.of(text);

/** ページとページツリー。ここで参照をたどるのを止めないと、リンク先のページがすべて入ってしまう。 */
const isPage = (object) => {
  if (object instanceof PDFPageLeaf || object instanceof PDFPageTree) return true;
  const type = object instanceof PDFDict ? object.get(name('Type')) : undefined;
  return type === name('Page') || type === name('Pages');
};

/** 描画命令に現れる名前（/Im1 など）を集める。読めない場合は null を返す。 */
function namesInContents(page) {
  const contents = page.lookup(name('Contents'));
  const streams = contents instanceof PDFArray ? contents.asArray().map((item) => page.context.lookup(item)) : contents ? [contents] : [];
  const names = new Set();
  for (const stream of streams) {
    if (!(stream instanceof PDFRawStream)) return null;
    try {
      const text = new TextDecoder('latin1').decode(decodePDFRawStream(stream).decode());
      for (const [token] of text.matchAll(/\/[^\0\t\n\f\r ()<>[\]{}/%]+/g)) {
        names.add(token.replace(/#([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))));
      }
    } catch {
      return null;
    }
  }
  return names;
}

/** 資源の辞書を持たない部品は、ページの資源を使う。その場合、描画命令だけでは使う画像を判断できない。 */
const borrowsResources = (object) => {
  const dict = object instanceof PDFStream ? object.dict : object;
  if (!(dict instanceof PDFDict) || dict.has(name('Resources'))) return false;
  return dict.lookup(name('Subtype')) === name('Form') || dict.lookup(name('Subtype')) === name('Type3');
};

/**
 * ページが使わない画像を、資源の辞書から外した写しを返す。
 * 全ページの画像を1つの辞書に載せるPDFがあり、そのままでは、どのファイルにも全ページの画像が入るためである。
 */
function pruneResources(page, resources) {
  const objects = resources.lookup(name('XObject'));
  if (!(objects instanceof PDFDict) || objects.entries().length === 0) return resources;
  const fonts = resources.lookup(name('Font'));
  if (fonts instanceof PDFDict && fonts.keys().some((key) => borrowsResources(fonts.lookup(key)))) return resources;
  const used = namesInContents(page);
  if (!used) return resources;
  const pruned = objects.clone();
  for (const key of objects.keys()) {
    const text = key.asString();
    // 英数字以外を含む名前は、書き方が複数あり照合を誤るおそれがあるため、残す。
    if (/^\/[\w.+-]+$/.test(text) && !used.has(text)) pruned.delete(key);
  }
  if (pruned.keys().length === objects.keys().length) return resources;
  if (pruned.keys().some((key) => borrowsResources(pruned.lookup(key)))) return resources;
  const out = resources.clone();
  out.set(name('XObject'), pruned);
  return out;
}

/** 親から引き継ぐ値を自分で持ち、元のページツリーと構造の情報への参照を外したページの写し。 */
function detachPage(page) {
  const copy = page.clone();
  for (const key of INHERITED_KEYS) {
    const value = page.getInheritableAttribute(name(key));
    if (value) copy.set(name(key), value);
  }
  // Parent は書き出すときに付け直す。B は記事の流れ、StructParents はタグの情報への番号。
  for (const key of ['Parent', 'B', 'StructParents']) copy.delete(name(key));
  const resources = copy.lookup(name('Resources'));
  if (resources instanceof PDFDict) {
    const pruned = pruneResources(copy, resources);
    if (pruned !== resources) copy.set(name('Resources'), pruned);
  }
  return copy;
}

/**
 * root からたどれるオブジェクトのうち、known にないものを集める。
 * @returns {{ refs: Map<PDFRef, object>, size: number }}
 */
function collect(root, known, context) {
  const refs = new Map();
  let size = 0;
  const stack = [root];
  while (stack.length > 0) {
    const value = stack.pop();
    if (value instanceof PDFRef) {
      if (known.has(value) || refs.has(value)) continue;
      const object = context.lookup(value);
      if (object === undefined || isPage(object)) continue;
      refs.set(value, object);
      size += object.sizeInBytes() + OBJECT_OVERHEAD;
      stack.push(object);
    } else if (value instanceof PDFArray) {
      for (const item of value.asArray()) stack.push(item);
    } else if (value instanceof PDFDict) {
      for (const [, item] of value.entries()) stack.push(item);
    } else if (value instanceof PDFStream) {
      stack.push(value.dict);
    }
  }
  return { refs, size };
}

/** ページにある入力欄の、最上位の項目。 */
function formRoots(pages, context) {
  const roots = new Set();
  for (const { leaf } of pages) {
    const annots = leaf.lookup(name('Annots'));
    if (!(annots instanceof PDFArray)) continue;
    for (const item of annots.asArray()) {
      let ref = item;
      let dict = context.lookup(ref);
      if (!(dict instanceof PDFDict) || dict.lookup(name('Subtype')) !== name('Widget')) continue;
      const seen = new Set();
      while (dict.get(name('Parent')) instanceof PDFRef && !seen.has(ref)) {
        seen.add(ref);
        const parent = dict.get(name('Parent'));
        const parentDict = context.lookup(parent);
        if (!(parentDict instanceof PDFDict)) break;
        ref = parent;
        dict = parentDict;
      }
      if (ref instanceof PDFRef) roots.add(ref);
    }
  }
  return [...roots];
}

/**
 * PDFを読む。
 * @param {Uint8Array} bytes
 */
export async function openPdf(bytes) {
  let doc;
  let pages;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
    if (!doc.isEncrypted) pages = doc.getPages().map((page) => ({ ref: page.ref, source: page.node }));
  } catch (error) {
    throw new PdfError('unreadable', error);
  }
  if (doc.isEncrypted) throw new PdfError('encrypted');
  if (pages.length === 0) throw new PdfError('unreadable');
  const { context, catalog } = doc;

  const settings = context.obj({});
  for (const key of CATALOG_KEYS) {
    const value = catalog.get(name(key));
    if (value) settings.set(name(key), value);
  }
  const form = context.obj({});
  const sourceForm = catalog.lookup(name('AcroForm'));
  if (sourceForm instanceof PDFDict) {
    for (const key of FORM_KEYS) {
      const value = sourceForm.get(name(key));
      if (value) form.set(name(key), value);
    }
  }
  const info = context.trailerInfo.Info;
  const base = collect(context.obj([settings, form, ...(info ? [info] : [])]), new Map(), context);
  base.size += settings.sizeInBytes() + form.sizeInBytes() + FILE_OVERHEAD;

  const leafOf = (index) => (pages[index].leaf ??= detachPage(pages[index].source));

  /** start 番目のページから、見積もりの大きさが上限に収まる枚数を数える。最低でも1を返す。 */
  function countPages(start, limit) {
    const known = new Map(base.refs);
    let { size } = base;
    let index = start;
    for (; index < pages.length; index++) {
      const leaf = leafOf(index);
      const added = collect(leaf, known, context);
      size += added.size + leaf.sizeInBytes() + OBJECT_OVERHEAD;
      if (size > limit && index > start) break;
      for (const [ref, object] of added.refs) known.set(ref, object);
    }
    return index - start;
  }

  async function write(start, count) {
    const selected = pages.slice(start, start + count);
    const out = PDFContext.create();
    for (const [ref, object] of base.refs) out.assign(ref, object);
    for (const { leaf } of selected) {
      const added = collect(leaf, out.indirectObjects, context);
      for (const [ref, object] of added.refs) out.assign(ref, object);
    }
    // 新しい番号は、元のPDFのどの番号とも重ならないようにする。元の番号と重なると、範囲外への参照が別の物を指す。
    out.largestObjectNumber = Math.max(out.largestObjectNumber, context.largestObjectNumber);
    const treeRef = out.nextRef();
    for (const { ref, leaf } of selected) {
      leaf.set(name('Parent'), treeRef);
      out.assign(ref, leaf);
    }
    out.assign(treeRef, out.obj({ Type: 'Pages', Kids: selected.map(({ ref }) => ref), Count: PDFNumber.of(count) }));

    const root = settings.clone();
    root.set(name('Type'), name('Catalog'));
    root.set(name('Pages'), treeRef);
    const fields = sourceForm instanceof PDFDict ? formRoots(selected, context) : [];
    if (fields.length > 0) {
      const partForm = form.clone();
      partForm.set(name('Fields'), out.obj(fields));
      root.set(name('AcroForm'), partForm);
    }
    out.trailerInfo.Root = out.register(root);
    if (info) out.trailerInfo.Info = info;
    const result = await PDFStreamWriter.forContext(out, 50).serializeToBuffer();
    for (const { leaf } of selected) leaf.delete(name('Parent'));
    return result;
  }

  return {
    pageCount: pages.length,
    /**
     * 上限以下になるように分けたPDFを、順に1つずつ返す。まとめて返すと、全体の大きさの2倍のメモリが要る。
     * 1ページだけで上限を超える場合は、そのページだけのファイルにして over を true にする。
     * @param {number} limit 上限のバイト数
     * @returns {AsyncGenerator<{ first: number, last: number, bytes: Uint8Array, over: boolean }>}
     *   first と last は1から数えたページ番号。
     */
    async *parts(limit) {
      for (let start = 0; start < pages.length; ) {
        let count = countPages(start, limit);
        let output = await write(start, count);
        // 見積もりより大きくなった場合は、収まるまでページを減らす。
        while (output.length > limit && count > 1) {
          count -= 1;
          output = await write(start, count);
        }
        yield { first: start + 1, last: start + count, bytes: output, over: output.length > limit };
        start += count;
      }
    },
  };
}
