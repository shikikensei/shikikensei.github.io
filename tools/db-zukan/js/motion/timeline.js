/** 時刻から進み具合を求める計算。どの場面も時刻だけで決まるため、再生位置を前後に動かせる。 */

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (a, b, p) => a + (b - a) * p;

/** start 秒から end 秒までを 0〜1 で返す。 */
export const linear = (t, start, end) => clamp((t - start) / (end - start));

/** linear と同じ範囲を、動き始めと止まり際をなめらかにして返す。 */
export function ramp(t, start, end) {
  const p = linear(t, start, end);
  return p * p * (3 - 2 * p);
}

/** start 秒から end 秒まで見え、前後 fade 秒で現れて消える濃さ。 */
export const visible = (t, start, end, fade = 0.25) =>
  Math.min(linear(t, start, start + fade), 1 - linear(t, end - fade, end));

/** 場面ごとの開始時刻と合計の長さ。 */
export function schedule(steps) {
  const starts = [];
  let duration = 0;
  for (const { sec } of steps) {
    starts.push(duration);
    duration += sec;
  }
  return { starts, duration };
}

/** 時刻 t に表示する場面の番号。 */
export const stepAt = (starts, t) => Math.max(0, starts.findLastIndex((start) => t >= start));

/** 秒を「0:08」の形にする。 */
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
