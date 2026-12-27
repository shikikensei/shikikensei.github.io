/**
 * 複素正弦波 z(t) = A exp(jθ(t)) の計算。角度の単位はラジアン。
 * 位相は θ(t) = 2πf(t − t₀) + θ₀ で表す。t₀ = 0 のとき、θ₀ は初期位相 φ に等しい。
 */
export const TAU = 2 * Math.PI;

export const toRadians = (degrees) => (degrees * Math.PI) / 180;
export const toDegrees = (radians) => (radians * 180) / Math.PI;

/** 角度を [0, 2π) に直す。2π のごく近くは、丸め誤差とみなして 0 にする。 */
export function normalizeAngle(theta) {
  const wrapped = ((theta % TAU) + TAU) % TAU;
  return TAU - wrapped < 1e-9 ? 0 : wrapped;
}

/** 角度を (−π, π] に直す。 */
export function wrapSigned(theta) {
  const wrapped = normalizeAngle(theta);
  return wrapped > Math.PI ? wrapped - TAU : wrapped;
}

/** 時刻 t の瞬時位相（折り返さない値）。 */
export const phaseAt = ({ frequency, refTime, refPhase }, t) => TAU * frequency * (t - refTime) + refPhase;

/** 振幅と位相から I と Q を求める。 */
export const toIQ = (amplitude, theta) => ({ i: amplitude * Math.cos(theta), q: amplitude * Math.sin(theta) });

/**
 * I と Q から振幅と位相を復元する。振幅 0 では位相が決まらないため、phase を null にする。
 * @returns {{ amplitude: number, phase: number | null }} phase は (−π, π]
 */
export function fromIQ(i, q) {
  const amplitude = Math.hypot(i, q);
  if (amplitude < 1e-12) return { amplitude: 0, phase: null };
  // q が −0 のとき atan2 は −π を返すため、+0 に直す。
  return { amplitude, phase: Math.atan2(q + 0, i) };
}

/** 比較のための、atan(Q/I) で求めた位相。I = 0 では Q/I を計算できないため null を返す。 */
export const phaseByAtan = (i, q) => (i === 0 ? null : Math.atan(q / i));

/** 周期 [s]。周波数 0 では有限の周期が存在しないため null を返す。 */
export const periodOf = (frequency) => (frequency === 0 ? null : 1 / Math.abs(frequency));

/** 回転方向。1 は反時計回り、−1 は時計回り、0 は静止。 */
export const directionOf = (frequency) => Math.sign(frequency) + 0;

/** (i, q) がある象限（1〜4）。軸上と原点では 0 を返す。 */
export function quadrantOf(i, q) {
  if (i === 0 || q === 0) return 0;
  if (q > 0) return i > 0 ? 1 : 2;
  return i < 0 ? 3 : 4;
}
