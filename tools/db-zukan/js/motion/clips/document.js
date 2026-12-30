import { db } from '../../data.js';
import { addressCopies, toGearDocument, toRentalDocuments } from '../../shapes.js';
import { group, label, tile } from '../draw.js';
import { mix, ramp } from '../timeline.js';

const [rental] = db.rentals;
const member = db.members.find(({ id }) => id === rental.memberId);
const item = db.gear.find(({ id }) => id === rental.gearId);
const documents = toRentalDocuments(db);
const [whole] = documents;
const same = documents.filter((entry) => entry.会員.名前 === member.name);
const copies = addressCopies(db, member.id);
const MOVED = '南町3-1';
const catalog = ['テント', 'ランタン', '断熱マット'].map((name) => toGearDocument(db.gear.find((entry) => entry.name === name)));

export default {
  id: 'document',
  title: '1件を丸ごと持つ',
  term: 'ドキュメント型',
  steps: [
    { name: '3枚の表から集める', sec: 8, text: '表を分けて持つと、貸出1件の内容を知るには、貸出、会員、用品の3枚の表を読んで、番号で突き合わせます。' },
    { name: '1つの文書に入れる', sec: 7, text: 'ドキュメント型は、貸出1件に必要な情報を1つの文書に入れておきます。読む場所は1か所で、突き合わせは要りません。' },
    { name: '文書ごとに違う項目', sec: 7, text: '項目は文書ごとに変えられます。テントには定員、ランタンには明るさだけを書き、空欄を作らずに済みます。' },
    { name: '住所が変わったとき', sec: 10, text: `${member.name}さんが引っ越すと、住所を入れた${copies.documents}つの文書を全部直します。表を分けて持つ場合は、会員の表の${copies.tables}か所です。` },
  ],
  notes: [
    '会員の情報を別の文書に分け、番号で参照する持ち方もできます。その場合は、取り出すときに突き合わせが必要になります。',
  ],
  build(svg) {
    const first = group(svg);
    const tables = [
      { title: '貸出の表', values: [`会員${member.id}番、用品${item.id}番`, `料金 ${whole.料金.toLocaleString('ja-JP')}円`] },
      { title: '会員の表', values: [`${member.id}番 ${member.name}`, member.address] },
      { title: '用品の表', values: [`${item.id}番 ${item.name}`, `定員 ${item.specs.定員}`] },
    ].map(({ title, values }, i) => {
      const y = 40 + i * 96;
      label(first.element, { x: 14, y: y - 7, text: title, size: 13, anchor: 'start', tone: 'muted' });
      const frame = tile(first.element, { x: 14, y, w: 150, h: 60 });
      values.forEach((text, k) => label(first.element, { x: 24, y: y + 25 + k * 22, text, anchor: 'start' }));
      return frame;
    });
    const page = tile(first.element, { x: 196, y: 40, w: 150, h: 252, state: 'frame', r: 8 });
    const pageName = label(first.element, { x: 196, y: 33, size: 13, anchor: 'start', tone: 'muted' });
    /* 文書の項目。from は、値を持っている表の番号。 */
    const fields = [
      ['会員', member.name, 1],
      ['住所', member.address, 1],
      ['用品', item.name, 2],
      ['定員', item.specs.定員, 2],
      ['料金', `${whole.料金.toLocaleString('ja-JP')}円`, 0],
    ].map(([name, value, from], i) => ({ from, y: 52 + i * 47, tile: tile(first.element, { w: 134, h: 38, text: `${name}　${value}`, state: 'log' }) }));
    const reads = tile(first.element, { x: 14, y: 336, w: 332, h: 40, size: 16 });

    const second = group(svg);
    const cards = catalog.map((entry, i) => {
      const card = group(second.element);
      const lines = Object.entries(entry);
      tile(card.element, { x: 14, y: 14 + i * 128, w: 332, h: 116, state: 'log-line', r: 8 });
      label(card.element, { x: 28, y: 42 + i * 128, text: lines[0][1], size: 17, anchor: 'start' });
      lines.slice(1).forEach(([name, value], k) =>
        label(card.element, { x: 28 + (k % 2) * 160, y: 74 + i * 128 + Math.floor(k / 2) * 28, text: `${name}　${typeof value === 'number' ? `${value.toLocaleString('ja-JP')}円` : value}`, anchor: 'start' }));
      return card;
    });

    const third = group(svg);
    label(third.element, { x: 14, y: 24, text: '貸出の文書', size: 13, anchor: 'start', tone: 'muted' });
    const papers = same.map((entry, i) => {
      const x = 14 + (i % 2) * 170;
      const y = 34 + Math.floor(i / 2) * 112;
      const frame = tile(third.element, { x, y, w: 162, h: 102, r: 8 });
      label(third.element, { x: x + 12, y: y + 27, text: `貸出${entry.貸出番号}番　${entry.用品.品名}`, anchor: 'start' });
      label(third.element, { x: x + 12, y: y + 51, text: `会員　${member.name}`, anchor: 'start' });
      const address = tile(third.element, { x: x + 7, y: y + 62, w: 148, h: 31 });
      return { frame, address };
    });
    label(third.element, { x: 14, y: 282, text: '表を分けて持つ場合の、会員の表', size: 13, anchor: 'start', tone: 'muted' });
    tile(third.element, { x: 14, y: 292, w: 332, h: 44, state: 'plain', r: 8 });
    label(third.element, { x: 26, y: 319, text: `${member.id}番　${member.name}`, anchor: 'start' });
    const row = tile(third.element, { x: 191, y: 298, w: 148, h: 32 });
    const count = tile(third.element, { x: 14, y: 356, w: 332, h: 40, size: 16 });

    return (at) => {
      const [collect, pack, vary, move] = [0, 1, 2, 3].map(at);
      first.alpha(1 - ramp(vary, 0, 0.4));
      second.alpha(ramp(vary, 0.3, 0.7) * (1 - ramp(move, 0, 0.4)));
      third.alpha(ramp(move, 0.3, 0.7));

      const reading = Math.floor((collect - 1) / 1.7);
      const packed = pack >= 0;
      tables.forEach((frame, i) => frame.state(packed ? 'plain' : i === reading ? 'on-line' : i < reading ? 'good-line' : 'plain'));
      fields.forEach(({ tile: field, from, y }, i) => {
        const start = 1.3 + from * 1.7 + (i % 2) * 0.3;
        const p = ramp(collect, start, start + 0.8);
        field.alpha(p > 0 ? 1 : 0).at(mix(22, 204, p), mix(50 + from * 96, y, p)).state(packed && pack > 1 ? 'log' : 'on');
      });
      pageName.text(packed ? '貸出の文書' : '取り出した内容');
      page.state(packed && pack > 1 ? 'log-line' : 'frame');
      const done = Math.max(0, Math.min(tables.length, reading + 1));
      reads.text(packed && pack > 1 ? '読む場所　1か所' : `読んだ表　${collect < 1 ? 0 : done}枚`).state(packed && pack > 1 ? 'good' : 'bare');

      cards.forEach((card, i) => card.alpha(ramp(vary, 0.1 + i * 1.2, 0.5 + i * 1.2)));

      const fixed = Math.max(0, Math.min(papers.length, Math.floor((move - 2.4) / 1.1) + 1));
      papers.forEach(({ frame, address }, i) => {
        const changed = move > 0 && i < fixed;
        address.text(changed ? MOVED : member.address).state(changed ? 'good' : 'on');
        frame.state(move > 2.4 && i === fixed - 1 && fixed < papers.length ? 'on-line' : 'plain');
      });
      row.text(move > 1.4 ? MOVED : member.address).state(move > 1.4 ? 'good' : 'on');
      count.text(`直した場所　文書 ${move > 0 ? fixed : 0}か所　表 ${move > 1.4 ? copies.tables : 0}か所`).state(fixed === papers.length ? 'read' : 'bare');
    };
  },
};
