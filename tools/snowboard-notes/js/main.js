/**
 * 画面の組み立て。開くページは URL の # の後ろで決める。
 *   空            目次
 *   care          トピック
 *   care-storage  トピックの中の見出し
 *   videos        動画と出典の一覧
 */
import { GROUPS, TOPICS } from './topics/index.js';
import { CHANNELS, videosOf, videoUrl } from './videos.js';
import { buildIndex, search, sections } from './search.js';
import { parseChecked, serializeChecked } from './checklist.js';
import { hashOf, parseHash } from './route.js';
import { turnRadius } from './turn.js';

const TOOL = 'スノーボードノート';
const RESULT_LIMIT = 30;
const view = document.querySelector('#view');
const side = document.querySelector('#side');
const index = buildIndex(TOPICS, videosOf);
const PAGE_IDS = [...TOPICS.map((topic) => topic.id), 'videos'];

/** 要素を作る。props の text は文字として、html は HTML として入れ、ほかは属性にする。 */
function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === false || value === null || value === undefined) continue;
    if (key === 'text') node.textContent = value;
    else if (key === 'html') node.innerHTML = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat(Infinity).filter(Boolean));
  return node;
}

const groupOf = (topic) => GROUPS.find((group) => group.topics.includes(topic));

/** 本文の領域を入れ替える。配列は中身を並べ、false などの空の値は除く。 */
const show = (...children) => view.replaceChildren(...children.flat(Infinity).filter(Boolean));

/* 動画と出典 */

function videoStatus(video) {
  if (video.checked) return '字幕で内容を確認';
  return video.short ? 'ショート動画、題名で選定' : '題名で選定';
}

/** チャンネルごとの動画の一覧。動画のないトピックでは空の配列を返す。tag はチャンネル名に使う見出しの要素。 */
function videoLists(topicId, tag = 'h3') {
  const videos = videosOf(topicId);
  return Object.entries(CHANNELS).flatMap(([key, channel]) => {
    const own = videos.filter((video) => video.by === key);
    if (own.length === 0) return [];
    return [
      h(tag, { class: 'channel', text: channel.name }),
      h('ul', { class: 'videos' }, own.map((video) =>
        h('li', {}, h('a', { href: videoUrl(video), text: video.title }), h('span', { text: videoStatus(video) })),
      )),
    ];
  });
}

const sourceList = (topic) =>
  h('ul', { class: 'sources' }, topic.sources.map((source) =>
    h('li', {}, h('a', { href: source.url, text: source.title }), source.note && `（${source.note}）`),
  ));

/* 目次 */

let query = '';

const resultItem = (hit) =>
  h('li', {},
    h('a', { href: `#${hashOf(hit.topic, hit.anchor)}` },
      h('b', { text: hit.heading ? `${hit.title}／${hit.heading}` : hit.title }),
      h('span', { text: hit.snippet }),
    ),
  );

function renderHome() {
  const input = h('input', { id: 'q', type: 'search', autocomplete: 'off', placeholder: '例：ワックス、逆エッジ', value: query });
  const status = h('p', { class: 'note', role: 'status' });
  const results = h('ul', { class: 'results' });
  const update = () => {
    query = input.value;
    const hits = search(index, query, RESULT_LIMIT);
    results.replaceChildren(...hits.map(resultItem));
    if (query.trim() === '') status.textContent = '';
    else if (hits.length === 0) status.textContent = '見つかりませんでした。語を短くするか、別の語で探してください。';
    else status.textContent = hits.length < RESULT_LIMIT ? `${hits.length}件` : `上位${RESULT_LIMIT}件`;
  };
  input.addEventListener('input', update);
  show(
    h('h1', { text: '目次', tabindex: '-1' }),
    h('p', {
      class: 'lead',
      text: `滑り方、道具、準備と上達の${TOPICS.length}トピックをまとめたノウハウ集です。各トピックの最後に、参考にした動画と出典があります。`,
    }),
    h('div', { class: 'find' }, h('label', { for: 'q', text: 'ノート内を検索' }), input),
    status,
    results,
    ...GROUPS.flatMap((group) => [
      h('h2', { text: group.title }),
      h('div', { class: 'cards' }, group.topics.map((topic) =>
        h('a', { class: 'card', href: `#${topic.id}` }, h('b', { text: topic.title }), h('span', { text: topic.summary })),
      )),
    ]),
    h('h2', { text: '参考にした動画と出典' }),
    h('div', { class: 'cards' },
      h('a', { class: 'card', href: '#videos' },
        h('b', { text: '動画と出典' }),
        h('span', { text: '参考にしたチャンネル、内容を確認した方法、全トピックの動画と出典の一覧です。' }),
      ),
    ),
  );
  update();
}

/* トピック */

const crumb = (text) =>
  h('nav', { class: 'crumb', 'aria-label': '現在の位置' }, h('a', { href: '#', text: '目次' }), h('span', { text }));

function renderTopic(topic) {
  const parts = sections(topic.body).filter((part) => part.anchor);
  const videos = videoLists(topic.id);
  const position = TOPICS.indexOf(topic);
  const pagerLink = (other, label, className) =>
    other && h('a', { class: className, href: `#${other.id}` }, h('small', { text: label }), other.title);
  const contents = [
    ...parts.map((part) => [part.anchor, part.heading]),
    videos.length > 0 && ['ref-videos', '参考にした動画'],
    topic.sources.length > 0 && ['ref-sources', '出典'],
  ].filter(Boolean);

  show(
    crumb(groupOf(topic).title),
    h('article', {},
      h('h1', { text: topic.title, tabindex: '-1' }),
      h('p', { class: 'lead', text: topic.summary }),
      parts.length >= 4 &&
        h('nav', { class: 'contents', 'aria-label': 'このトピックの内容' },
          h('ol', {}, contents.map(([anchor, heading]) => h('li', {}, h('a', { href: `#${hashOf(topic.id, anchor)}`, text: heading })))),
        ),
      h('div', { class: 'prose', html: topic.body }),
      videos.length > 0 && [
        h('h2', { id: 'ref-videos', text: '参考にした動画' }),
        h('p', { class: 'note' }, '確認の状態の意味は、', h('a', { href: '#videos', text: '動画と出典' }), 'にあります。'),
        videos,
      ],
      topic.sources.length > 0 && [h('h2', { id: 'ref-sources', text: '出典' }), sourceList(topic)],
      h('nav', { class: 'pager', 'aria-label': '前後のトピック' },
        pagerLink(TOPICS[position - 1], '前のトピック', 'prev'),
        pagerLink(TOPICS[position + 1], '次のトピック', 'next'),
      ),
    ),
  );
  bindTurn();
  bindChecklist();
}

/* 動画と出典の一覧 */

function renderVideos() {
  const all = TOPICS.flatMap((topic) => videosOf(topic.id));
  const count = (videos) => new Set(videos.map((video) => video.id)).size;
  const channelRow = ([key, channel]) => {
    const own = all.filter((video) => video.by === key);
    const checked = own.filter((video) => video.checked);
    return h('tr', {},
      h('th', {}, h('a', { href: channel.url, text: channel.name })),
      h('td', { text: channel.about }),
      h('td', { text: checked.length > 0 ? `${count(own)}本。うち${count(checked)}本は字幕で内容を確認` : `${count(own)}本` }),
    );
  };

  show(
    crumb('動画と出典'),
    h('h1', { text: '動画と出典', tabindex: '-1' }),
    h('p', {
      class: 'lead',
      text: '本文は、下の動画と記事、各トピックの出典をもとに書いています。体の動きは文章で伝わりにくいため、練習の前に動画で確かめてください。',
    }),
    h('h2', { id: 'channels', text: '参考にしたチャンネル' }),
    h('div', { class: 'scroll' },
      h('table', { class: 'wide' },
        h('thead', {}, h('tr', {}, h('th', { text: 'チャンネル' }), h('th', { text: '内容' }), h('th', { text: '載せた動画' }))),
        h('tbody', {}, Object.entries(CHANNELS).map(channelRow)),
      ),
    ),
    h('h2', { id: 'status', text: '確認の状態' }),
    h('ul', { class: 'sources' },
      h('li', { text: '「字幕で内容を確認」は、自動生成の字幕を読み、本文と照合した動画である。字幕には誤変換があるため、本文に載せた数値は動画でも確かめる。' }),
      h('li', { text: '「題名で選定」は、題名からトピックに合うと判断した動画である。内容は確認していないため、本文と説明が違う場合がある。' }),
      h('li', { text: '長い題名は、先頭の部分だけを載せている。' }),
    ),
    ...GROUPS.flatMap((group) => [
      h('h2', { text: group.title }),
      ...group.topics.flatMap((topic) => [
        h('h3', {}, h('a', { href: `#${topic.id}`, text: topic.title })),
        videoLists(topic.id, 'h4'),
        topic.sources.length > 0 && [h('h4', { class: 'channel', text: '出典' }), sourceList(topic)],
      ]),
    ]),
  );
}

/* ターン半径の図（カービング） */

/** 左上の点から始まり、右へふくらむ半円。単位は m。 */
const halfCircle = (radius) => {
  const r = Number(radius.toFixed(3));
  return `M1 1A${r} ${r} 0 0 1 1 ${Number((1 + 2 * r).toFixed(3))}`;
};

function bindTurn() {
  const one = (selector) => view.querySelector(selector);
  const sidecut = one('#sidecut');
  const tilt = one('#tilt');
  if (!sidecut || !tilt) return;
  const draw = () => {
    const base = Number(sidecut.value);
    const radius = turnRadius(base, Number(tilt.value));
    one('#sidecut-value').textContent = `${base} m`;
    one('#tilt-value').textContent = `${tilt.value}°`;
    one('#radius').textContent = `${radius.toFixed(1)} m`;
    one('#arc-base').setAttribute('d', halfCircle(base));
    one('#arc').setAttribute('d', halfCircle(radius));
  };
  for (const input of [sidecut, tilt]) input.addEventListener('input', draw);
  draw();
}

/* 持ち物のチェック。保存領域を使えない設定では、保存せずに動かす。 */

function bindChecklist() {
  const lists = [...view.querySelectorAll('[data-check]')];
  if (lists.length === 0) return;
  const boxes = lists.flatMap((list) => [...list.querySelectorAll('input[type="checkbox"]')]);
  const count = view.querySelector('[data-check-count]');
  let saved = null;
  try {
    saved = localStorage.getItem('snowboard-notes:packing');
  } catch {
    saved = null;
  }
  const checked = new Set(parseChecked(saved, boxes.map((box) => box.value)));
  for (const box of boxes) box.checked = checked.has(box.value);

  const update = (save) => {
    const now = boxes.filter((box) => box.checked).map((box) => box.value);
    count.textContent = `${boxes.length}件のうち${now.length}件にチェック`;
    if (!save) return;
    try {
      localStorage.setItem('snowboard-notes:packing', serializeChecked(now));
    } catch {
      count.textContent += '（この端末には保存できません）';
    }
  };
  for (const list of lists) list.addEventListener('change', () => update(true));
  view.querySelector('[data-check-reset]').addEventListener('click', () => {
    for (const box of boxes) box.checked = false;
    update(true);
  });
  update(false);
}

/* ページの切り替え */

function readHash() {
  try {
    return parseHash(decodeURIComponent(location.hash.slice(1)), PAGE_IDS);
  } catch {
    return { page: '', anchor: '' };
  }
}

function renderSide(current) {
  const link = (href, text, id) => h('a', { href, text, 'aria-current': id === current ? 'page' : null });
  side.replaceChildren(
    link('#', '目次', ''),
    ...GROUPS.flatMap((group) => [
      h('p', { text: group.title }),
      h('ul', {}, group.topics.map((topic) => h('li', {}, link(`#${topic.id}`, topic.title, topic.id)))),
    ]),
    link('#videos', '動画と出典', 'videos'),
  );
  side.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
}

let shown = null;

/** @param {boolean} moved 利用者の操作で移動したとき true。読み込み直後は false */
function route(moved) {
  const { page, anchor } = readHash();
  const topic = TOPICS.find((item) => item.id === page);
  const current = topic ? topic.id : page === 'videos' ? 'videos' : '';
  const changed = current !== shown;
  if (changed) {
    if (topic) renderTopic(topic);
    else if (current === 'videos') renderVideos();
    else renderHome();
    renderSide(current);
    document.title = `${topic ? `${topic.title} | ` : current === 'videos' ? '動画と出典 | ' : ''}${TOOL} | Shiki Tools`;
    shown = current;
  }
  const target = anchor ? view.querySelector(`[id="${CSS.escape(anchor)}"]`) : null;
  if (target) target.scrollIntoView();
  else if (moved) scrollTo(0, 0);
  if (moved && changed) view.querySelector('h1').focus({ preventScroll: true });
}

addEventListener('hashchange', () => route(true));
route(false);
