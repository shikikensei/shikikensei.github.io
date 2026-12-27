/**
 * パラメータと時刻の管理。すべて「現在の状態を受け取り、新しい状態を返す」関数で、画面には触れない。
 *
 * mode
 *   signal   1 つの複素正弦波。
 *   compare  +f と −f の比較。両者の式を z(t) = A exp(j(±2πft + φ)) にそろえるため、基準時刻を常に 0 とする。
 *   input    I と Q の直接入力。時間変化のない値として扱う。
 */
import { TAU, fromIQ, normalizeAngle, phaseAt, toIQ, toRadians, wrapSigned } from './model.js';

export const LIMITS = {
  amplitude: { min: 0, max: 2 },
  frequency: { min: -5, max: 5 },
  phase: { min: 0, max: 360 },
  speed: { min: 0.05, max: 2 },
  i: { min: -2, max: 2 },
  q: { min: -2, max: 2 },
};
export const TIME_STEP = 0.025;
export const PLOT_RANGES = [1.25, 2.25];
const SEEK_SPAN = 10;

const clamp = (value, { min, max }) => Math.min(max, Math.max(min, value)) + 0;

export function createState(changes = {}) {
  const state = {
    mode: 'signal',
    amplitude: 1,
    frequency: 1,
    initialPhase: 0, // 度。スライダーの 0 と 360 を区別するため、度のまま持つ。
    speed: 0.25,
    time: 0,
    refTime: 0,
    refPhase: 0, // ラジアン
    playing: false,
    i: 1,
    q: 1,
    plotRange: PLOT_RANGES[0],
    ...changes,
  };
  return { ...state, refPhase: toRadians(state.initialPhase) };
}

const currentPhase = (state) => phaseAt(state, state.time);

/** 現在の時刻と位相を、以後の計算の基準にする。時刻 0 では初期位相 φ そのものを変える。 */
function rebase(state, phase) {
  const refPhase = normalizeAngle(phase);
  if (state.time === 0) {
    return { ...state, refTime: 0, refPhase, initialPhase: (refPhase * 360) / TAU };
  }
  return { ...state, refTime: state.time, refPhase };
}

/** 基準が t₀ = 0、θ₀ = φ から移っているか。 */
export const isRebased = (state) => state.refTime !== 0;

export function setAmplitude(state, value) {
  const amplitude = clamp(value, LIMITS.amplitude);
  return { ...state, amplitude, plotRange: rangeFor(amplitude, state.plotRange) };
}

/** 円が表示範囲を超えるときだけ広げる。操作中に縮尺が往復しないよう、自動では狭めない。 */
const rangeFor = (radius, current) => (radius > current * 0.95 ? PLOT_RANGES.at(-1) : current);

export const setPlotRange = (state, plotRange) => ({ ...state, plotRange });

/** 周波数を変える。現在の位相が連続するように、現在の時刻と位相を新しい基準にする。 */
export function setFrequency(state, value) {
  const frequency = clamp(value, state.mode === 'compare' ? { min: 0, max: LIMITS.frequency.max } : LIMITS.frequency);
  if (frequency === state.frequency) return state;
  if (state.mode === 'compare' || state.time === 0) return { ...state, frequency };
  return { ...rebase(state, currentPhase(state)), frequency };
}

/** 初期位相 φ（度）を変える。基準は t₀ = 0、θ₀ = φ に戻る。 */
export function setInitialPhase(state, degrees) {
  const initialPhase = clamp(degrees, LIMITS.phase);
  return { ...state, initialPhase, refTime: 0, refPhase: toRadians(initialPhase) };
}

/**
 * 現在のベクトルを指定の角度に向けて、一時停止する。
 * 比較モードでは +f と −f の関係を保つため、ベクトルがその角度になる最も近い時刻へ移る。
 */
export function setCurrentPhase(state, theta) {
  const paused = { ...state, playing: false };
  if (state.mode === 'compare' && state.frequency !== 0) {
    let time = state.time + wrapSigned(theta - currentPhase(state)) / (TAU * state.frequency);
    if (time < -1e-9) time += 1 / state.frequency;
    return { ...paused, time: Math.max(0, time) };
  }
  if (state.mode === 'compare') return setInitialPhase(paused, (normalizeAngle(theta) * 360) / TAU);
  return rebase(paused, theta);
}

export function setIQ(state, { i = state.i, q = state.q }) {
  return { ...state, i: clamp(i, LIMITS.i), q: clamp(q, LIMITS.q) };
}

export const setSpeed = (state, value) => ({ ...state, speed: clamp(value, LIMITS.speed) });

export const setPlaying = (state, playing) => ({ ...state, playing: playing && state.mode !== 'input' });

export const seek = (state, time) => ({ ...state, playing: false, time: Math.max(0, time) });

/** 時刻を TIME_STEP の倍数の位置へ 1 つ動かす。 */
export function step(state, direction) {
  const position = state.time / TIME_STEP;
  const next = direction > 0 ? Math.floor(position + 1e-6) + 1 : Math.ceil(position - 1e-6) - 1;
  return seek(state, next * TIME_STEP);
}

/** 時刻 0 に戻して止める。基準は初期位相 φ に戻り、パラメータの設定値は残る。 */
export const reset = (state) => setInitialPhase(seek(state, 0), state.initialPhase);

/** 実時間で elapsed 秒経過したときの状態。再生速度は時刻の進み方だけを変える。 */
export const advance = (state, elapsed) =>
  state.playing ? { ...state, time: state.time + elapsed * state.speed } : state;

/** シーク欄の右端の時刻。再生が続くと SEEK_SPAN ずつ延びる。 */
export const seekLimit = (state) => SEEK_SPAN * Math.max(1, Math.ceil(state.time / SEEK_SPAN));

/** 画面に渡す信号の値。描画、数値、数式はすべてこの値から作る。 */
export function snapshot(state) {
  if (state.mode === 'input') {
    const { i, q } = state;
    const { amplitude, phase } = fromIQ(i, q);
    const signal = { amplitude, frequency: 0, refTime: 0, refPhase: phase ?? 0 };
    return { ...state, ...signal, signal, theta: signal.refPhase, i, q, restored: { amplitude, phase }, mirror: null };
  }
  const { amplitude, frequency, refTime, refPhase } = state;
  const signal = { amplitude, frequency, refTime, refPhase };
  return { ...state, signal, ...valuesAt(signal, state.time), mirror: state.mode === 'compare' ? mirrorOf(signal, state.time) : null };
}

function valuesAt(signal, time) {
  const theta = phaseAt(signal, time);
  const { i, q } = toIQ(signal.amplitude, theta);
  return { theta, i, q, restored: fromIQ(i, q) };
}

/** 周波数の符号だけを反転した信号。 */
function mirrorOf(signal, time) {
  const mirrored = { ...signal, frequency: -signal.frequency + 0 };
  return { signal: mirrored, ...valuesAt(mirrored, time) };
}
