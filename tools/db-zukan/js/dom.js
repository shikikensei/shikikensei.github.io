/** 要素を作る補助。 */
const SVG = 'http://www.w3.org/2000/svg';

export const one = (selector, root = document) => root.querySelector(selector);
export const all = (selector, root = document) => [...root.querySelectorAll(selector)];
export const out = (name) => one(`[data-out="${name}"]`);
export const view = (name) => one(`[data-view="${name}"]`);

/** HTML の要素を作る。props の class と text 以外は属性にする。 */
export function h(tag, props = {}, ...children) {
  return fill(document.createElement(tag), props, children);
}

/** SVG の要素を作る。 */
export function s(tag, props = {}, ...children) {
  return fill(document.createElementNS(SVG, tag), props, children);
}

function fill(node, props, children) {
  for (const [key, value] of Object.entries(props)) {
    if (value === false || value === null || value === undefined) continue;
    if (key === 'text') node.textContent = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((child) => child !== null && child !== false));
  return node;
}

/**
 * 表を作る。横に長い表は、表の中だけを横にスクロールできる枠に入れる。
 * 列の date は日付を月と日だけで書くこと、wrap は長い値を折り返すことを表す。
 * @param {{ caption: string, rows: object[],
 *   columns: { key: string, label: string, numeric?: boolean, date?: boolean, wrap?: boolean }[],
 *   mark?: (row: object, key: string) => string | undefined }} options
 */
export function table({ caption, columns, rows, mark = () => undefined }) {
  const head = h('tr', {}, columns.map((column) => h('th', { scope: 'col', class: column.numeric && 'number', text: column.label })));
  const body = rows.map((row) =>
    h('tr', {}, columns.map((column) => {
      const value = row[column.key];
      const classes = [column.numeric && 'number', column.wrap && 'wrap', mark(row, column.key), value === undefined && 'blank'];
      const text = value === undefined ? '' : column.date ? shortDate(value) : format(value);
      return h('td', { class: classes.filter(Boolean).join(' ') || null, text });
    })),
  );
  return h('div', { class: 'scroll' }, h('table', {}, h('caption', { text: caption }), h('thead', {}, head), h('tbody', {}, body)));
}

export const format = (value) => (typeof value === 'number' ? value.toLocaleString('ja-JP') : String(value));

/** 表と図では、日付（2026-10-03）を月と日だけ（10/03）で書く。年はどの記録も同じで、幅の狭い画面に収めるため。 */
export const shortDate = (date) => date.slice(5).replace('-', '/');

/** 選択欄に選択肢を入れる。 */
export function options(select, entries) {
  select.replaceChildren(...entries.map(([value, label]) => h('option', { value, text: label })));
}

/** 選択中のボタンを aria-pressed で示す。 */
export function press(buttons, isPressed) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(isPressed(button)));
}
