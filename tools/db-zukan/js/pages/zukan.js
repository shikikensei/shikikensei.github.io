/** 「図鑑」のページ。 */
import { db } from '../data.js';
import { KINDS } from '../kinds.js';
import { sampleOf } from '../shapes.js';
import { h, view } from '../dom.js';

const items = (values) => h('ul', {}, values.map((value) => h('li', { text: value })));

export function setupZukanPage() {
  view('kinds').replaceChildren(
    ...KINDS.map((kind) =>
      h(
        'article',
        { class: 'panel card' },
        h('h3', {}, kind.name, h('span', { text: kind.term })),
        h('p', { text: kind.shape }),
        h('h4', { text: 'レンタル店の記録を持った形' }),
        h('pre', { class: 'code sample', text: sampleOf(db, kind.id) }),
        h('h4', { text: '得意なこと' }),
        items(kind.good),
        h('h4', { text: '苦手なこと' }),
        items(kind.bad),
        h('h4', { text: '向いている用途' }),
        h('p', { text: kind.uses.join('、') }),
        h('h4', { text: '代表的な製品' }),
        h('p', { text: kind.products.join('、') }),
        h('p', { class: 'note', text: kind.since }),
      ),
    ),
  );
}
