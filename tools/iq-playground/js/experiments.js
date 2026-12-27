/**
 * 実験ごとの開始時の状態。実験の文章とボタンは index.html の data-experiment の要素にある。
 * 実験を追加するときは、ここと index.html に同じ ID で書き足す。
 */
import { createState } from './state.js';

const EXPERIMENTS = {
  free: { playing: true },
  phase: {},
  amplitude: { initialPhase: 30, plotRange: 2.25 },
  frequency: { playing: true },
  sign: { mode: 'compare', time: 0.125 },
  restore: { mode: 'input', plotRange: 2.25, i: -1, q: 1 },
};

export const experimentIds = Object.keys(EXPERIMENTS);
export const startExperiment = (id) => createState(EXPERIMENTS[id]);
