/** 数値を表示用の文字列にする。負号には U+2212（−）を使う。 */
import { normalizeAngle, toDegrees } from './model.js';

const withMinus = (text) => text.replace('-', '−');

/** 小数点以下を固定した表示。丸めて 0 になる負の数の負号は除く。 */
export function fixed(value, digits = 4) {
  const text = value.toFixed(digits);
  return Number(text) === 0 ? text.replace('-', '') : withMinus(text);
}

/** 末尾の 0 を省いた表示。 */
export function short(value, digits = 4) {
  return withMinus(String(Number(value.toFixed(digits)) + 0));
}

/** 度の表示。整数なら「45°」、それ以外は小数第 1 位まで。折り返しはしない。 */
export function degrees(radians) {
  const value = toDegrees(radians);
  const rounded = Math.round(value);
  return `${Math.abs(value - rounded) < 1e-6 ? short(rounded, 0) : fixed(value, 1)}°`;
}

/** [0°, 360°) に折り返した度の表示。 */
export function wrappedDegrees(radians) {
  const text = degrees(normalizeAngle(radians));
  return text === '360.0°' ? '0.0°' : text;
}

/** π/12 の整数倍を「3π/4」の形にする。それ以外は null を返す。 */
export function piFraction(radians) {
  const units = (radians * 12) / Math.PI;
  const rounded = Math.round(units);
  if (Math.abs(units - rounded) > 1e-6) return null;
  if (rounded === 0) return '0';
  let [numerator, denominator] = [Math.abs(rounded), 12];
  for (const factor of [2, 2, 3]) {
    if (numerator % factor === 0 && denominator % factor === 0) {
      numerator /= factor;
      denominator /= factor;
    }
  }
  return `${rounded < 0 ? '−' : ''}${numerator === 1 ? '' : numerator}π${denominator === 1 ? '' : `/${denominator}`}`;
}

/** ラジアンの表示。π の簡単な分数にならなければ小数にする。 */
export const radians = (value) => piFraction(value) ?? fixed(value);

/** 「0.7071 − j0.7071」の形の複素数。 */
export function complex(i, q) {
  const imaginary = fixed(q);
  return imaginary.startsWith('−') ? `${fixed(i)} − j${imaginary.slice(1)}` : `${fixed(i)} + j${imaginary}`;
}

/** 式に代入するときの表示。負の数を括弧で囲む。 */
export const operand = (text) => (text.startsWith('−') ? `(${text})` : text);
