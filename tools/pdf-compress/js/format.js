/** 画面に出す文字列。DOMと保存領域に触れない。 */

/** バイト数を、KBかMBの単位で書く。 */
export function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb < 10 ? mb.toFixed(2) : mb.toFixed(1)} MB`;
}

/** 減った割合を整数のパーセントで書く。 */
export function formatReduction(before, after) {
  return `${Math.round((1 - after / before) * 100)}%`;
}

/** 出力するファイルの名前。元のファイルと区別できるように、拡張子の前に目印を付ける。 */
export function outputName(name) {
  const base = name.replace(/\.pdf$/i, '');
  return `${base || 'document'}_軽量.pdf`;
}
