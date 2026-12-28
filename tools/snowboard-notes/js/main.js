/** ページの切り替え、動画の一覧、ターン半径の図。開くページは URL の # の後ろで決める。 */
import { turnRadius } from './turn.js';
import { TOPICS, videosOf, videoUrl } from './videos.js';

const all = (selector) => [...document.querySelectorAll(selector)];
const one = (selector) => document.querySelector(selector);

const pages = all('[data-page]');
const tabs = all('[data-tab]');
const ids = pages.map((page) => page.dataset.page);

function open(scroll) {
  const requested = location.hash.slice(1);
  const id = ids.includes(requested) ? requested : ids[0];
  for (const page of pages) page.hidden = page.dataset.page !== id;
  for (const tab of tabs) {
    if (tab.dataset.tab === id) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  if (scroll) {
    scrollTo(0, 0);
    one('.tabs [aria-current]').scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}

function videoItem(video) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.href = videoUrl(video);
  link.textContent = video.title;
  const meta = document.createElement('span');
  meta.textContent = `${video.channel ?? ''}（${video.watched ? '内容を確認済み' : '内容は未確認'}）`;
  item.append(link, meta);
  return item;
}

for (const list of all('[data-videos]')) list.append(...videosOf(list.dataset.videos).map(videoItem));
for (const [topic, name] of Object.entries(TOPICS)) {
  const heading = document.createElement('h3');
  heading.textContent = name;
  const list = document.createElement('ul');
  list.className = 'videos';
  list.append(...videosOf(topic).map(videoItem));
  one('#all-videos').append(heading, list);
}

const sidecut = one('#sidecut');
const tilt = one('#tilt');

/** 左上の点から始まり、右へふくらむ半円。単位は m。 */
const halfCircle = (radius) => `M1 1A${radius} ${radius} 0 0 1 1 ${1 + 2 * radius}`;

function drawTurn() {
  const base = Number(sidecut.value);
  const radius = turnRadius(base, Number(tilt.value));
  one('#sidecut-value').textContent = `${base} m`;
  one('#tilt-value').textContent = `${tilt.value}°`;
  one('#radius').textContent = `${radius.toFixed(1)} m`;
  one('#arc-base').setAttribute('d', halfCircle(base));
  one('#arc').setAttribute('d', halfCircle(radius));
}

for (const input of [sidecut, tilt]) input.addEventListener('input', drawTurn);
drawTurn();
addEventListener('hashchange', () => open(true));
open(false);
