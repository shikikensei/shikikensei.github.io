/** 時間波形の描画。現在時刻が中央を過ぎると、波形の側を動かす。 */
import { TAU, periodOf, phaseAt, toIQ } from './model.js';
import { add, polyline, set, show, ticksFor, trackSize } from './svg.js';
import { fixed, short } from './format.js';

/** 横軸に表示する時間 [s]。 */
const SPAN = 2;
const MARGIN = { left: 38, right: 12, top: 26, bottom: 36 };

/** 表示範囲の左端の時刻。 */
export const windowStart = (time) => Math.max(0, time - SPAN / 2);

/**
 * @param {SVGSVGElement} svg
 * @param {{ onSeek: (time: number) => void }} handlers
 */
export function createWaveform(svg, { onSeek }) {
  let size = null;
  let view = null;
  let visibleParts = 'both';

  const grid = add(svg, 'g', { class: 'grid' });
  const plot = add(svg, 'g');
  const mirrorI = add(plot, 'path', { class: 'wave mirror i' });
  const mirrorQ = add(plot, 'path', { class: 'wave mirror q' });
  const waveI = add(plot, 'path', { class: 'wave i' });
  const waveQ = add(plot, 'path', { class: 'wave q' });
  const future = add(svg, 'rect', { class: 'future' });
  const reference = add(svg, 'g', { class: 'reference' });
  const referenceLine = add(reference, 'line');
  const referenceLabel = add(reference, 'text', { class: 'tick', 'text-anchor': 'middle' }, 't₀');
  const now = add(svg, 'line', { class: 'now' });
  const nowLabel = add(svg, 'text', { class: 'label', 'text-anchor': 'middle' });
  const period = add(svg, 'g', { class: 'period' });
  const periodLine = add(period, 'path');
  const periodLabel = add(period, 'text', { class: 'tick', 'text-anchor': 'middle' });
  const dots = {
    mirrorI: add(svg, 'circle', { class: 'dot mirror i', r: 7 }),
    mirrorQ: add(svg, 'circle', { class: 'dot mirror q', r: 7 }),
    i: add(svg, 'circle', { class: 'dot i', r: 5 }),
    q: add(svg, 'circle', { class: 'dot q', r: 5 }),
  };

  function geometry() {
    const start = windowStart(view.time);
    const right = size.width - MARGIN.right;
    const bottom = size.height - MARGIN.bottom;
    const middle = (MARGIN.top + bottom) / 2;
    const scale = (bottom - MARGIN.top) / 2 / view.plotRange;
    const perSecond = (right - MARGIN.left) / SPAN;
    return {
      start,
      right,
      bottom,
      perSecond,
      x: (time) => MARGIN.left + (time - start) * perSecond,
      y: (value) => middle - value * scale,
      time: (x) => start + (x - MARGIN.left) / perSecond,
    };
  }

  function drawGrid(g) {
    grid.replaceChildren();
    for (const value of ticksFor(view.plotRange)) {
      const y = g.y(value);
      add(grid, 'line', { class: value === 0 ? 'axis' : 'grid-line', x1: MARGIN.left, x2: g.right, y1: y, y2: y });
      add(grid, 'text', { class: 'tick', x: MARGIN.left - 6, y: y + 4, 'text-anchor': 'end' }, short(value));
    }
    for (let k = Math.ceil(g.start * 4 - 1e-9); k / 4 <= g.start + SPAN + 1e-9; k += 1) {
      const x = g.x(k / 4);
      add(grid, 'line', { class: 'grid-line', x1: x, x2: x, y1: MARGIN.top, y2: g.bottom });
      if (k % 2 === 0) add(grid, 'text', { class: 'tick', x, y: g.bottom + 16, 'text-anchor': 'middle' }, short(k / 4));
    }
    add(grid, 'text', { class: 'axis-name', x: g.right, y: g.bottom + 31, 'text-anchor': 'end' }, '時間 t [s]');
    add(grid, 'text', { class: 'axis-name', x: 4, y: 14 }, '振幅');
  }

  function drawWave(g, signal, iPath, qPath) {
    const count = Math.ceil((g.right - MARGIN.left) / 1.5);
    const [iPoints, qPoints] = [[], []];
    for (let k = 0; k <= count; k += 1) {
      const time = g.start + (SPAN * k) / count;
      const { i, q } = toIQ(signal.amplitude, phaseAt(signal, time));
      iPoints.push([g.x(time), g.y(i)]);
      qPoints.push([g.x(time), g.y(q)]);
    }
    set(iPath, { d: polyline(iPoints) });
    set(qPath, { d: polyline(qPoints) });
  }

  /** 周期の寸法線。山から次の山までを示し、表示範囲に収まる山がなければ出さない。 */
  function drawPeriod(g) {
    const { signal, theta, time } = view;
    const T = periodOf(signal.frequency);
    let peak = null;
    if (T !== null && signal.amplitude > 0) {
      const target = visibleParts === 'q' ? TAU / 4 : 0;
      const anyPeak = time + (target - theta) / (TAU * signal.frequency);
      peak = anyPeak + Math.ceil((g.start - anyPeak) / T - 1e-6) * T;
    }
    const fits = peak !== null && peak + T <= g.start + SPAN + 1e-6;
    show(period, fits);
    if (!fits) return;
    const [x1, x2] = [g.x(peak), g.x(peak + T)];
    const y = g.y(signal.amplitude) - 8;
    set(periodLine, { d: `M${x1} ${y - 4}v8M${x1} ${y}H${x2}M${x2} ${y - 4}v8` });
    const wide = x2 - x1 > 70;
    set(periodLabel, { x: wide ? (x1 + x2) / 2 : x2 + 6, y: wide ? y - 5 : y + 4, 'text-anchor': wide ? 'middle' : 'start' });
    periodLabel.textContent = `T = ${short(T, 3)} s`;
  }

  function render(nextView) {
    view = nextView;
    if (!size) return;
    const g = geometry();
    const compared = view.mirror !== null;
    const [hasI, hasQ] = [visibleParts !== 'q', visibleParts !== 'i'];
    drawGrid(g);
    drawWave(g, view.signal, waveI, waveQ);
    if (compared) drawWave(g, view.mirror.signal, mirrorI, mirrorQ);

    const x = g.x(view.time);
    const points = { i: view.i, q: view.q, mirrorI: view.mirror?.i, mirrorQ: view.mirror?.q };
    for (const [name, dot] of Object.entries(dots)) {
      const value = points[name];
      show(dot, value !== undefined && (name.toLowerCase().endsWith('i') ? hasI : hasQ));
      if (value !== undefined) set(dot, { cx: x, cy: g.y(value) });
    }
    show(waveI, hasI);
    show(waveQ, hasQ);
    show(mirrorI, compared && hasI);
    show(mirrorQ, compared && hasQ);

    const height = g.bottom - MARGIN.top;
    set(future, { x, y: MARGIN.top, width: Math.max(0, g.right - x), height });
    set(now, { x1: x, x2: x, y1: MARGIN.top - 4, y2: g.bottom });
    set(nowLabel, { x: Math.min(Math.max(x, 74), g.right - 36), y: 15 });
    nowLabel.textContent = view.mode === 'input' ? '' : `t = ${fixed(view.time, 3)} s`;

    const referenceVisible = view.mode === 'signal' && view.refTime > g.start && view.refTime !== view.time;
    show(reference, referenceVisible);
    if (referenceVisible) {
      const rx = g.x(view.refTime);
      set(referenceLine, { x1: rx, x2: rx, y1: MARGIN.top, y2: g.bottom });
      set(referenceLabel, { x: rx, y: g.bottom - 5 });
    }
    drawPeriod(g);
  }

  svg.addEventListener('click', (event) => {
    if (view.mode === 'input') return;
    const g = geometry();
    const time = g.time(event.clientX - svg.getBoundingClientRect().left);
    if (time >= g.start && time <= g.start + SPAN) onSeek(time);
  });

  trackSize(svg, (width, height) => {
    size = { width, height };
    if (view) render(view);
  });
  return {
    render,
    /** @param {'both' | 'i' | 'q'} parts */
    setVisibleParts(parts) {
      visibleParts = parts;
      if (view) render(view);
    },
  };
}
