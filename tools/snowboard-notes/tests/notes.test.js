import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS, TOPICS } from '../js/topics/index.js';
import { CHANNELS, VIDEOS, videosOf, videoUrl } from '../js/videos.js';
import { buildIndex, fold, plainText, search, sections } from '../js/search.js';
import { parseChecked, serializeChecked, VERSION } from '../js/checklist.js';
import { hashOf, parseHash } from '../js/route.js';
import { turnRadius } from '../js/turn.js';

const ID = /^[a-z][a-z0-9-]*$/;
/** 画面の枠と、トピックの末尾に足す見出しが使う id。本文では使えない。 */
const RESERVED_IDS = new Set(['view', 'side', 'q', 'ref-videos', 'ref-sources']);
const PAGE_IDS = [...TOPICS.map((topic) => topic.id), 'videos'];
/** 公開前の確認用にページを置くサービス（claude.ai の Artifact）が、# の後ろの名前として予約している語。 */
const RESERVED_PAGES = /^(settings|sidebar|customize|upgrade|downloads|comment-.*)$/;
const idsIn = (body) => [...body.matchAll(/\sid="([^"]*)"/g)].map((match) => match[1]);
const anchorsOf = (topic) => sections(topic.body).map((part) => part.anchor).filter(Boolean);

/* ターン半径 */

test('角付けが0度のとき、ターン半径はサイドカーブ半径に等しい', () => {
  assert.equal(turnRadius(8, 0), 8);
});

test('角付けが60度のとき、ターン半径はサイドカーブ半径の半分になる', () => {
  assert.ok(Math.abs(turnRadius(8, 60) - 4) < 1e-9);
});

test('角付けを深くするほど、ターン半径は小さくなる', () => {
  assert.ok(turnRadius(8, 45) < turnRadius(8, 30));
});

/* トピック */

test('トピックの id は重複せず、URL に使える文字だけでできている', () => {
  const ids = TOPICS.map((topic) => topic.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) {
    assert.match(id, ID);
    assert.notEqual(id, 'videos', 'videos は動画と出典のページが使う');
    assert.doesNotMatch(id, RESERVED_PAGES);
  }
});

test('どのトピックのどの見出しも、# の後ろの文字列から元のページと見出しに戻せる', () => {
  for (const topic of TOPICS) {
    assert.deepEqual(parseHash(hashOf(topic.id), PAGE_IDS), { page: topic.id, anchor: '' });
    for (const anchor of [...anchorsOf(topic), 'ref-videos', 'ref-sources']) {
      assert.deepEqual(parseHash(hashOf(topic.id, anchor), PAGE_IDS), { page: topic.id, anchor }, `${topic.id} ${anchor}`);
    }
  }
});

test('グループの id は重複せず、どのグループにもトピックがある', () => {
  assert.equal(new Set(GROUPS.map((group) => group.id)).size, GROUPS.length);
  for (const group of GROUPS) assert.ok(group.title && group.topics.length > 0, group.id);
});

for (const topic of TOPICS) {
  test(`${topic.id}：題名、概要、本文、出典がある`, () => {
    assert.ok(topic.title && topic.summary && topic.body.trim());
    assert.ok(Array.isArray(topic.sources));
  });

  test(`${topic.id}：h2 に id があり、本文の id は重複しない`, () => {
    const headings = topic.body.match(/<h2[\s>]/g) ?? [];
    assert.ok(headings.length > 0, 'h2 が1つ以上ある');
    assert.equal(anchorsOf(topic).length, headings.length, 'h2 は <h2 id="…"> の形で書く');
    const ids = idsIn(topic.body);
    assert.equal(new Set(ids).size, ids.length, `重複：${ids.filter((id, at) => ids.indexOf(id) !== at)}`);
    for (const id of ids) {
      assert.match(id, ID);
      assert.ok(!RESERVED_IDS.has(id), `${id} は画面の枠が使う`);
    }
  });

  test(`${topic.id}：本文のリンクは、実在するトピックと見出しを指す`, () => {
    const links = [...topic.body.matchAll(/href="([^"]*)"/g)].map((match) => match[1]);
    for (const link of links) {
      assert.match(link, /^#[a-z0-9-]+$/, `${link}：外部のリンクは sources に書く`);
      const { page, anchor } = parseHash(link.slice(1), PAGE_IDS);
      assert.ok(page, `${link}：トピックがない`);
      if (page === 'videos') assert.equal(anchor, '', link);
      else if (anchor) assert.ok(anchorsOf(TOPICS.find((item) => item.id === page)).includes(anchor), `${link}：見出しがない`);
    }
  });

  test(`${topic.id}：本文は Content-Security-Policy に反する書き方をしていない`, () => {
    assert.doesNotMatch(topic.body, /\sstyle=/, 'style 属性は使えない。クラスで指定する');
    assert.doesNotMatch(topic.body, /<script|\son[a-z]+=/i);
    assert.doesNotMatch(topic.body, /&(?!amp;|lt;|gt;|quot;|#39;)/, '& は &amp; と書く');
  });

  test(`${topic.id}：出典に題名と URL がある`, () => {
    for (const source of topic.sources) {
      assert.ok(source.title, source.url);
      assert.match(source.url, /^https?:\/\/[^\s]+$/);
      assert.doesNotMatch(source.title, /&amp;/, '題名は文字として表示するため、& をそのまま書く');
    }
  });
}

/* # の後ろの文字列 */

test('# の後ろの文字列を、ページと見出しに分ける', () => {
  const pages = ['care', 'first', 'first-day', 'videos'];
  assert.deepEqual(parseHash('care', pages), { page: 'care', anchor: '' });
  assert.deepEqual(parseHash('care-dirt', pages), { page: 'care', anchor: 'dirt' });
  assert.deepEqual(parseHash('care-turn-size', pages), { page: 'care', anchor: 'turn-size' });
  assert.deepEqual(parseHash('first-day', pages), { page: 'first-day', anchor: '' }, 'ハイフンを含む ID を先に照合する');
  assert.deepEqual(parseHash('first-day-lift', pages), { page: 'first-day', anchor: 'lift' });
  assert.deepEqual(parseHash('first-flat', pages), { page: 'first', anchor: 'flat' });
  for (const hash of ['', 'unknown', 'carefree', 'care/dirt', '-care']) {
    assert.equal(parseHash(hash, pages).page, '', hash);
  }
});

test('# の後ろの文字列は、英数字とハイフンだけでできている', () => {
  assert.equal(hashOf('care'), 'care');
  assert.equal(hashOf('care', 'dirt'), 'care-dirt');
  for (const topic of TOPICS) for (const anchor of anchorsOf(topic)) assert.match(hashOf(topic.id, anchor), /^[a-z0-9-]+$/);
});

/* 画面の処理が前提にしている要素 */

test('カービングの本文に、ターン半径の図が使う要素がある', () => {
  const ids = idsIn(TOPICS.find((topic) => topic.id === 'carving').body);
  for (const id of ['sidecut', 'tilt', 'sidecut-value', 'tilt-value', 'radius', 'arc-base', 'arc']) {
    assert.ok(ids.includes(id), id);
  }
});

test('持ち物のチェック項目の値は重複せず、件数の表示と解除のボタンがある', () => {
  const { body } = TOPICS.find((topic) => topic.id === 'packing');
  const values = [...body.matchAll(/<input type="checkbox" value="([^"]*)">/g)].map((match) => match[1]);
  assert.ok(values.length > 0);
  assert.equal(values.length, (body.match(/<input /g) ?? []).length, 'チェック項目はすべて value を持つ');
  assert.equal(new Set(values).size, values.length);
  for (const value of values) assert.match(value, ID);
  assert.match(body, /data-check-count/);
  assert.match(body, /data-check-reset/);
});

/* 動画 */

test('動画は実在するトピックに属し、同じトピックの中で重複しない', () => {
  const topicIds = new Set(TOPICS.map((topic) => topic.id));
  for (const [topic, videos] of Object.entries(VIDEOS)) {
    assert.ok(topicIds.has(topic), `${topic}：トピックがない`);
    assert.ok(videos.length > 0, topic);
    const ids = videos.map((video) => video.id);
    assert.equal(new Set(ids).size, ids.length, `${topic}：重複がある`);
  }
});

test('動画の項目は、チャンネル、11文字の ID、題名を持つ', () => {
  for (const video of Object.values(VIDEOS).flat()) {
    assert.ok(Object.hasOwn(CHANNELS, video.by), video.id);
    assert.match(video.id, /^[\w-]{11}$/);
    assert.ok(video.title.trim(), video.id);
    assert.equal(video.title, video.title.normalize('NFC'), video.id);
  }
});

test('同じ動画は、どのトピックでも同じ題名、同じ確認の状態で載っている', () => {
  const seen = new Map();
  for (const video of Object.values(VIDEOS).flat()) {
    const first = seen.get(video.id);
    if (!first) seen.set(video.id, video);
    else assert.deepEqual({ ...video }, { ...first }, video.id);
  }
});

test('チャンネルに名前、URL、説明がある', () => {
  for (const channel of Object.values(CHANNELS)) {
    assert.ok(channel.name && channel.about);
    assert.match(channel.url, /^https:\/\/www\.youtube\.com\/@/);
  }
});

test('動画の URL は、ショート動画と通常の動画で形を変える', () => {
  assert.equal(videoUrl({ id: 'abcdefghijk' }), 'https://www.youtube.com/watch?v=abcdefghijk');
  assert.equal(videoUrl({ id: 'abcdefghijk', short: true }), 'https://www.youtube.com/shorts/abcdefghijk');
  assert.deepEqual(videosOf('no-such-topic'), []);
});

/* 検索 */

test('fold は、ひらがなとカタカナ、全角と半角、大文字と小文字をそろえ、文字数を変えない', () => {
  assert.equal(fold('わっくす'), fold('ワックス'));
  assert.equal(fold('ＦＳ１８０'), 'fs180');
  assert.equal(fold('BOA'), 'boa');
  const text = 'かかと側のエッジ、ＦＳ１８０、Burton';
  assert.equal(fold(text).length, text.length);
});

test('plainText は、タグと図を除き、文字参照を戻す', () => {
  assert.equal(plainText('<p>板の<b>ノーズ</b>と<a href="#x">テール</a></p>'), '板のノーズとテール');
  assert.equal(plainText('<p>前</p><svg><text>図の文字</text></svg><p>後</p>'), '前 後');
  assert.equal(plainText('<td>SURF&amp;SNOW</td><td>5 &lt; 6</td>'), 'SURF&SNOW 5 < 6');
});

test('sections は、h2 ごとに本文を区切る', () => {
  const parts = sections('<p>前書き</p><h2 id="a">一つ目</h2><p>本文1</p><h2 id="b">二つ目</h2><ul><li>本文2</li></ul>');
  assert.deepEqual(parts, [
    { anchor: '', heading: '', text: '前書き' },
    { anchor: 'a', heading: '一つ目', text: '本文1' },
    { anchor: 'b', heading: '二つ目', text: '本文2' },
  ]);
  assert.deepEqual(sections(''), []);
});

const SAMPLE = [
  { id: 'wax', title: 'ワックス', summary: '塗り方の概要', body: '<h2 id="hot">ホットワックス</h2><p>アイロンで溶かして塗る。</p><h2 id="tools">道具</h2><p>アイロン、スクレーパー、ブラシ。</p>' },
  { id: 'turn', title: 'ターン', summary: '曲がり方の概要', body: '<h2 id="edge">エッジ</h2><p>ワックスを塗った板で、エッジを立てて曲がる。</p>' },
];

test('検索は、語をすべて含む項目だけを返す', () => {
  const index = buildIndex(SAMPLE);
  assert.deepEqual(search(index, 'アイロン　ブラシ').map((hit) => `${hit.topic}/${hit.anchor}`), ['wax/tools']);
  assert.deepEqual(search(index, 'スキー'), []);
  assert.deepEqual(search(index, '   '), []);
});

test('検索は、トピック名か見出しに語がある項目を先に並べる', () => {
  const index = buildIndex(SAMPLE);
  const hits = search(index, 'わっくす').map((hit) => `${hit.topic}/${hit.anchor}`);
  assert.deepEqual(hits, ['wax/', 'wax/hot', 'wax/tools', 'turn/edge']);
});

test('検索の結果は、語の前後の文を抜き出す', () => {
  const body = `<h2 id="a">見出し</h2><p>${'あ'.repeat(100)}目印${'い'.repeat(100)}</p>`;
  const [hit] = search(buildIndex([{ id: 't', title: '題', summary: '概要', body }]), '目印');
  assert.ok(hit.snippet.startsWith('…') && hit.snippet.endsWith('…'));
  assert.ok(hit.snippet.includes('目印'));
  assert.ok(hit.snippet.length <= 74);
});

test('検索の件数は、上限で打ち切る', () => {
  const topics = Array.from({ length: 40 }, (_, at) => ({ id: `t${at}`, title: `題${at}`, summary: '共通の語', body: '' }));
  assert.equal(search(buildIndex(topics), '共通').length, 30);
  assert.equal(search(buildIndex(topics), '共通', 5).length, 5);
});

test('動画の題名も検索できる', () => {
  const index = buildIndex(SAMPLE, (topic) => (topic === 'turn' ? [{ title: '逆エッジの直し方' }] : []));
  assert.deepEqual(search(index, '逆エッジ').map((hit) => `${hit.topic}/${hit.anchor}`), ['turn/ref-videos']);
});

test('実際の本文で、かなの違いを越えて検索できる', () => {
  const index = buildIndex(TOPICS, videosOf);
  const targets = (query) => search(index, query).map((hit) => `${hit.topic}/${hit.anchor}`);
  assert.ok(targets('逆エッジ').includes('turns/catch'));
  assert.ok(targets('だりんぐ').includes('tune/dull'));
  assert.ok(targets('ｆｉｓ').includes('safety/fis'));
});

/* 持ち物のチェックの保存形式 */

test('チェックの状態は、保存した内容をそのまま読み戻せる', () => {
  const text = serializeChecked(['board', 'boots']);
  assert.deepEqual(JSON.parse(text), { version: VERSION, checked: ['board', 'boots'] });
  assert.deepEqual(parseChecked(text, ['board', 'boots', 'wax']), ['board', 'boots']);
});

test('一覧にない項目と重複は、読むときに除く', () => {
  const text = JSON.stringify({ version: 1, checked: ['board', 'removed', 'board'] });
  assert.deepEqual(parseChecked(text, ['board', 'boots']), ['board']);
});

test('保存がない場合と、壊れた値、未知の形式は、チェックなしとして扱う', () => {
  for (const text of [null, '', '{', 'null', '[]', '"board"', '{"checked":"board"}', '{"version":1}']) {
    assert.deepEqual(parseChecked(text, ['board']), [], String(text));
  }
});
