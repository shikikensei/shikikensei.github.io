/** 要素を作る補助。 */
const SVG = 'http://www.w3.org/2000/svg';

export const one = (selector, root = document) => root.querySelector(selector);
export const all = (selector, root = document) => [...root.querySelectorAll(selector)];
export const out = (name) => one(`[data-out="${name}"]`);
export const view = (name) => one(`[data-view="${name}"]`);

/** HTML の要素を作る。props の text 以外は属性にする。 */
export const h = (tag, props = {}, ...children) => fill(document.createElement(tag), props, children);
/** SVG の要素を作る。 */
export const s = (tag, props = {}, ...children) => fill(document.createElementNS(SVG, tag), props, children);

function fill(node, props, children) {
  for (const [key, value] of Object.entries(props)) {
    if (value === false || value === null || value === undefined) continue;
    if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter(Boolean));
  return node;
}

/** 選択欄に選択肢を入れる。 */
export function options(select, entries, selected) {
  select.replaceChildren(...entries.map(([value, label]) => h('option', { value, text: label, selected: value === selected })));
}

/** 並んだボタンから1つを選ぶ操作。選んだ値を onPick に渡し、現在の値を返す関数を返す。 */
export function segments(name, initial, onPick) {
  const buttons = all(`[data-${name}]`);
  let value = initial;
  const show = () => {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.getAttribute(`data-${name}`) === value));
  };
  for (const button of buttons) {
    button.addEventListener('click', () => {
      value = button.getAttribute(`data-${name}`);
      show();
      onPick(value);
    });
  }
  show();
  return () => value;
}
