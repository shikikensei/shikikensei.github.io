/** 「2 表に収まらない記録」のページ。 */
import { companions, db, gear, members } from '../data.js';
import { addressCopies, toGearDocument, toKeyValue, toRentalDocuments, toWideGearTable } from '../shapes.js';
import { getByKey, reach, scanValues } from '../operations.js';
import { all, h, one, options, out, press, s, shortDate, table, view } from '../dom.js';

export function setupBeyondPage() {
  setupCatalog();
  setupRentalDocument();
  setupKeyValue();
  setupGraph();
}

const json = (value) => JSON.stringify(value, null, 2);

function setupCatalog() {
  const buttons = all('[data-catalog]');
  const wide = toWideGearTable(gear);
  const render = (mode) => {
    press(buttons, (button) => button.dataset.catalog === mode);
    if (mode === 'wide') {
      out('catalogResult').textContent =
        `項目の列は${wide.columns.length}本になり、${wide.cells}個の欄のうち${wide.blanks}個が空欄です。`;
      view('catalog').replaceChildren(
        table({
          caption: '用品の項目を1枚の表に入れた場合',
          columns: [{ key: '品名', label: '品名' }, ...wide.columns.map((column) => ({ key: column, label: column }))],
          rows: wide.rows,
        }),
      );
    } else {
      out('catalogResult').textContent = `文書は${gear.length}件です。それぞれが、自分の持つ項目だけを書いています。空欄はありません。`;
      view('catalog').replaceChildren(
        h('div', { class: 'documents' }, gear.map((item) => h('pre', { class: 'code', text: json(toGearDocument(item)) }))),
      );
    }
  };
  for (const button of buttons) button.addEventListener('click', () => render(button.dataset.catalog));
  render('wide');
}

function setupRentalDocument() {
  const select = one('#document');
  const documents = toRentalDocuments(db);
  options(select, documents.map((document, index) => [index, `${document.貸出番号}番（${shortDate(document.日付)}、${document.会員.名前}さん）`]));
  const render = () => {
    const document = documents[Number(select.value)];
    out('document').textContent = json(document);
    const member = members.find((entry) => entry.name === document.会員.名前);
    const copies = addressCopies(db, member.id).documents;
    out('documentResult').textContent =
      copies > 1
        ? `${member.name}さんの住所は、${copies}件の文書に入っています。引っ越したときは、${copies}件を全部書き直します。`
        : `${member.name}さんの住所が入っている文書は、この1件です。`;
  };
  select.addEventListener('change', render);
  render();
}

function setupKeyValue() {
  const entries = toKeyValue(db);
  view('keyvalue').replaceChildren(
    table({
      caption: '名前と値の組',
      columns: [
        { key: 'key', label: '名前（キー）' },
        { key: 'value', label: '値（バリュー）', wrap: true },
      ],
      rows: entries.map(([key, value]) => ({ key, value })),
    }),
  );
  const key = one('#key');
  options(key, entries.map(([name]) => [name, name]));
  const renderKey = () => {
    const { value, lookups } = getByKey(entries, key.value);
    out('keyResult').textContent = `値は「${value}」です。調べた組は${lookups}個です。`;
  };
  key.addEventListener('change', renderKey);
  renderKey();

  const word = one('#word');
  options(word, ['テント', '寝袋', 'ランタン'].map((name) => [name, `値に「${name}」を含む組`]));
  const renderWord = () => {
    const { keys, lookups } = scanValues(entries, word.value);
    out('scanResult').textContent = `${keys.length}個見つかりました（${keys.join('、')}）。調べた組は${lookups}個で、全部です。`;
  };
  word.addEventListener('change', renderWord);
  renderWord();
}

/** 図の中の会員の位置。 */
const POSITIONS = { 1: [44, 115], 2: [118, 52], 3: [118, 178], 4: [198, 52], 5: [198, 178], 6: [278, 52], 7: [278, 178], 8: [326, 115] };

function setupGraph() {
  const svg = one('#graph');
  const select = one('#origin');
  const buttons = all('[data-hops]');
  options(select, members.map((member) => [member.id, `${member.name}さん`]));
  let hops = 2;

  const lines = companions.map(([a, b]) => {
    const [x1, y1] = POSITIONS[a];
    const [x2, y2] = POSITIONS[b];
    return { a, b, node: s('line', { x1, y1, x2, y2 }) };
  });
  const points = members.map((member) => {
    const [x, y] = POSITIONS[member.id];
    const node = s('g', {}, s('circle', { cx: x, cy: y, r: 9 }), s('text', { x, y: y < 115 ? y - 16 : y + 27, 'text-anchor': 'middle', text: member.name }));
    return { id: member.id, node };
  });
  svg.append(...lines.map((line) => line.node), ...points.map((point) => point.node));

  const render = () => {
    const start = Number(select.value);
    const distance = reach(companions, start, hops);
    press(buttons, (button) => Number(button.dataset.hops) === hops);
    for (const { a, b, node } of lines) {
      const used = distance.has(a) && distance.has(b) && Math.abs(distance.get(a) - distance.get(b)) === 1;
      node.setAttribute('class', used ? 'link used' : 'link');
    }
    for (const { id, node } of points) {
      node.setAttribute('class', id === start ? 'point start' : distance.has(id) ? 'point reached' : 'point');
    }
    const name = (id) => members.find((member) => member.id === id).name;
    const parts = [];
    for (let step = 1; step <= hops; step += 1) {
      const names = [...distance].filter(([, value]) => value === step).map(([id]) => `${name(id)}さん`);
      parts.push(`${step}段目は${names.length > 0 ? names.join('、') : 'いません'}`);
    }
    out('graphResult').textContent =
      `${name(start)}さんから${hops}段以内でつながる会員は${distance.size - 1}人です。${parts.join('。')}。表で同じことを調べると、同行の表の突き合わせが${hops}回になります。`;
  };
  select.addEventListener('change', render);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      hops = Number(button.dataset.hops);
      render();
    });
  }
  render();
}
