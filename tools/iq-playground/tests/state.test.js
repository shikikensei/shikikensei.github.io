import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  advance, createState, isRebased, reset, seek, seekLimit, setAmplitude, setCurrentPhase, setFrequency, setInitialPhase, setIQ,
  setPlaying, setSpeed, snapshot, step,
} from '../js/state.js';
import { toRadians, wrapSigned } from '../js/model.js';
import { experimentIds, startExperiment } from '../js/experiments.js';

const near = (actual, expected, message) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${message ?? ''} 期待値 ${expected}、実際 ${actual}`);
const sameAngle = (actual, expected) => near(wrapSigned(actual - expected), 0);

describe('再生', () => {
  /** 指定のフレーム間隔で、信号の時刻が 1.5 秒進むまで再生する。 */
  const play = (speed, frame) => {
    let state = setPlaying(setSpeed(createState({ frequency: 1.3 }), speed), true);
    const count = Math.round(1.5 / speed / frame);
    for (let k = 0; k < count; k += 1) state = advance(state, frame);
    return snapshot(state);
  };

  test('再生速度とフレーム間隔を変えても、同じ時刻の I と Q は変わらない', () => {
    const expected = snapshot(seek(createState({ frequency: 1.3 }), 1.5));
    for (const [speed, frame] of [[0.25, 1 / 60], [2, 1 / 60], [0.05, 1 / 30], [1, 1 / 120]]) {
      const actual = play(speed, frame);
      near(actual.i, expected.i, `${speed}倍`);
      near(actual.q, expected.q, `${speed}倍`);
    }
  });

  test('一時停止中は時刻が進まない', () => assert.equal(advance(createState(), 1).time, 0));

  test('ステップは一定の間隔の時刻に止まり、0 より前に戻らない', () => {
    near(step(seek(createState(), 0.03), 1).time, 0.05);
    near(step(seek(createState(), 0.03), -1).time, 0.025);
    near(step(step(createState(), 1), 1).time, 0.05);
    assert.equal(step(createState(), -1).time, 0);
  });

  test('シーク欄の右端は、再生時刻に応じて延びる', () => {
    assert.deepEqual([0, 10, 10.1].map((time) => seekLimit({ time })), [10, 10, 20]);
  });
});

describe('周波数と位相の変更', () => {
  const running = seek(createState({ initialPhase: 20 }), 0.4);

  test('周波数を変えても現在の位相が連続し、その後は新しい周波数で進む', () => {
    const before = snapshot(running);
    const changed = setFrequency(running, -3);
    sameAngle(snapshot(changed).theta, before.theta);
    assert.equal(changed.refTime, 0.4);
    sameAngle(snapshot(seek(changed, 0.5)).theta, before.theta - 2 * Math.PI * 3 * 0.1);
  });

  test('周波数を続けて変えても位相がずれない', () => {
    let state = running;
    for (const frequency of [2, 0, -5, 0.1, 1]) state = setFrequency(state, frequency);
    sameAngle(snapshot(state).theta, snapshot(running).theta);
  });

  test('周波数 0 では時刻が進んでも静止する', () => {
    const stopped = setFrequency(running, 0);
    near(snapshot(seek(stopped, 5)).i, snapshot(stopped).i);
    near(snapshot(seek(stopped, 5)).q, snapshot(stopped).q);
  });

  test('角度の指定は一時停止し、初期位相の設定値を変えない', () => {
    const state = setCurrentPhase({ ...running, playing: true }, toRadians(135));
    assert.equal(state.playing, false);
    assert.equal(state.initialPhase, 20);
    sameAngle(snapshot(state).theta, toRadians(135));
  });

  test('時刻 0 での角度の指定は、初期位相の変更になる', () => {
    const state = setCurrentPhase(createState(), toRadians(45));
    near(state.initialPhase, 45);
    assert.equal(isRebased(state), false);
  });

  test('初期位相の変更とリセットで、基準が t₀ = 0、θ₀ = φ に戻る', () => {
    const changed = setFrequency(running, 2);
    assert.equal(isRebased(changed), true);
    for (const state of [reset(changed), setInitialPhase(changed, 20)]) {
      assert.equal(isRebased(state), false);
      near(state.refPhase, toRadians(20));
      assert.equal(state.frequency, 2);
    }
    assert.equal(reset(changed).time, 0);
  });

  test('範囲外の値を範囲内に収める', () => {
    assert.equal(setAmplitude(createState(), 9).amplitude, 2);
    assert.equal(setFrequency(createState(), -9).frequency, -5);
    assert.equal(setInitialPhase(createState(), 400).initialPhase, 360);
  });

  test('円が収まらない振幅では、表示範囲を広げる', () => {
    assert.equal(setAmplitude(createState(), 1).plotRange, 1.25);
    assert.equal(setAmplitude(createState(), 1.5).plotRange, 2.25);
  });
});

describe('正負の周波数の比較', () => {
  const compare = createState({ mode: 'compare', time: 0.3 });

  test('回転方向が逆で、I が等しく Q の符号が逆になる', () => {
    const { theta, i, q, mirror } = snapshot(compare);
    near(mirror.theta, -theta);
    near(mirror.i, i);
    near(mirror.q, -q);
  });

  test('周波数と角度を変えても、この関係を保つ', () => {
    for (const state of [setFrequency(compare, 2.5), setCurrentPhase(compare, toRadians(300)), setCurrentPhase(seek(compare, 0), toRadians(350))]) {
      const { i, q, mirror } = snapshot(state);
      near(mirror.i, i);
      near(mirror.q, -q);
      assert.ok(state.time >= 0);
    }
    sameAngle(snapshot(setCurrentPhase(compare, toRadians(300))).theta, toRadians(300));
  });

  test('負の周波数は設定できない', () => assert.equal(setFrequency(compare, -1).frequency, 0));
});

describe('I と Q の直接入力', () => {
  test('入力した値から振幅と位相を求める', () => {
    const view = snapshot(setIQ(createState({ mode: 'input' }), { i: -1, q: -1 }));
    near(view.amplitude, Math.SQRT2);
    near(view.restored.phase, toRadians(-135));
    assert.deepEqual([view.i, view.q], [-1, -1]);
  });

  test('再生できない', () => assert.equal(setPlaying(createState({ mode: 'input' }), true).playing, false));
});

test('振幅 0 と原点の入力で、有限でない数値が出ない', () => {
  for (const state of [setAmplitude(createState(), 0), setIQ(createState({ mode: 'input' }), { i: 0, q: 0 })]) {
    const { i, q, theta, restored, signal } = snapshot(state);
    for (const value of [i, q, theta, restored.amplitude, ...Object.values(signal)]) assert.ok(Number.isFinite(value));
    assert.equal(restored.phase, null);
  }
});

test('すべての実験の開始状態から値を計算できる', () => {
  for (const id of experimentIds) assert.ok(Number.isFinite(snapshot(startExperiment(id)).i), id);
});
