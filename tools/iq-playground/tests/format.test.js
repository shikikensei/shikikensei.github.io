import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { complex, degrees, fixed, piFraction, radians, short, wrappedDegrees } from '../js/format.js';
import { formulaBlocks } from '../js/formula.js';
import { createState, seek, setAmplitude, setFrequency, snapshot } from '../js/state.js';
import { toRadians } from '../js/model.js';

const textOf = (state) =>
  formulaBlocks(snapshot(state)).flatMap(({ lines }) => lines.map((line) => line.map(({ text }) => text).join('')));

describe('数値の表示', () => {
  test('丸めて 0 になる負の数に負号を付けない', () => {
    assert.equal(fixed(-0.00001), '0.0000');
    assert.equal(fixed(-0), '0.0000');
    assert.equal(short(-0.00001), '0');
    assert.equal(degrees(-1e-9), '0°');
    assert.equal(complex(-1e-17, -1e-17), '0.0000 + j0.0000');
  });

  test('複素数の虚部の符号を演算子にする', () => {
    assert.equal(complex(Math.SQRT1_2, Math.SQRT1_2), '0.7071 + j0.7071');
    assert.equal(complex(-1, -0.5), '−1.0000 − j0.5000');
  });

  test('角度を 0° 以上 360° 未満で表示する', () => {
    assert.equal(wrappedDegrees(toRadians(405)), '45°');
    assert.equal(wrappedDegrees(toRadians(-90)), '270°');
    assert.equal(wrappedDegrees(toRadians(359.99)), '0.0°');
    assert.equal(wrappedDegrees(toRadians(30.25)), '30.3°');
  });

  test('π の分数にする', () => {
    const inputs = [0, 45, 30, 90, 180, 270, 405, -45, 15];
    assert.deepEqual(inputs.map((value) => piFraction(toRadians(value))), ['0', 'π/4', 'π/6', 'π/2', 'π', '3π/2', '9π/4', '−π/4', 'π/12']);
    assert.equal(piFraction(1), null);
    assert.equal(radians(1), '1.0000');
  });
});

describe('数式', () => {
  test('A = 1、f = 1 Hz、t = 0.125 s、φ = 0° の計算過程', () => {
    const lines = textOf(seek(createState(), 0.125));
    for (const expected of ['θ = 2πft + φ', '  = 2π × 1 × 0.125 + 0', '  = π/4 rad', '  = 45°', '  = 1 × cos(45°)', '  = 0.7071']) {
      assert.ok(lines.includes(expected), expected);
    }
  });

  test('周波数を途中で変えると、基準時刻と基準位相を使う式になる', () => {
    const state = seek(setFrequency(seek(createState(), 0.25), 2), 0.375);
    const lines = textOf(state);
    for (const expected of ['θ = 2πf(t − t₀) + θ₀', '  = 2π × 2 × (0.375 − 0.25) + π/2', '  = π rad', '  = 180°']) {
      assert.ok(lines.includes(expected), expected);
    }
  });

  test('比較モードでは両方の周波数の式を示す', () => {
    const lines = textOf(createState({ mode: 'compare', time: 0.125 }));
    for (const expected of ['  = 2π × 1 × 0.125 + 0', '  = 2π × (−1) × 0.125 + 0', '  = −45°', '  → 315°（360°ごとに同じ向き）']) {
      assert.ok(lines.includes(expected), expected);
    }
  });

  test('直接入力では atan と atan2 の結果を示す', () => {
    const lines = textOf(createState({ mode: 'input', i: -1, q: -1 }));
    for (const expected of ['  = −135°', '  = 45°', 'atan2の結果と180°ずれる']) assert.ok(lines.includes(expected), expected);
  });

  test('振幅 0 では復元位相を未定義とし、NaN と負の 0 を出さない', () => {
    for (const state of [setAmplitude(seek(createState(), 0.4), 0), createState({ mode: 'input', i: 0, q: 0 })]) {
      const text = textOf(state).join('\n');
      assert.match(text, /未定義/);
      assert.doesNotMatch(text, /NaN|Infinity|−0\.0000/);
    }
  });
});
