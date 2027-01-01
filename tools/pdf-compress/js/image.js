/** 画像データの変換と大きさの計算。DOM、保存領域、PDFのライブラリに触れない。 */

/** これより画素数の多い画像は、展開に必要なメモリが大きいため処理しない。 */
export const MAX_PIXELS = 64_000_000;

/**
 * JPEGの幅、高さ、色成分の数と、Adobeの目印（APP14）の有無を読む。JPEGでなければ null を返す。
 * @param {Uint8Array} bytes
 */
export function jpegInfo(bytes) {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let at = 2;
  let adobe = false;
  while (at + 9 < bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    if (marker === 0xff) {
      at += 1;
      continue;
    }
    // 長さを持たない目印。
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      at += 2;
      continue;
    }
    const length = (bytes[at + 2] << 8) | bytes[at + 3];
    // SOF0〜SOF15。DHT（C4）、JPG（C8）、DAC（CC）は同じ範囲にある別の目印。
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return {
        height: (bytes[at + 5] << 8) | bytes[at + 6],
        width: (bytes[at + 7] << 8) | bytes[at + 8],
        components: bytes[at + 9],
        adobe,
      };
    }
    if (marker === 0xda || length < 2) return null;
    // "Adobe" で始まるAPP14。
    if (marker === 0xee && bytes[at + 4] === 0x41 && bytes[at + 5] === 0x64 && bytes[at + 6] === 0x6f) adobe = true;
    at += 2 + length;
  }
  return null;
}

/**
 * 圧縮前にかけられた予測（PDFの DecodeParms の Predictor）を元に戻す。1成分8ビットだけを扱う。
 * @param {Uint8Array} data
 * @param {{ predictor: number, colors: number, columns: number }} params
 */
export function undoPredictor(data, { predictor, colors, columns }) {
  if (predictor === 1) return data;
  const rowBytes = colors * columns;
  if (predictor === 2) {
    const out = data.slice();
    for (let row = 0; row + rowBytes <= out.length; row += rowBytes) {
      for (let i = colors; i < rowBytes; i++) out[row + i] = (out[row + i] + out[row + i - colors]) & 0xff;
    }
    return out;
  }
  if (predictor < 10 || predictor > 15) throw new Error(`予測の方式 ${predictor} は扱えない`);
  const rows = Math.floor(data.length / (rowBytes + 1));
  const out = new Uint8Array(rows * rowBytes);
  for (let y = 0; y < rows; y++) {
    const type = data[y * (rowBytes + 1)];
    const from = y * (rowBytes + 1) + 1;
    const to = y * rowBytes;
    for (let i = 0; i < rowBytes; i++) {
      const left = i >= colors ? out[to + i - colors] : 0;
      const up = y > 0 ? out[to + i - rowBytes] : 0;
      const upLeft = y > 0 && i >= colors ? out[to + i - rowBytes - colors] : 0;
      let predicted = 0;
      if (type === 1) predicted = left;
      else if (type === 2) predicted = up;
      else if (type === 3) predicted = (left + up) >> 1;
      else if (type === 4) {
        const p = left + up - upLeft;
        const a = Math.abs(p - left);
        const b = Math.abs(p - up);
        const c = Math.abs(p - upLeft);
        predicted = a <= b && a <= c ? left : b <= c ? up : upLeft;
      } else if (type !== 0) throw new Error(`行の予測の種類 ${type} は扱えない`);
      out[to + i] = (data[from + i] + predicted) & 0xff;
    }
  }
  return out;
}

/**
 * PDFの画像データを、ブラウザの画像形式（RGBA、1成分8ビット）に変換する。
 * @param {Uint8Array} data 展開済みのデータ
 * @param {{ width: number, height: number, kind: 'gray' | 'rgb' | 'indexed', bits?: number,
 *   palette?: Uint8Array, paletteColors?: 1 | 3 }} image
 *   bits は1画素のビット数（indexed のとき1、2、4、8）。palette は色の表で、1色が paletteColors バイト。
 */
export function toRgba(data, { width, height, kind, bits = 8, palette, paletteColors = 3 }) {
  const rowBytes = kind === 'rgb' ? width * 3 : kind === 'gray' ? width : Math.ceil((width * bits) / 8);
  if (data.length < rowBytes * height) throw new Error('画像データが幅と高さに対して短い');
  const out = new Uint8ClampedArray(width * height * 4);
  let o = 0;
  for (let y = 0; y < height; y++) {
    const row = y * rowBytes;
    for (let x = 0; x < width; x++, o += 4) {
      if (kind === 'rgb') {
        out[o] = data[row + x * 3];
        out[o + 1] = data[row + x * 3 + 1];
        out[o + 2] = data[row + x * 3 + 2];
      } else if (kind === 'gray') {
        out[o] = out[o + 1] = out[o + 2] = data[row + x];
      } else {
        const bit = x * bits;
        const index = (data[row + (bit >> 3)] >> (8 - bits - (bit & 7))) & ((1 << bits) - 1);
        const p = index * paletteColors;
        out[o] = palette[p] ?? 0;
        out[o + 1] = palette[paletteColors === 3 ? p + 1 : p] ?? 0;
        out[o + 2] = palette[paletteColors === 3 ? p + 2 : p] ?? 0;
      }
      out[o + 3] = 255;
    }
  }
  return out;
}

/**
 * 縮小後の画素数を決める。画像がページいっぱいに置かれたと仮定して解像度を求め、上限を超える分だけ縮める。
 * ページより小さく置かれた画像は、実際の解像度が仮定より高いため、上限より細かいまま残る。
 * @param {number} width 画像の幅（画素）
 * @param {number} height 画像の高さ（画素）
 * @param {{ width: number, height: number }} page ページの大きさ（インチ）
 * @param {number} dpi 解像度の上限
 */
export function targetSize(width, height, page, dpi) {
  const current = Math.max(width / page.width, height / page.height);
  const scale = dpi / current;
  // 縮小が1割に満たない場合は画素数を変えない。ぼけるだけで、容量がほとんど減らないため。
  if (!(scale < 0.9)) return { width, height, dpi: current, resized: false };
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    dpi: current,
    resized: true,
  };
}
