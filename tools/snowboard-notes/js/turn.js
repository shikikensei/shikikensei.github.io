/**
 * 横滑りのないカービングターンの半径（m）。R = サイドカーブ半径 × cos(角付けの角度)。
 * 雪の変形と板のねじれを省いた幾何学の模型。出典は README.md にある。
 * @param {number} sidecut サイドカーブ半径（m）
 * @param {number} tilt 雪面に対する板の傾き（度）
 */
export function turnRadius(sidecut, tilt) {
  return sidecut * Math.cos((tilt * Math.PI) / 180);
}
