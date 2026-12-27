/** 状態、描画、操作の接続。状態の変更は update() を通し、描画は 1 フレームに 1 回にまとめる。 */
import { directionOf, normalizeAngle, periodOf, phaseByAtan, quadrantOf, toRadians } from './model.js';
import { complex, degrees, fixed, radians, short, wrappedDegrees } from './format.js';
import { formulaBlocks } from './formula.js';
import { experimentIds, startExperiment } from './experiments.js';
import { bindParameter } from './controls.js';
import { createPlane } from './plane.js';
import { createWaveform } from './waveform.js';
import * as actions from './state.js';

const all = (selector) => [...document.querySelectorAll(selector)];
const byId = (id) => document.getElementById(id);
const outputs = new Map(all('[data-out]').map((node) => [node.dataset.out, node]));
const write = (name, text) => {
  const node = outputs.get(name);
  if (node.textContent !== text) node.textContent = text;
};

let state;
let frame = 0;
let lastTime = null;

function update(next) {
  state = next;
  if (!frame) frame = requestAnimationFrame(tick);
}

function tick(now) {
  frame = 0;
  if (state.playing) {
    if (lastTime !== null) state = actions.advance(state, (now - lastTime) / 1000);
    lastTime = now;
    frame = requestAnimationFrame(tick);
  } else {
    lastTime = null;
  }
  render();
}

// 別のタブを見ていた時間は、再生時間に含めない。
document.addEventListener('visibilitychange', () => {
  lastTime = null;
});

// ---- 描画 ----

const plane = createPlane(byId('plane'), {
  onDrag({ i, q }) {
    if (state.mode === 'input') update(actions.setIQ(state, { i, q }));
    else if (Math.hypot(i, q) > 0.02) update(actions.setCurrentPhase(state, Math.atan2(q, i)));
  },
  onTurn(angle) {
    const { theta, amplitude } = actions.snapshot(state);
    const next = theta + angle;
    if (state.mode === 'input') update(actions.setIQ(state, { i: amplitude * Math.cos(next), q: amplitude * Math.sin(next) }));
    else update(actions.setCurrentPhase(state, next));
  },
});
const waveform = createWaveform(byId('waveform'), { onSeek: (time) => update(actions.seek(state, time)) });

const setters = {
  amplitude: (value) => actions.setAmplitude(state, value),
  frequency: (value) => actions.setFrequency(state, value),
  phase: (value) => actions.setInitialPhase(state, value),
  speed: (value) => actions.setSpeed(state, value),
  i: (i) => actions.setIQ(state, { i }),
  q: (q) => actions.setIQ(state, { q }),
};
const parameters = Object.fromEntries(
  all('[data-param]').map((root) => {
    const name = root.dataset.param;
    return [name, bindParameter(root, (value) => update(setters[name](value)))];
  }),
);

function render() {
  const view = actions.snapshot(state);
  plane.render(view);
  waveform.render(view);
  renderControls(view);
  renderValues(view);
  renderFormula(view);
}

function renderControls(view) {
  for (const [name, value] of Object.entries({ ...state, phase: state.initialPhase })) parameters[name]?.show(value);
  byId('seek').max = actions.seekLimit(state);
  byId('seek').value = state.time;
  write('clock', `t = ${fixed(state.time, 3)} s`);
  byId('toggle').textContent = state.playing ? '一時停止' : '再生';
  for (const button of all('[data-action="play"]')) button.textContent = state.playing ? '一時停止' : '再生';
  for (const button of all('[data-action="range"]')) {
    button.setAttribute('aria-pressed', Number(button.dataset.value) === state.plotRange);
  }
  let note = '';
  if (view.mode === 'signal' && actions.isRebased(state)) {
    note =
      `途中で周波数か位相を変えたため、t₀ = ${short(state.refTime, 3)} s、θ₀ = ${wrappedDegrees(state.refPhase)} を基準に計算しています。` +
      'リセットするか、初期位相を動かすと、t₀ = 0、θ₀ = φに戻ります。';
  } else if (view.mirror && Math.abs(Math.sin(state.refPhase)) > 1e-9) {
    note = '+fと−fのIが常に一致するのは、初期位相が0°か180°のときです。';
  }
  write('referenceNote', note);
}

const ROTATION = { 1: '正の周波数：反時計回り', 0: '周波数0：静止', '-1': '負の周波数：時計回り' };

function renderValues(view) {
  const { amplitude, frequency } = view.signal;
  const { mirror, restored } = view;
  const isInput = view.mode === 'input';
  const hasPhase = restored.phase !== null;
  const period = periodOf(frequency);
  const magnitude = fixed(restored.amplitude);
  const phaseText = `${wrappedDegrees(view.theta)}（${radians(normalizeAngle(view.theta))} rad）`;

  write('time', isInput ? '指定なし' : `${fixed(view.time, 3)} s`);
  write('amplitude', fixed(amplitude));
  write('frequency', isInput ? '1点の値からは不明' : mirror ? `±${short(frequency)} Hz` : `${short(frequency)} Hz`);
  write('period', isInput ? '1点の値からは不明' : period === null ? '有限の値なし（静止）' : `${fixed(period)} s`);
  write('initialPhase', isInput ? '指定なし' : `${short(state.initialPhase, 1)}°（${radians(toRadians(state.initialPhase))} rad）`);
  write('theta', hasPhase ? phaseText : isInput ? '未定義（振幅0）' : `${phaseText} 復元は不可`);
  write('i', fixed(view.i));
  write('q', fixed(view.q));
  write('complex', complex(view.i, view.q));
  write('polar', hasPhase ? `${magnitude} ∠ ${wrappedDegrees(view.theta)}` : '0.0000（位相は未定義）');
  write('magnitude', magnitude);
  write('power', fixed(view.i ** 2 + view.q ** 2));
  write('legendI', `${mirror ? 'I₊' : 'I(t)'} = ${fixed(view.i)}`);
  write('legendQ', `${mirror ? 'Q₊' : 'Q(t)'} = ${fixed(view.q)}`);

  let rotation = mirror && frequency !== 0 ? '+f：反時計回り、−f：時計回り' : ROTATION[directionOf(frequency)];
  if (isInput) rotation = '入力したIとQの位置';
  if (!hasPhase) rotation = '振幅0：ベクトルに向きがなく、IとQから復元する位相は未定義';
  write('rotation', rotation);

  if (isInput) {
    const byAtan = phaseByAtan(view.i, view.q);
    write('restoredAmplitude', magnitude);
    write('restoredPhase', hasPhase ? degrees(restored.phase) : '未定義');
    write('atanPhase', byAtan === null ? '計算できない' : degrees(byAtan));
    write('quadrant', hasPhase ? (quadrantOf(view.i, view.q) ? `第${quadrantOf(view.i, view.q)}象限` : '軸上') : '原点');
  }

  document.querySelector('.comparison').hidden = !mirror;
  if (mirror) {
    for (const [name, a, b] of [['I', view.i, mirror.i], ['Q', view.q, mirror.q]]) {
      write(`plus${name}`, fixed(a));
      write(`minus${name}`, fixed(b));
      write(`relation${name}`, relation(a, b));
    }
    write('plusTheta', hasPhase ? degrees(view.theta) : '未定義');
    write('minusTheta', hasPhase ? degrees(mirror.theta) : '未定義');
  }
}

function relation(a, b) {
  if (Math.abs(a) < 1e-9 && Math.abs(b) < 1e-9) return 'どちらも0';
  if (Math.abs(a - b) < 1e-9) return '等しい';
  return Math.abs(a + b) < 1e-9 ? '符号が逆' : '異なる';
}

let formulaKey = '';
function renderFormula(view) {
  const blocks = formulaBlocks(view);
  const key = JSON.stringify(blocks);
  if (key === formulaKey) return;
  formulaKey = key;
  byId('formula').replaceChildren(
    ...blocks.map(({ title, lines }) => {
      const block = document.createElement('div');
      const heading = document.createElement('h3');
      heading.textContent = title;
      block.append(heading);
      for (const line of lines) {
        const row = document.createElement('p');
        for (const { text, kind } of line) {
          const span = document.createElement('span');
          span.textContent = text;
          if (kind) span.className = kind;
          row.append(span);
        }
        block.append(row);
      }
      return block;
    }),
  );
}

// ---- 操作 ----

function showWaveParts(parts) {
  waveform.setVisibleParts(parts);
  for (const button of all('[data-action="wave"]')) button.setAttribute('aria-pressed', button.dataset.value === parts);
  for (const item of all('[data-legend]')) {
    const name = item.dataset.legend;
    item.hidden = name === 'mirror' ? state.mode !== 'compare' : parts !== 'both' && parts !== name;
  }
}

const toggle = () => actions.setPlaying(state, !state.playing);
const buttonActions = {
  angle: (value) => actions.setCurrentPhase(state, toRadians(Number(value))),
  amplitude: (value) => actions.setAmplitude(state, Number(value)),
  frequency: (value) => actions.setPlaying(actions.setFrequency(state, Number(value)), true),
  range: (value) => actions.setPlotRange(state, Number(value)),
  step: (value) => actions.step(state, Number(value)),
  reset: () => actions.reset(state),
  toggle,
  play: toggle,
  iq(value) {
    const [i, q] = value.split(',').map(Number);
    return actions.setIQ(state, { i, q });
  },
  wave(value) {
    showWaveParts(value);
    return state;
  },
};

function openExperiment(id) {
  const next = startExperiment(id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  update(actions.setPlaying(next, next.playing && !reduced));
  for (const tab of all('[data-experiment-tab]')) tab.setAttribute('aria-pressed', tab.dataset.experimentTab === id);
  for (const part of all('[data-experiment]')) part.hidden = part.dataset.experiment !== id;
  for (const part of all('[data-for]')) part.hidden = (part.dataset.for === 'input') !== (state.mode === 'input');
  document.querySelector('.player').hidden = state.mode === 'input';
  parameters.frequency.setMin(state.mode === 'compare' ? 0 : actions.LIMITS.frequency.min);
  showWaveParts('both');
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const { action, value, experimentTab, experimentLink } = button.dataset;
  if (action) update(buttonActions[action](value));
  if (experimentTab) openExperiment(experimentTab);
  if (experimentLink) {
    openExperiment(experimentLink);
    document.querySelector('.tabs').scrollIntoView();
  }
});
byId('seek').addEventListener('input', (event) => update(actions.seek(state, Number(event.target.value))));

openExperiment(experimentIds[0]);
