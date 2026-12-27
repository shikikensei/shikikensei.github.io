/** SVG の要素を作る補助と、表示サイズの監視。 */
const NS = 'http://www.w3.org/2000/svg';

/** parent の末尾に要素を加えて返す。 */
export function add(parent, name, attributes = {}, text = '') {
  const node = document.createElementNS(NS, name);
  set(node, attributes);
  if (text) node.textContent = text;
  parent.append(node);
  return node;
}

export function set(node, attributes) {
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
}

export const show = (node, visible) => node.setAttribute('display', visible ? 'inline' : 'none');

/** 折れ線の path の d 属性。座標は 0.1px 単位に丸める。 */
export const polyline = (points) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;

/** viewBox の 1 単位を画面の 1px に合わせ、大きさが変わるたびに onResize(幅, 高さ) を呼ぶ。 */
export function trackSize(svg, onResize) {
  new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (width === 0 || height === 0) return;
    set(svg, { viewBox: `0 0 ${width} ${height}` });
    onResize(width, height);
  }).observe(svg);
}

/** 目盛りの値。範囲が狭いときは 0.5、広いときは 1 の間隔にする。 */
export function ticksFor(range) {
  const interval = range > 1.5 ? 1 : 0.5;
  const count = Math.floor(range / interval);
  return Array.from({ length: 2 * count + 1 }, (_, index) => (index - count) * interval);
}
