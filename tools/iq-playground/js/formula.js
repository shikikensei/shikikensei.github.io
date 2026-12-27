/**
 * 現在の値を代入した数式。1 行を { text, kind } の配列で表す。
 * kind は色の意味（i、q、z）で、画面側で色に変える。kind のない部分は通常の文字色になる。
 */
import { phaseByAtan, wrapSigned } from './model.js';
import { degrees, fixed, operand, radians, short, wrappedDegrees } from './format.js';
import { isRebased } from './state.js';

const plain = (text) => ({ text });
const I = (text) => ({ text, kind: 'i' });
const Q = (text) => ({ text, kind: 'q' });
const Z = (text) => ({ text, kind: 'z' });

/** @returns {{ title: string, lines: { text: string, kind?: string }[][] }[]} */
export function formulaBlocks(view) {
  if (view.mode === 'input') return [restoreBlock(view, '振幅と位相の復元'), atanBlock(view)];
  if (view.mirror) {
    return [
      ...signalBlocks(view, '₊', view.signal, '正の周波数'),
      ...signalBlocks({ ...view, ...view.mirror }, '₋', view.mirror.signal, '負の周波数'),
    ];
  }
  return [...signalBlocks(view, '', view.signal), restoreBlock(view, 'IとQからの復元')];
}

function signalBlocks(view, mark, signal, name = '') {
  const label = name && `${name}の`;
  const { amplitude, frequency, refTime, refPhase } = signal;
  const rebased = isRebased(view);
  const time = rebased ? `(${short(view.time)} − ${short(refTime)})` : short(view.time);
  // 初期位相は 0〜360° の設定値を、そのままラジアンで代入する。
  const angle = wrappedDegrees(view.theta);
  const phase = [
    [Z(`θ${mark}`), plain(rebased ? ' = 2πf(t − t₀) + θ₀' : ' = 2πft + φ')],
    [plain(`  = 2π × ${operand(short(frequency))} × ${time} + ${radians(refPhase)}`)],
    [plain('  = '), Z(`${radians(view.theta)} rad`)],
    [plain('  = '), Z(degrees(view.theta))],
  ];
  if (degrees(view.theta) !== angle) phase.push([plain('  → '), Z(angle), plain('（360°ごとに同じ向き）')]);
  const A = short(amplitude);
  return [
    { title: `${label}瞬時位相`, lines: phase },
    {
      title: `${label}I成分とQ成分`,
      lines: [
        [I(`I${mark}`), plain(' = A cos θ')],
        [plain(`  = ${A} × cos(`), Z(angle), plain(')')],
        [plain('  = '), I(fixed(view.i))],
        [Q(`Q${mark}`), plain(' = A sin θ')],
        [plain(`  = ${A} × sin(`), Z(angle), plain(')')],
        [plain('  = '), Q(fixed(view.q))],
      ],
    },
  ];
}

function restoreBlock({ i, q, restored }, title) {
  const [iText, qText] = [fixed(i), fixed(q)];
  const lines = [
    [Z('A'), plain(' = √('), I('I'), plain('² + '), Q('Q'), plain('²)')],
    [plain('  = √('), I(operand(iText)), plain('² + '), Q(operand(qText)), plain('²)')],
    [plain('  = '), Z(fixed(restored.amplitude))],
    [Z('θ'), plain(' = atan2('), Q('Q'), plain(', '), I('I'), plain(')')],
    [plain('  = atan2('), Q(qText), plain(', '), I(iText), plain(')')],
  ];
  if (restored.phase === null) {
    lines.push([plain('  = '), Z('未定義'), plain('（振幅0）')]);
  } else {
    lines.push([plain('  = '), Z(degrees(restored.phase))]);
    if (restored.phase < 0) lines.push([plain('  → '), Z(wrappedDegrees(restored.phase)), plain('（0〜360°の表記）')]);
  }
  return { title, lines };
}

function atanBlock({ i, q, restored }) {
  const byAtan = phaseByAtan(i, q);
  const lines = [
    [plain('atan('), Q('Q'), plain('/'), I('I'), plain(')')],
    [plain('  = atan('), Q(fixed(q)), plain(' / '), I(operand(fixed(i))), plain(')')],
  ];
  if (byAtan === null) {
    lines.push([plain('  = 計算できない（I = 0 で割ることになる）')]);
  } else {
    lines.push([plain(`  = ${degrees(byAtan)}`)]);
    const error = Math.abs(wrapSigned(byAtan - restored.phase));
    lines.push([plain(error < 1e-9 ? 'atan2の結果と一致する' : 'atan2の結果と180°ずれる')]);
  }
  return { title: 'atanで計算した場合', lines };
}
