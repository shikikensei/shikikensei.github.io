/** 画面とファイル名に使う文字列。DOMと保存領域に触れない。 */

/** 1 MBのバイト数。1,048,576バイトと数えるサービスの上限にも収まるように、小さいほうの定義を使う。 */
export const MB = 1_000_000;

export function formatBytes(bytes) {
  if (bytes < MB) return `${Math.max(1, Math.ceil(bytes / 1000))} KB`;
  const mb = bytes / MB;
  return `${mb < 10 ? mb.toFixed(2) : mb.toFixed(1)} MB`;
}

export const formatPages = (first, last) => (first === last ? `${first}ページ` : `${first}〜${last}ページ`);

/** 拡張子を除いた名前。Windowsのファイル名に使えない文字は置き換える。 */
const baseName = (name) => name.replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]/g, '_') || 'document';

export const zipName = (name) => `${baseName(name)}_分割.zip`;

/** 分けたファイルの名前。名前の順に並べたときページの順になるように、番号の桁をそろえる。 */
export function partName(name, index, total, { first, last }) {
  const number = String(index + 1).padStart(String(total).length, '0');
  return `${baseName(name)}_${number}_p${first === last ? first : `${first}-${last}`}.pdf`;
}
