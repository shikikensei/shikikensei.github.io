/** SVG の部品。描画は毎フレーム呼ばれるため、値が変わった属性だけを書き換える。 */
const SVG = 'http://www.w3.org/2000/svg';
export const VIEW = { width: 360, height: 420 };

export function node(parent, tag, attributes = {}, text) {
  const element = document.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  if (text !== undefined) element.textContent = text;
  parent.append(element);
  return element;
}

function writer(element) {
  const last = {};
  return (key, value) => {
    if (last[key] === value) return;
    last[key] = value;
    if (key === 'text') element.textContent = value;
    else element.setAttribute(key, value);
  };
}

const fix = (value) => Math.round(value * 100) / 100;

/** 位置と濃さを動かせるまとまり。 */
export function group(parent) {
  const element = node(parent, 'g');
  const set = writer(element);
  const api = {
    element,
    at: (x, y) => (set('transform', `translate(${fix(x)} ${fix(y)})`), api),
    alpha: (value) => (set('opacity', fix(value)), api),
  };
  return api;
}

/**
 * 文字の入った札。state は色の意味（plain、on、read、log、bad、good、ghost、frame）で、CSS が色を決める。
 * x と y は左上の位置。
 */
export function tile(parent, { x = 0, y = 0, w, h, text = '', state = 'plain', size = 14, r = 4, align = 'middle' }) {
  const api = group(parent);
  const { element } = api;
  const set = writer(element);
  set('class', 'tile');
  node(element, 'rect', { width: w, height: h, rx: r });
  const label = node(element, 'text', {
    x: align === 'middle' ? w / 2 : 10,
    y: h / 2,
    dy: '.35em',
    'text-anchor': align,
    'font-size': size,
  });
  const setText = writer(label);
  Object.assign(api, {
    w,
    h,
    x,
    y,
    text: (value) => (setText('text', String(value)), api),
    state: (value) => (set('data-state', value), api),
  });
  return api.at(x, y).text(text).state(state);
}

/** 枠のない文字。halo は、線と重なっても読めるように縁を付ける指定。 */
export function label(parent, { x, y, text = '', size = 14, anchor = 'middle', tone = 'ink', halo = false }) {
  const element = node(parent, 'text', { x, y, 'font-size': size, 'text-anchor': anchor });
  if (halo) element.setAttribute('data-halo', '');
  const set = writer(element);
  const api = {
    text: (value) => (set('text', String(value)), api),
    tone: (value) => (set('class', `tone-${value}`), api),
    at: (left, top) => (set('x', fix(left)), set('y', fix(top)), api),
    alpha: (value) => (set('opacity', fix(value)), api),
  };
  return api.text(text).tone(tone);
}

/** 線。draw(p) で、始点から p の割合だけ引く。 */
export function wire(parent, d, state = 'plain') {
  const element = node(parent, 'path', { d, pathLength: 1, class: 'wire' });
  const set = writer(element);
  const api = {
    draw: (p) => (set('stroke-dasharray', `${fix(p)} 2`), set('opacity', p > 0 ? 1 : 0), api),
    dashed: () => (set('stroke-dasharray', '.05 .035'), set('opacity', 1), api),
    state: (value) => (set('data-state', value), api),
    path: (value) => (set('d', value), api),
  };
  return api.state(state).draw(1);
}
