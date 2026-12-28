/** 持ち物のチェックの保存形式。DOM と保存領域に触れない。 */

/** 形式を変えるときは番号を上げ、parseChecked で古い番号の値も読めるようにする。 */
export const VERSION = 1;

/** 保存する文字列を作る。 */
export const serializeChecked = (ids) => JSON.stringify({ version: VERSION, checked: [...ids] });

/**
 * 保存された文字列から、いまの一覧にある項目だけを取り出す。壊れた値と未知の形式は、チェックなしとして扱う。
 * @param {string | null} text
 * @param {Iterable<string>} validIds
 * @returns {string[]}
 */
export function parseChecked(text, validIds) {
  let data;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    return [];
  }
  if (!data || !Array.isArray(data.checked)) return [];
  const valid = new Set(validIds);
  return [...new Set(data.checked)].filter((id) => valid.has(id));
}
