/** zipファイルの組み立て。PDFの中身は圧縮済みで、圧縮し直しても小さくならないため、無圧縮で格納する。 */

const TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
  return value;
});

/** @param {Uint8Array} bytes */
export function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ TABLE[(crc ^ bytes[i]) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}

/** 幅（2か4バイト）と値の組を、リトルエンディアンで並べる。 */
function pack(...fields) {
  const out = new Uint8Array(fields.reduce((sum, [width]) => sum + width, 0));
  const view = new DataView(out.buffer);
  let at = 0;
  for (const [width, value] of fields) {
    if (width === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += width;
  }
  return out;
}

/**
 * zipファイルを、先頭から順に並べた断片の配列で返す。`new Blob(断片)` でファイルになる。
 * 合計4 GB、65535ファイルまでを扱う。
 * @param {{ name: string, size: number, crc: number, data: Blob | Uint8Array }[]} files
 * @param {Date} date 格納するファイルの更新日時
 */
export function zipParts(files, date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1);
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  const parts = [];
  const directory = [];
  let offset = 0;
  for (const { name, size, crc, data } of files) {
    const encoded = new TextEncoder().encode(name);
    // 必要な版 2.0、名前はUTF-8（0x0800）、無圧縮（0）、日時、CRC、圧縮後と圧縮前の大きさ、名前の長さ、追加情報なし。
    const common = [[2, 20], [2, 0x0800], [2, 0], [2, time], [2, day], [4, crc], [4, size], [4, size], [2, encoded.length], [2, 0]];
    const header = pack([4, 0x04034b50], ...common);
    parts.push(header, encoded, data);
    // 注釈なし、ディスク番号0、属性なし、ファイルの位置。
    directory.push(pack([4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]), encoded);
    offset += header.length + encoded.length + size;
  }
  const length = directory.reduce((sum, item) => sum + item.length, 0);
  if (offset + length > 0xffffffff || files.length > 0xffff) throw new Error('zipの上限を超えた');
  const end = pack([4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, length], [4, offset], [2, 0]);
  return [...parts, ...directory, end];
}
