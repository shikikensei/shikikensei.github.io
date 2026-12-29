/** チェック項目の value は保存データに入る。公開後は変えず、項目を消すときも別の項目に使い回さない。 */
const item = (value, label, note = '') =>
  `<li><label><input type="checkbox" value="${value}"><span>${label}${note && `<small>${note}</small>`}</span></label></li>`;

const list = (items) => `<ul class="check" data-check>${items.map((entry) => item(...entry)).join('')}</ul>`;

export default {
  id: 'packing',
  title: '持ち物',
  summary: '滑りに行く日の持ち物と、出発前に確認することのチェックリストです。',
  body: `
<h2 id="use">チェックの使い方</h2>
<p>準備できたものにチェックを付けます。チェックの状態は、この端末のブラウザに保存されます。次に行くときは、下のボタンですべて外してから使います。</p>
<div class="check-bar"><span data-check-count role="status"></span><button type="button" data-check-reset>チェックをすべて外す</button></div>

<h2 id="before">出発前に確認すること</h2>
${list([
  ['weather', '天気と、スキー場の営業状況'],
  ['insurance', 'けがと賠償に備える保険', '消費者庁は、行く前に加入を検討するよう勧めている'],
  ['wax', 'ワックスの状態', '簡易ワックスは前日に塗る'],
  ['screws', 'ビンディングのビスの緩み'],
])}

<h2 id="gear">道具</h2>
${list([
  ['board', '板とビンディング'],
  ['boots', 'ブーツ'],
  ['leash', '流れ止め（リーシュコード）', 'リフトに乗るときに着ける'],
  ['case', '板とブーツのケース'],
  ['driver', '3番のプラスドライバー', 'ビスの締め直しに使う'],
  ['simple-wax', '簡易ワックス', '昼の塗り直しに使う'],
])}

<h2 id="wear">身に着けるもの</h2>
${list([
  ['outer', 'ジャケットとパンツ'],
  ['base', '肌着', '綿を避け、化学繊維かメリノウールにする'],
  ['mid', '中間着', '脱ぎ着で温度を調整する'],
  ['socks', 'スノーボード用の靴下', '替えも用意する'],
  ['gloves', 'グローブ', '濡れたときの替えも用意する'],
  ['goggle', 'ゴーグル', '天候に合うレンズにする'],
  ['helmet', 'ヘルメットか帽子'],
  ['neck', 'ネックウォーマー'],
  ['wrist', '手首のガード'],
  ['pads', '尻のパッド、膝のプロテクター'],
])}

<h2 id="carry">持ち歩くもの</h2>
${list([
  ['ticket', 'リフト券のケース'],
  ['money', '現金とカード'],
  ['id', '健康保険の資格を確認できるもの', 'けがをしたときに使う'],
  ['phone', 'スマートフォン', '寒いと電池が早く減る。体に近いポケットに入れる'],
  ['sunscreen', '日焼け止めとリップクリーム'],
  ['drink', '飲み物と軽食'],
])}

<h2 id="after">帰りと車</h2>
${list([
  ['clothes', '着替えとタオル'],
  ['bag', '濡れたものを入れる袋'],
  ['shoes', '運転用の靴'],
  ['tires', '冬用タイヤかチェーン', '車で行く場合'],
  ['brush', '車の雪を落とすブラシ', '車で行く場合'],
])}
<p>ウェアの選び方は<a href="#wear">ウェアと小物</a>、板の準備は<a href="#care-when">メンテナンスの時期ごとの作業</a>にあります。</p>
`,
  sources: [
    { title: '全国スキー安全対策協議会：スノースポーツ安全基準', url: 'http://www.nikokyo.or.jp/files/libs/155/202103111113246385.pdf', note: '流れ止め、ヘルメットか帽子。2013年10月改定' },
    { title: '消費者庁：スノースポーツ中の事故に注意', url: 'https://www.caa.go.jp/policies/policy/consumer_safety/caution/caution_074', note: '保険。2023年12月26日公表' },
  ],
};
