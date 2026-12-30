/** 「動画」のページ。動画の選択と再生。 */
import { clips, GROUPS } from '../motion/clips/all.js';
import { node, VIEW } from '../motion/draw.js';
import { clock, schedule, stepAt } from '../motion/timeline.js';
import { h } from '../dom.js';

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
let active = false;

const links = GROUPS.flatMap((group) => {
  const entries = group.clips.map((item) =>
    h('li', {}, h('a', { href: `#motion-${item.id}` }, h('span', { text: item.title }), h('small', { text: item.term }))));
  list.append(h('li', { class: 'group-name', text: group.name }), ...entries);
  return entries.map((entry) => entry.firstChild);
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

function open(id) {
  const index = Math.max(0, clips.findIndex((item) => item.id === id));
  clip = clips[index];
  plan = schedule(clip.steps);
  title.textContent = clip.title;
  term.textContent = clip.term;
  picture.replaceChildren();
  const svg = node(picture, 'svg', { viewBox: `0 0 ${VIEW.width} ${VIEW.height}`, 'aria-hidden': 'true' });
  render = clip.build(svg);
  chapters.replaceChildren(...clip.steps.map((step, i) => {
    const button = h('button', { type: 'button' }, h('b', { text: step.name }), h('span', { text: step.text }));
    button.addEventListener('click', () => {
      jump(plan.starts[i]);
      if (stage.getBoundingClientRect().top < 0) stage.scrollIntoView({ block: 'start' });
    });
    return h('li', {}, button);
  }));
  notes.replaceChildren(...clip.notes.map((text) => h('li', { text })));
  seek.max = plan.duration;
  const following = clips[index + 1];
  next.href = following ? `#motion-${following.id}` : '#practice';
  next.textContent = `次へ：${following ? following.title : '選ぶ練習'}`;
  links.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  const current = links[index].parentElement;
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
  if (!active || event.target.closest('a, button, input, select') || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === ' ') togglePlay();
  else if (event.key === 'ArrowLeft') moveStep(-1);
  else if (event.key === 'ArrowRight') moveStep(1);
  else return;
  event.preventDefault();
});

/** ページを開いたときに動画を始め、ほかのページへ移ったときに止める。id は動画のID。 */
export function showMotionPage(visible, id) {
  active = visible;
  if (visible) open(id);
  else if (clip) setPlaying(false);
}
