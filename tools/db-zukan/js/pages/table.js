/** 「1 表で持つ」のページ。 */
import { db, gear, members, rentals } from '../data.js';
import { addressCopies, toLedger } from '../shapes.js';
import { ask, QUESTIONS, receiveRental } from '../operations.js';
import { all, h, one, options, out, press, table, view } from '../dom.js';

const yen = { numeric: true };

export function setupTablePage() {
  setupAddress();
  setupQuestion();
  setupTransaction();
}

function setupAddress() {
  const select = one('#mover');
  options(select, members.filter((member) => addressCopies(db, member.id).ledger > 0).map((member) => [member.id, `${member.name}さん`]));

  const render = () => {
    const memberId = Number(select.value);
    const member = members.find((entry) => entry.id === memberId);
    const copies = addressCopies(db, memberId);
    out('moveResult').textContent =
      `${member.name}さんの住所を書き直す場所は、1枚の表では${copies.ledger}か所、3枚に分けた表では${copies.tables}か所です。`;
    view('ledger').replaceChildren(
      table({
        caption: '貸出の台帳',
        columns: [
          { key: 'date', label: '日付', date: true },
          { key: 'member', label: '会員' },
          { key: 'address', label: '住所' },
          { key: 'gear', label: '用品' },
          { key: 'nights', label: '泊数', ...yen },
          { key: 'fee', label: '料金', ...yen },
        ],
        rows: toLedger(db),
        mark: (row, key) => (row.memberId === memberId && key === 'address' ? 'hit' : undefined),
      }),
    );
    view('members').replaceChildren(
      table({
        caption: '会員',
        columns: [
          { key: 'id', label: '番号', ...yen },
          { key: 'name', label: '名前' },
          { key: 'address', label: '住所' },
        ],
        rows: members,
        mark: (row, key) => (row.id === memberId && key === 'address' ? 'hit' : undefined),
      }),
    );
  };

  view('gear').replaceChildren(
    table({
      caption: '用品',
      columns: [
        { key: 'id', label: '番号', ...yen },
        { key: 'name', label: '品名' },
        { key: 'price', label: '1泊の料金', ...yen },
      ],
      rows: gear,
    }),
  );
  view('rentals').replaceChildren(
    table({
      caption: '貸出',
      columns: [
        { key: 'id', label: '番号', ...yen },
        { key: 'date', label: '日付', date: true },
        { key: 'memberId', label: '会員番号', ...yen },
        { key: 'gearId', label: '用品番号', ...yen },
        { key: 'nights', label: '泊数', ...yen },
        { key: 'fee', label: '料金', ...yen },
      ],
      rows: rentals,
    }),
  );
  select.addEventListener('change', render);
  render();
}

function setupQuestion() {
  const select = one('#question');
  options(select, QUESTIONS.map(({ id, label }) => [id, label]));
  const render = () => {
    const answer = ask(db, select.value);
    out('sql').textContent = answer.sql;
    out('steps').replaceChildren(...answer.steps.map((step) => h('li', { text: step })));
    view('answer').replaceChildren(table({ caption: QUESTIONS.find(({ id }) => id === select.value).label, columns: answer.columns, rows: answer.rows }));
  };
  select.addEventListener('change', render);
  render();
}

function setupTransaction() {
  const tent = gear.find((item) => item.name === 'テント');
  const initial = { stock: tent.stock, lent: 0 };
  const modes = all('[data-atomic]');
  let atomic = false;

  const show = (state, log, message, isBad) => {
    out('owned').textContent = `${tent.stock}`;
    out('stock').textContent = `${state.stock}`;
    out('lent').textContent = `${state.lent}`;
    out('log').replaceChildren(...log.map((line) => h('li', { text: line })));
    const check = out('check');
    check.textContent = message;
    check.classList.toggle('bad', isBad);
  };
  const reset = () => show(initial, ['まだ何も実行していません'], '在庫と貸出中の合計が、店が持っている数と一致しています。', false);

  for (const button of modes) {
    button.addEventListener('click', () => {
      atomic = button.dataset.atomic === 'true';
      press(modes, (mode) => (mode.dataset.atomic === 'true') === atomic);
      reset();
    });
  }
  for (const button of all('[data-run]')) {
    button.addEventListener('click', () => {
      if (button.dataset.run === 'reset') return reset();
      const result = receiveRental(initial, { atomic, interrupted: button.dataset.run === 'interrupt' });
      const lost = result.owned - result.stock - result.lent;
      show(
        result,
        result.log,
        result.consistent
          ? '在庫と貸出中の合計が、店が持っている数と一致しています。'
          : `在庫と貸出中の合計が、店が持っている数より${lost}少なくなりました。テント${lost}つの行方が、記録から分からなくなっています。`,
        !result.consistent,
      );
    });
  }
  press(modes, (mode) => (mode.dataset.atomic === 'true') === atomic);
  reset();
}
