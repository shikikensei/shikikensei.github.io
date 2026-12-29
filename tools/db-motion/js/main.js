/** 動画の選択と再生。開く動画は URL の # の後ろで決める。 */
import { clips } from './clips/all.js';
import { node, VIEW } from './draw.js';
import { clock, schedule, stepAt } from './timeline.js';

const one = (name) => document.querySelector(`[data-ui="${name}"]`);
const [list, picture, stage, title, term, stepName, caption, toggle, seek, time, speed, chapters, notes, back, forward, next, ending] =
  ['list', 'picture', 'stage', 'title', 'term', 'step', 'caption', 'toggle', 'seek', 'time', 'speed', 'chapters', 'notes', 'back', 'forward', 'next', 'ending'].map(one);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

let clip;
let plan;
let render;
let position = 0;
let playing = false;
let shown = -1;
let previous = null;

const make = (tag, text, attributes = {}) => {
  const element = document.createElement(tag);
  element.textContent = text;
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  return element;
};

clips.forEach((item, i) => {
  const link = make('a', '', { href: `#${item.id}` });
  link.append(make('b', `${i + 1}`), make('span', item.title), make('small', item.term));
  const entry = make('li', '');
  entry.append(link);
  list.append(entry);
});

function draw() {
  render((step) => position - plan.starts[step]);
  const step = stepAt(plan.starts, position);
  if (step !== shown) {
    shown = step;
    stepName.textContent = clip.steps[step].name;
    caption.textContent = clip.steps[step].text;
    [...chapters.children].forEach((item, i) => {
      if (i === step) item.firstChild.setAttribute('aria-current', 'step');
      else item.firstChild.removeAttribute('aria-current');
    });
  }
  const seconds = `${clock(position)} / ${clock(plan.duration)}`;
  if (time.textContent !== seconds) {
    time.textContent = seconds;
    seek.setAttribute('aria-valuetext', `${seconds}　${clip.steps[step].name}`);
  }
  seek.value = position;
  ending.hidden = position < plan.duration;
}

function setPlaying(value) {
  playing = value;
  previous = null;
  const label = playing ? '一時停止' : position >= plan.duration ? 'もう一度再生' : '再生';
  toggle.dataset.state = playing ? 'pause' : position >= plan.duration ? 'replay' : 'play';
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
  if (playing) requestAnimationFrame(tick);
}

function tick(now) {
  if (!playing) return;
  if (previous !== null) {
    /* 別のタブを見ていた間の時間で、場面が飛ばないようにする。 */
    const elapsed = Math.min(0.1, (now - previous) / 1000);
    position = Math.min(plan.duration, position + elapsed * Number(speed.value));
    draw();
  }
  previous = now;
  if (position >= plan.duration) setPlaying(false);
  else requestAnimationFrame(tick);
}

function togglePlay() {
  if (!playing && position >= plan.duration) position = 0;
  setPlaying(!playing);
  draw();
}

function jump(seconds) {
  position = Math.min(plan.duration, Math.max(0, seconds));
  setPlaying(playing && position < plan.duration);
  draw();
}

/** 前の場面へ。場面の途中なら、その場面の先頭へ戻る。 */
function moveStep(direction) {
  const step = stepAt(plan.starts, position);
  if (direction > 0) jump(plan.starts[step + 1] ?? plan.duration);
  else jump(position - plan.starts[step] > 1 ? plan.starts[step] : plan.starts[Math.max(0, step - 1)]);
}

function open() {
  const requested = location.hash.slice(1);
  const index = Math.max(0, clips.findIndex(({ id }) => id === requested));
  clip = clips[index];
  plan = schedule(clip.steps);
  title.textContent = clip.title;
  term.textContent = clip.term;
  picture.replaceChildren();
  const svg = node(picture, 'svg', { viewBox: `0 0 ${VIEW.width} ${VIEW.height}`, 'aria-hidden': 'true' });
  render = clip.build(svg);
  chapters.replaceChildren(...clip.steps.map((step, i) => {
    const entry = make('li', '');
    const button = make('button', '', { type: 'button' });
    button.append(make('b', step.name), make('span', step.text));
    button.addEventListener('click', () => {
      jump(plan.starts[i]);
      if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start' });
    });
    entry.append(button);
    return entry;
  }));
  notes.replaceChildren(...clip.notes.map((text) => make('li', text)));
  seek.max = plan.duration;
  const following = clips[(index + 1) % clips.length];
  next.href = `#${following.id}`;
  next.textContent = index + 1 < clips.length ? `次へ：${following.title}` : `最初へ：${following.title}`;
  [...list.children].forEach((item, i) => {
    if (i === index) item.firstChild.setAttribute('aria-current', 'page');
    else item.firstChild.removeAttribute('aria-current');
  });
  const current = list.children[index];
  list.scrollLeft = current.offsetLeft - (list.clientWidth - current.clientWidth) / 2;
  position = 0;
  shown = -1;
  setPlaying(!calm.matches);
  draw();
}

toggle.addEventListener('click', togglePlay);
picture.addEventListener('click', togglePlay);
back.addEventListener('click', () => moveStep(-1));
forward.addEventListener('click', () => moveStep(1));
seek.addEventListener('input', () => jump(Number(seek.value)));
one('again').addEventListener('click', togglePlay);
addEventListener('keydown', (event) => {
  if (event.target.closest('a, button, input, select') || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === ' ') togglePlay();
  else if (event.key === 'ArrowLeft') moveStep(-1);
  else if (event.key === 'ArrowRight') moveStep(1);
  else return;
  event.preventDefault();
});
addEventListener('hashchange', () => {
  open();
  /* 縦に短い画面でも説明まで見えるように、動画の選択欄を画面の上端に合わせる。 */
  list.scrollIntoView({ block: 'start' });
});
open();
