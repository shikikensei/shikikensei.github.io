/** 複素平面の描画と、ベクトル先端のドラッグ。 */
import { TAU, directionOf, normalizeAngle } from './model.js';
import { add, polyline, set, show, ticksFor, trackSize } from './svg.js';
import { degrees, fixed, short, wrappedDegrees } from './format.js';

const ARC_RADIUS = 34;
/** 残像の長さ [s]（信号の時刻）と、1 周を超えて重ならないための上限の角度。 */
const TRAIL_TIME = 0.25;
const TRAIL_MAX_ANGLE = TAU * 0.75;
const TRAIL_PARTS = 16;

/**
 * @param {SVGSVGElement} svg
 * @param {{ onDrag: (point: { i: number, q: number }) => void, onTurn: (radians: number) => void }} handlers
 */
export function createPlane(svg, { onDrag, onTurn }) {
  let size = null;
  let gridKey = '';
  let view = null;

  const grid = add(svg, 'g', { class: 'grid' });
  const iName = add(svg, 'text', { class: 'axis-name', 'text-anchor': 'end' }, 'I（実部）');
  const mirror = createPhasor(svg, 'mirror');
  const main = createPhasor(svg, 'main');
  const angleText = add(svg, 'text', { class: 'label z angle-text', x: 32, y: 18 });
  const handle = add(svg, 'circle', {
    class: 'handle',
    r: 26,
    tabindex: 0,
    role: 'slider',
    'aria-label': 'ベクトルの位相',
    'aria-valuemin': 0,
    'aria-valuemax': 360,
  });

  const geometry = () => {
    const [cx, cy] = [size.width / 2, size.height / 2];
    const scale = Math.min(cx, cy) / view.plotRange;
    return { cx, cy, scale, x: (i) => cx + i * scale, y: (q) => cy - q * scale };
  };

  function drawGrid(g) {
    const key = [size.width, size.height, view.plotRange].join();
    if (key === gridKey) return;
    gridKey = key;
    grid.replaceChildren();
    const { width, height } = size;
    for (const value of ticksFor(view.plotRange)) {
      const kind = value === 0 ? 'axis' : 'grid-line';
      add(grid, 'line', { class: kind, x1: g.x(value), x2: g.x(value), y1: 0, y2: height });
      add(grid, 'line', { class: kind, x1: 0, x2: width, y1: g.y(value), y2: g.y(value) });
      if (value === 0) continue;
      add(grid, 'text', { class: 'tick', x: g.x(value), y: height - 6, 'text-anchor': 'middle' }, short(value));
      add(grid, 'text', { class: 'tick', x: 6, y: g.y(value) + 4 }, short(value));
    }
    add(grid, 'text', { class: 'axis-name', x: g.cx + 8, y: 16 }, 'Q（虚部）');
  }

  function render(nextView) {
    view = nextView;
    if (!size) return;
    const g = geometry();
    drawGrid(g);
    const compared = view.mirror !== null;
    const sameI = compared && Math.abs(view.i - view.mirror.i) < 1e-6;
    main.render(g, view, view, { mark: compared ? '₊' : '', iName: sameI ? 'I₊ = I₋' : compared ? 'I₊' : 'I' });
    show(mirror.group, compared);
    if (compared) {
      mirror.render(g, view.mirror, view, { mark: '₋', iName: sameI ? '' : 'I₋' });
      separate(main.qLabel, mirror.qLabel);
    }
    // 軸の名前は、I の値のラベルと反対の側に置く。
    set(iName, { x: size.width - 6, y: g.cy + (view.q >= 0 ? -8 : 18) });
    show(angleText, view.amplitude > 0);
    angleText.textContent = compared
      ? `θ₊ = ${wrappedDegrees(view.theta)}  θ₋ = ${degrees(clockwise(view.mirror.theta))}`
      : `θ = ${wrappedDegrees(view.theta)}`;
    set(handle, {
      cx: g.x(view.i),
      cy: g.y(view.q),
      'aria-valuenow': Math.round((normalizeAngle(view.theta) * 360) / TAU),
      'aria-valuetext': wrappedDegrees(view.theta),
    });
  }

  handle.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    handle.setPointerCapture(event.pointerId);
    move(event);
  });
  handle.addEventListener('pointermove', (event) => {
    if (handle.hasPointerCapture(event.pointerId)) move(event);
  });
  // 先端をドラッグしている間に、画面がスクロールしないようにする。
  handle.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
  handle.addEventListener('keydown', (event) => {
    const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    onTurn((direction * (event.shiftKey ? 15 : 1) * TAU) / 360);
  });

  function move(event) {
    const box = svg.getBoundingClientRect();
    const g = geometry();
    const i = (event.clientX - box.left - g.cx) / g.scale;
    const q = (g.cy - (event.clientY - box.top)) / g.scale;
    onDrag({ i, q });
  }

  trackSize(svg, (width, height) => {
    size = { width, height };
    if (view) render(view);
  });
  return { render };
}

/** 角度を (−2π, 0] に直す。 */
const clockwise = (theta) => -normalizeAngle(-theta) + 0;

/** 1 つの信号の、円、残像、射影、位相角、ベクトル。 */
function createPhasor(svg, kind) {
  const group = add(svg, 'g', { class: `phasor ${kind}` });
  const circle = add(group, 'circle', { class: 'orbit' });
  const trail = Array.from({ length: TRAIL_PARTS }, (_, index) =>
    add(group, 'path', { class: 'trail', 'stroke-opacity': (0.6 * (index + 1)) / TRAIL_PARTS }),
  );
  const guides = add(group, 'path', { class: 'guideline' });
  const iBar = add(group, 'line', { class: 'projection i' });
  const qBar = add(group, 'line', { class: 'projection q' });
  const arc = add(group, 'path', { class: 'angle' });
  const turn = add(group, 'path', { class: 'turn' });
  const vector = add(group, 'line', { class: 'vector' });
  const head = add(group, 'path', { class: 'vector-head' });
  const tip = add(group, 'circle', { class: 'tip', r: 5 });
  const angleLabel = add(group, 'text', { class: 'label z', 'text-anchor': 'middle' });
  const iLabel = add(group, 'text', { class: 'label i' });
  const qLabel = add(group, 'text', { class: 'label q' });
  const zLabel = add(group, 'text', { class: 'label z', 'text-anchor': 'middle' });

  function render(g, { theta, i, q, signal }, { time }, { mark, iName }) {
    const { amplitude, frequency } = signal;
    const direction = directionOf(frequency);
    const [x, y] = [g.x(i), g.y(q)];
    const radius = amplitude * g.scale;
    const at = (r, angle) => [g.cx + r * Math.cos(angle), g.cy - r * Math.sin(angle)];
    const arcPoints = (r, from, to) => {
      const count = Math.max(2, Math.ceil(Math.abs(to - from) / 0.06));
      return Array.from({ length: count + 1 }, (_, k) => at(r, from + ((to - from) * k) / count));
    };
    const visible = amplitude > 0;
    const iLabelY = g.cy + (q >= 0 ? 20 : -10);
    /** θ の文字が I や Q の値と重なる場合に、上下にずらした y 座標を返す。 */
    const awayFromLabels = (labelX, labelY) => {
      const outward = labelY > g.cy ? 1 : -1;
      const onI = i >= 0 ? labelX > x - 90 && labelX < x + 10 : labelX < x + 90 && labelX > x - 10;
      if (onI && Math.abs(labelY - iLabelY) < 17) return iLabelY + outward * 17;
      const onQ = i >= 0 ? labelX < g.cx && labelX > g.cx - 75 : labelX > g.cx - 8 && labelX < g.cx + 75;
      if (onQ && Math.abs(labelY - y - 5) < 17) return y + 5 + outward * 17;
      return labelY;
    };

    set(circle, { cx: g.cx, cy: g.cy, r: radius });

    const span = Math.min(TAU * Math.abs(frequency) * Math.min(TRAIL_TIME, time), TRAIL_MAX_ANGLE);
    trail.forEach((part, k) => {
      show(part, visible && span > 0.001);
      const from = theta - direction * span * (1 - k / TRAIL_PARTS);
      set(part, { d: polyline(arcPoints(radius, from, from + (direction * span) / TRAIL_PARTS)) });
    });

    set(guides, { d: `M${x} ${y}L${x} ${g.cy}M${x} ${y}L${g.cx} ${y}` });
    set(iBar, { x1: g.cx, y1: g.cy, x2: x, y2: g.cy });
    set(qBar, { x1: g.cx, y1: g.cy, x2: g.cx, y2: y });

    // 比較中の −f 側は、角度を時計回りに測ると、+f 側との対称な関係が見える。
    const angle = kind === 'mirror' ? clockwise(theta) : normalizeAngle(theta);
    const arcRadius = Math.min(ARC_RADIUS, Math.max(radius * 0.5, 14));
    show(arc, visible);
    set(arc, { d: polyline(arcPoints(arcRadius, 0, angle)) });
    const [ax, ay] = at(arcRadius + 14, angle / 2);
    // 角度が小さいと文字がベクトルに重なるため、左上の値だけで示す。
    show(angleLabel, visible && Math.abs(angle) > 0.2);
    set(angleLabel, { x: ax, y: awayFromLabels(ax, ay + 5) });
    angleLabel.textContent = `θ${mark}`;

    show(turn, visible && direction !== 0);
    const outer = radius + 13;
    const [from, to] = [theta + (direction * 26) / outer, theta + (direction * 74) / outer];
    const end = at(outer, to);
    const back = to - (direction * 9) / outer;
    set(turn, { d: `${polyline(arcPoints(outer, from, to))}${polyline([at(outer - 5, back), end, at(outer + 5, back)])}` });

    const length = Math.min(12, radius * 0.4);
    const [bx, by] = at(radius - length, theta);
    const side = [Math.sin(theta) * length * 0.45, Math.cos(theta) * length * 0.45];
    set(vector, { x1: g.cx, y1: g.cy, x2: bx, y2: by });
    set(head, { d: `${polyline([[x, y], [bx + side[0], by + side[1]], [bx - side[0], by - side[1]]])}Z` });
    set(tip, { cx: x, cy: y });

    const [zx, zy] = at(radius + 18, theta);
    show(zLabel, visible);
    set(zLabel, { x: zx, y: zy + 5 });
    zLabel.textContent = `z${mark}`;

    show(iLabel, visible && iName !== '');
    set(iLabel, { x, y: iLabelY, 'text-anchor': i >= 0 ? 'end' : 'start' });
    iLabel.textContent = `${iName} ${fixed(i, 2)}`;
    show(qLabel, visible);
    set(qLabel, { x: g.cx + (i >= 0 ? -10 : 10), y: y + 5, 'text-anchor': i >= 0 ? 'end' : 'start' });
    qLabel.textContent = `Q${mark} ${fixed(q, 2)}`;
  }

  return { group, qLabel, render };
}

/** 縦に近い 2 つのラベルを、重ならない間隔まで離す。 */
function separate(a, b) {
  const [ya, yb] = [Number(a.getAttribute('y')), Number(b.getAttribute('y'))];
  if (Math.abs(ya - yb) >= 18) return;
  const middle = (ya + yb) / 2;
  const sign = ya > yb ? 1 : -1;
  set(a, { y: middle + 9 * sign });
  set(b, { y: middle - 9 * sign });
}
