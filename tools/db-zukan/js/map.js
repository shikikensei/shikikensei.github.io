/**
 * 「意味の近さ」の図の配置。DOM には触れない。
 * 座標の単位は SVG の viewBox（幅 360、高さ 300）。文字の幅は、全角1文字を文字の大きさと同じ幅として見積もる。
 */
export const MAP = { width: 360, height: 300, margin: 26, font: 13, point: 6, mark: 8 };

/** 0〜1 の座標を図の座標に変える。上端は用品の文字を置くために空ける。 */
export function place([x, y]) {
  const { width, height, margin } = MAP;
  return [margin + x * (width - 2 * margin), height - margin - y * (height - 2 * margin - 8)];
}

const box = (left, top, right, bottom) => ({ left, top, right, bottom });
export const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** 文字が占める範囲。x は中央、y は文字の下端（ベースライン）。 */
function textBox(text, x, y) {
  const half = (text.length * MAP.font) / 2;
  return box(x - half, y - MAP.font, x + half, y + 3);
}

/** 用品の点と品名の位置。品名は点の上に置く。 */
export function itemLayout(item) {
  const [x, y] = place(item.pos);
  const label = { x, y: y - 11 };
  const reach = MAP.point + 1;
  return { x, y, label, boxes: [box(x - reach, y - reach, x + reach, y + reach), textBox(item.name, label.x, label.y)] };
}

/**
 * 質問の印と「質問」の文字の位置。文字は、用品の点と品名に重ならない向きに置く。
 * 候補は下、上、右、左の順に調べ、どの向きも重なる場合は下に置く。
 */
export function queryLayout(pos, items, text = '質問') {
  const [x, y] = place(pos);
  const obstacles = items.flatMap((item) => itemLayout(item).boxes);
  const half = (text.length * MAP.font) / 2;
  const candidates = [
    { x, y: y + 22 },
    { x, y: y - 13 },
    { x: x + 12 + half, y: y + 5 },
    { x: x - 12 - half, y: y + 5 },
  ];
  const isFree = (candidate) => {
    const area = textBox(text, candidate.x, candidate.y);
    return area.left >= 0 && area.right <= MAP.width && area.top >= 0 && area.bottom <= MAP.height && !obstacles.some((other) => overlaps(area, other));
  };
  const label = candidates.find(isFree) ?? candidates[0];
  const reach = MAP.mark;
  return { x, y, label, boxes: [box(x - reach, y - reach, x + reach, y + reach), textBox(text, label.x, label.y)] };
}
