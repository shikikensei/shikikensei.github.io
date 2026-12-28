/**
 * 例題の記録。架空のキャンプ用品レンタル店で、全ページがこの1組の記録を使う。
 * 名前、住所、料金はすべて作り物。
 */

/** 会員。 */
export const members = [
  { id: 1, name: 'アオイ', address: '北町1-2' },
  { id: 2, name: 'ソラ', address: '川辺3-4' },
  { id: 3, name: 'ミナト', address: '港通り5-6' },
  { id: 4, name: 'ヒナタ', address: '丘の上7-8' },
  { id: 5, name: 'ツムギ', address: '駅前9-1' },
  { id: 6, name: 'レン', address: '森下2-3' },
  { id: 7, name: 'カエデ', address: '東台4-5' },
  { id: 8, name: 'ナギ', address: '浜辺6-7' },
];

/**
 * 用品。specs は品物ごとに項目が違う。
 * pos は「意味の近さ」を平面に置いた模型の座標（0〜1）。計算で求めた値ではなく、
 * 用途の似た品物が近くなるように手で置いている。
 */
export const gear = [
  { id: 1, name: 'テント', price: 3000, stock: 2, note: '2人用、山でも使える軽さ', specs: { 定員: '2人', 重さ: '1.8kg', 設営時間: '10分' }, pos: [0.2, 0.72] },
  { id: 2, name: 'タープ', price: 2000, stock: 3, note: '日差しと雨をよける屋根', specs: { 広さ: '3m×3m', 支柱: '2本付き' }, pos: [0.32, 0.88] },
  { id: 3, name: '寝袋', price: 1500, stock: 4, note: '氷点下まで使える冬用', specs: { 使用できる気温: '−5℃まで', 中綿: 'ダウン' }, pos: [0.74, 0.84] },
  { id: 4, name: '断熱マット', price: 600, stock: 6, note: '地面の冷たさを通さない', specs: { 厚さ: '2cm' }, pos: [0.86, 0.7] },
  { id: 5, name: '湯たんぽ', price: 300, stock: 5, note: 'お湯を入れて使う', specs: { 容量: '1.2L', 材質: '金属' }, pos: [0.84, 0.52] },
  { id: 6, name: 'ランタン', price: 800, stock: 5, note: '充電式の照明', specs: { 明るさ: '400ルーメン', 点灯時間: '12時間', 電源: '充電式' }, pos: [0.26, 0.3] },
  { id: 7, name: 'ヘッドライト', price: 400, stock: 8, note: '頭に付ける小型の照明', specs: { 明るさ: '200ルーメン', 電源: '単4電池3本' }, pos: [0.12, 0.1] },
  { id: 8, name: '焚き火台', price: 1200, stock: 3, note: '折りたたみ式', specs: { 大きさ: '40cm', 網: '付属' }, pos: [0.7, 0.34] },
  { id: 9, name: 'ガスこんろ', price: 900, stock: 4, note: '1口、ガス缶は別売り', specs: { 火力: '2.4kW', 燃料: 'ガス缶' }, pos: [0.58, 0.18] },
  { id: 10, name: 'クーラーボックス', price: 1000, stock: 4, note: '容量30リットル', specs: { 容量: '30L', 保冷: '2日' }, pos: [0.46, 0.05] },
];

/** 貸出。fee（料金）は 1泊の料金 × 泊数。 */
export const rentals = [
  { id: 1, date: '2026-10-03', memberId: 1, gearId: 1, nights: 2, fee: 6000 },
  { id: 2, date: '2026-10-03', memberId: 1, gearId: 3, nights: 2, fee: 3000 },
  { id: 3, date: '2026-10-10', memberId: 2, gearId: 6, nights: 1, fee: 800 },
  { id: 4, date: '2026-10-17', memberId: 3, gearId: 1, nights: 1, fee: 3000 },
  { id: 5, date: '2026-11-01', memberId: 1, gearId: 8, nights: 1, fee: 1200 },
  { id: 6, date: '2026-11-08', memberId: 4, gearId: 2, nights: 2, fee: 4000 },
  { id: 7, date: '2026-11-08', memberId: 2, gearId: 9, nights: 2, fee: 1800 },
  { id: 8, date: '2026-11-22', memberId: 1, gearId: 4, nights: 3, fee: 1800 },
];

/** 同行の記録。一緒に出かけたことのある会員の番号の組で、順序に意味はない。 */
export const companions = [
  [1, 2],
  [1, 3],
  [2, 4],
  [3, 5],
  [4, 6],
  [5, 7],
  [6, 8],
  [7, 8],
];

/** 意味で探す質問。pos は gear の pos と同じ平面の座標。 */
export const searches = [
  { id: 'warm', text: '寒い夜でも暖かく眠りたい', pos: [0.79, 0.67] },
  { id: 'light', text: '暗くなってからも手元を照らしたい', pos: [0.2, 0.24] },
  { id: 'rain', text: '雨が降っても外で過ごしたい', pos: [0.3, 0.76] },
  { id: 'cook', text: '温かい料理を作りたい', pos: [0.72, 0.22] },
  { id: 'word', text: 'テント', pos: [0.25, 0.68] },
];

export const db = { members, gear, rentals, companions };
