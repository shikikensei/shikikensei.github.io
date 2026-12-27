/** スライダーと数値入力を、1 つのパラメータの入力欄として扱う。 */

const format = (value) => String(Number(value.toFixed(2)) + 0);

/**
 * @param {HTMLElement} root data-param を持つ要素
 * @param {(value: number) => void} onChange
 */
export function bindParameter(root, onChange) {
  const number = root.querySelector('input[type="number"]');
  const range = root.querySelector('input[type="range"]');
  let shown = null;
  let editing = false;

  range.addEventListener('input', () => onChange(Number(range.value)));
  number.addEventListener('input', () => {
    editing = true;
    // 入力途中の空欄や範囲外の値では、信号を変えない。
    const { rangeOverflow, rangeUnderflow } = number.validity;
    if (number.value !== '' && !rangeOverflow && !rangeUnderflow) onChange(Number(number.value));
  });
  // 確定したら、範囲内に収めた値を欄に書き戻す。空欄なら元の値に戻す。
  number.addEventListener('change', () => {
    editing = false;
    if (number.value !== '') onChange(Number(number.value));
    else number.value = format(shown);
    shown = null;
  });

  return {
    /** 状態の値を欄に反映する。入力中の数値欄は書き換えない。 */
    show(value) {
      if (value === shown) return;
      range.value = value;
      if (editing) return;
      number.value = format(value);
      shown = value;
    },
    setMin(min) {
      number.min = min;
      range.min = min;
    },
  };
}
