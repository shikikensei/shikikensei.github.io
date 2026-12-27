import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TAU, directionOf, fromIQ, normalizeAngle, periodOf, phaseAt, phaseByAtan, quadrantOf, toDegrees, toIQ, toRadians, wrapSigned,
} from '../js/model.js';

const near = (actual, expected, message) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${message ?? ''} 期待値 ${expected}、実際 ${actual}`);

describe('振幅と位相から I と Q を求める', () => {
  for (const [amplitude, degrees, i, q] of [
    [1, 0, 1, 0],
    [1, 30, Math.sqrt(3) / 2, 0.5],
    [1, 45, Math.SQRT1_2, Math.SQRT1_2],
    [1, 90, 0, 1],
    [1, 180, -1, 0],
    [1, 270, 0, -1],
    [1, 360, 1, 0],
    [2, 0, 2, 0],
  ]) {
    test(`A = ${amplitude}、θ = ${degrees}°`, () => {
      const point = toIQ(amplitude, toRadians(degrees));
      near(point.i, i, 'I');
      near(point.q, q, 'Q');
    });
  }
});

describe('I と Q から振幅と位相を復元する', () => {
  test('全周で I² + Q² = A² が成り立ち、元の振幅と位相に戻る', () => {
    for (const amplitude of [0.01, 0.5, 1, 2]) {
      for (let degrees = -720; degrees <= 720; degrees += 7.5) {
        const theta = toRadians(degrees);
        const { i, q } = toIQ(amplitude, theta);
        near(i * i + q * q, amplitude ** 2, 'I² + Q²');
        const restored = fromIQ(i, q);
        near(restored.amplitude, amplitude, 'A');
        near(wrapSigned(restored.phase - theta), 0, `θ = ${degrees}°`);
      }
    }
  });

  test('振幅 0 の位相は null になる', () => {
    assert.deepEqual(fromIQ(0, 0), { amplitude: 0, phase: null });
    assert.deepEqual(fromIQ(-0, -0), { amplitude: 0, phase: null });
  });

  test('負の I 軸上の位相は、Q が −0 でも +180° になる', () => near(fromIQ(-1, -0).phase, Math.PI));

  test('atan は向かい合う象限を区別できず、atan2 は区別できる', () => {
    near(phaseByAtan(1, 1), phaseByAtan(-1, -1));
    near(toDegrees(fromIQ(1, 1).phase), 45);
    near(toDegrees(fromIQ(-1, -1).phase), -135);
    assert.equal(phaseByAtan(0, 1), null);
  });

  test('象限を判定する', () => {
    const points = [[1, 1], [-1, 1], [-1, -1], [1, -1], [0, 1], [0, 0]];
    assert.deepEqual(points.map(([i, q]) => quadrantOf(i, q)), [1, 2, 3, 4, 0, 0]);
  });
});

describe('周波数と回転', () => {
  const signal = (frequency, refPhase = 0) => ({ frequency, refTime: 0, refPhase });

  test('正の周波数では位相が増え、負の周波数では減る', () => {
    near(phaseAt(signal(1), 0.125), Math.PI / 4);
    near(phaseAt(signal(-1), 0.125), -Math.PI / 4);
    assert.deepEqual([3, -0.5, 0, -0].map(directionOf), [1, -1, 0, 0]);
  });

  test('初期位相 0 の正負の周波数では、I が等しく Q の符号が逆になる', () => {
    for (let time = 0; time < 2; time += 0.037) {
      const [plus, minus] = [1, -1].map((frequency) => toIQ(1, phaseAt(signal(frequency), time)));
      near(plus.i, minus.i);
      near(plus.q, -minus.q);
    }
  });

  test('周波数 0 では位相が変わらず、周期は null になる', () => {
    assert.equal(phaseAt(signal(0, 1.2), 100), 1.2);
    assert.equal(periodOf(0), null);
    assert.equal(periodOf(-4), 0.25);
  });

  test('角度の折り返し', () => {
    near(normalizeAngle(-TAU / 4), (3 * TAU) / 4);
    assert.equal(normalizeAngle(TAU), 0);
    assert.equal(normalizeAngle(-1e-12), 0);
    near(wrapSigned((3 * TAU) / 4), -TAU / 4);
    near(wrapSigned(Math.PI), Math.PI);
  });
});
