export default {
  id: 'board',
  title: '板の形と選び方',
  summary: '上から見た形、横から見た反り、カタログの数値の読み方、長さと幅の目安、最初の1本の選び方です。',
  body: `
<h2 id="outline">上から見た形</h2>
<p>図の左がノーズ（進行方向の先端）です。</p>
<div class="figures">
  <figure>
    <svg viewBox="0 0 240 60" role="img" aria-label="前後が同じ形の板"><path class="board" d="M30 12Q120 22 210 12Q236 14 236 30T210 48Q120 38 30 48Q4 46 4 30T30 12Z"/><path class="feet" d="M85 14V46M155 14V46"/></svg>
    <figcaption><b>ツイン</b>前後が同じ形。後ろ向き（スイッチ）でも同じ感覚で滑れ、トリックに向く。</figcaption>
  </figure>
  <figure>
    <svg viewBox="0 0 240 60" role="img" aria-label="先端が長く後端が短い板"><path class="board" d="M44 8Q130 22 216 14Q234 16 234 30T216 46Q130 38 44 52Q4 48 4 30T44 8Z"/><path class="feet" d="M100 14V46M170 14V46"/></svg>
    <figcaption><b>ディレクショナル</b>前後の形が違い、足の位置が後ろ寄り。前向きの滑走と新雪に向く。</figcaption>
  </figure>
  <figure>
    <svg viewBox="0 0 240 60" role="img" aria-label="先端と後端が角ばった板"><path class="board" d="M18 10Q120 22 222 10Q232 10 232 18V42Q232 50 222 50Q120 38 18 50Q8 50 8 42V18Q8 10 18 10Z"/><path class="feet" d="M85 14V46M155 14V46"/></svg>
    <figcaption><b>ハンマーヘッド</b>先端を短く角ばらせ、同じ全長でも雪に接するエッジが長い。圧雪のカービングに向き、深雪では先端が埋まりやすい。</figcaption>
  </figure>
</div>
<p>スノボー先生の動画は、ディレクショナルはノーズが長く新雪で浮きやすい代わりにスイッチが滑りにくく、ツインはスイッチと回転が安定する代わりに新雪での浮きが劣ると説明しています。前後の形は同じで、足の位置や硬さの配分を前向きの滑走に合わせた板を、ディレクショナルツインと呼びます。ツインの板でも、ビンディングを後ろへずらすと、ディレクショナルに近い乗り味になります。</p>

<h2 id="profile">横から見た反り</h2>
<p>反りは実物より大きく描いています。</p>
<div class="figures">
  <figure>
    <svg viewBox="0 0 240 56" role="img" aria-label="両足の間が浮く反り"><path class="ground" d="M4 45H236"/><path class="profile" d="M10 20Q28 42 48 42Q120 14 192 42Q212 42 230 20"/></svg>
    <figcaption><b>キャンバー</b>両足の間が浮く。踏むと反発し、エッジが雪をとらえやすい。高速のカービングに向く。</figcaption>
  </figure>
  <figure>
    <svg viewBox="0 0 240 56" role="img" aria-label="両端が浮く反り"><path class="ground" d="M4 45H236"/><path class="profile" d="M10 12Q60 42 120 42Q180 42 230 12"/></svg>
    <figcaption><b>ロッカー</b>両端が浮く。引っかかりにくく、新雪で浮きやすい。硬い雪での正確さはキャンバーに劣る。</figcaption>
  </figure>
  <figure>
    <svg viewBox="0 0 240 56" role="img" aria-label="両足の間が平らな反り"><path class="ground" d="M4 45H236"/><path class="profile" d="M10 20Q26 42 46 42H194Q214 42 230 20"/></svg>
    <figcaption><b>フラット</b>両足の間が平ら。安定し、動きを予測しやすい。</figcaption>
  </figure>
  <figure>
    <svg viewBox="0 0 240 56" role="img" aria-label="両足の間が接地し、足の下が浮く反り"><path class="ground" d="M4 45H236"/><path class="profile" d="M10 16Q26 42 40 42Q66 28 92 40Q120 45 148 40Q174 28 200 42Q214 42 230 16"/></svg>
    <figcaption><b>ハイブリッド</b>キャンバーとロッカーの組み合わせ。図は中央がロッカー、足の下がキャンバーの例で、ダブルキャンバーとも呼ぶ。</figcaption>
  </figure>
</div>
<p>＆ SNOWの記事は、反りごとの特徴と現在の流通を次のように説明しています。</p>
<div class="scroll"><table class="wide">
  <thead><tr><th>反り</th><th>＆ SNOWの記事の説明</th></tr></thead>
  <tbody>
    <tr><th>キャンバー</th><td>反発が強く、安定する。エッジが引っかかりやすい</td></tr>
    <tr><th>ハイブリッドキャンバー</th><td>キャンバーを基本に、ロッカーを組み合わせた形。迷うときに勧めている</td></tr>
    <tr><th>ダブルキャンバー</th><td>しならせやすく、グラトリで人気がある。新雪で浮く。カービングの安定は劣る</td></tr>
    <tr><th>フラット</th><td>現在はほとんど見かけない</td></tr>
    <tr><th>ロッカー</th><td>2010年ごろに流行し、現在は少ない</td></tr>
  </tbody>
</table></div>

<h2 id="spec">カタログの数値</h2>
<div class="scroll"><table class="wide">
  <thead><tr><th>項目</th><th>意味</th><th>滑りへの影響</th></tr></thead>
  <tbody>
    <tr><th>有効エッジ</th><td>ターン中に雪に接するエッジの長さ</td><td>長いと安定し、短いと曲がりやすい</td></tr>
    <tr><th>サイドカーブ</th><td>側面のくびれを円とみなした半径（m）。6〜10 mが一般的</td><td>小さいと小回り、大きいと高速で安定する</td></tr>
    <tr><th>ウエスト幅</th><td>両足の間の最も細い部分の幅</td><td>細いと切り返しが速く、広いと新雪で浮き、ブーツが雪に当たりにくい</td></tr>
    <tr><th>テーパー</th><td>ノーズの幅とテールの幅の差</td><td>大きいと新雪で先端が浮き、小さいと圧雪でテールに力が伝わりやすい</td></tr>
    <tr><th>フレックス</th><td>板の硬さ。縦の曲げと、ねじれの2種類</td><td>柔らかいと扱いやすい。体重が推奨より軽いと、同じ板でも硬く感じる</td></tr>
  </tbody>
</table></div>
<p>サイドカーブとターンの大きさの関係は、<a href="#carving-turn-size">カービングのターンの大きさ</a>で試せます。</p>

<h2 id="length">長さ</h2>
<div class="scroll"><table class="wide">
  <thead><tr><th>資料</th><th>目安</th><th>調整</th></tr></thead>
  <tbody>
    <tr><th>スノボー先生</th><td>成人男性は身長−15 cm、前後5 cm。板を立てると、あごから鼻の間になる</td><td>カービングは長め、トリックは短め、初心者は短め、体重の重い人は長め</td></tr>
    <tr><th>＆ SNOW</th><td>身長−15〜20 cm、前後2 cm</td><td>初心者は目安どおりか少し短め。幅が広く全長の短い形の板は、5 cmほど短くする</td></tr>
  </tbody>
</table></div>
<p>短い板は扱いやすく、長い板は速度が出ても安定します。メーカーは板ごとに推奨体重を示しているため、身長の目安と合わないときは推奨体重に合わせます。</p>

<h2 id="width">幅とブーツのはみ出し</h2>
<p>ブーツのつま先とかかとは、板の幅からはみ出します。スノボー先生の動画は、ウエスト幅が約25 cmの板に、足の実寸27 cm（ブーツの外側の長さは約30 cm）で乗る例を挙げ、両側に1.5 cmほどずつはみ出すのは普通だと説明しています。</p>
<p>板を傾けたときにブーツが雪に当たる場合の対策として、同じ動画は次のものを挙げています。当たらない場合は、対策は要りません。</p>
<ul>
  <li>ビンディングの下にプレートを入れ、ブーツの位置を高くする。</li>
  <li>ウエスト幅が26 cm前後の、幅の広い板（ワイド）を選ぶ。</li>
  <li>ビンディングの角度を、進行方向へ増やす。</li>
</ul>
<p>確認の方法は<a href="#setup-boots">セッティングのブーツの位置</a>にあります。</p>

<h2 id="first">最初の1本</h2>
<ul>
  <li>スノボー先生の動画は、大手メーカーの初心者向けモデルを勧めている。形はツインかディレクショナルツインで、迷うときは店で相談する。</li>
  <li>＆ SNOWの記事は、反りに迷うときにハイブリッドキャンバーを勧めている。</li>
  <li>スノボー先生の動画が避けるよう勧めているのは、特定の滑り方に特化した板、上級者向けの板、メーカーの分からない格安のセット、専門店を通さない中古である。</li>
</ul>
<p>買う順序と時期は<a href="#buying">道具の買い方</a>にあります。</p>

<h2 id="base">滑走面の素材</h2>
<div class="scroll"><table class="wide">
  <thead><tr><th>素材</th><th>特徴</th></tr></thead>
  <tbody>
    <tr><th>シンタード</th><td>硬く、傷に強く、よく滑る。価格が高い。性能を出すにはホットワックスが要る</td></tr>
    <tr><th>エクストルード</th><td>価格が安く、手入れが簡単。傷が付きやすく、滑りは劣る</td></tr>
  </tbody>
</table></div>
<p>＆ SNOWの記事の説明です。同じ記事は、板の価格の差が、滑走面の素材と、芯材や補強材の違いで生じると説明しています。滑走面の素材は、買った後に変えられません。ワックスの選び方は<a href="#tune-types">ワックスとチューンナップ</a>にあります。</p>
`,
  sources: [
    { title: 'Burton：Understanding Snowboard Measurements', url: 'https://www.burton.com/en-us/blogs/the-burton-blog/snowboard-measurements', note: 'カタログの数値' },
    { title: 'Burton：Rocker Snowboard Guide', url: 'https://www.burton.com/en-us/blogs/the-burton-blog/rocker-snowboard-guide', note: '反り' },
    { title: 'Burton：スノーボード選びの基本', url: 'https://www.burton.com/blogs/news/snowboard-buying-guide-jp/', note: 'フレックス、推奨体重' },
    { title: 'Never Summer：Sidecut Radius', url: 'https://neversummer.com/blogs/snowboarding/what-is-a-snowboard-sidecut-radius', note: 'サイドカーブ' },
    { title: 'Samurai Snow Concierge：ハンマーヘッドの特徴', url: 'https://rusutsu-snowboard.com/blog/hammerhead/' },
    { title: '＆ SNOW：スノーボードの形状で滑りが変わる！違いを解説', url: 'https://andsnow.jp/snowboard-shapes/', note: '反りごとの特徴' },
    { title: '＆ SNOW：スノーボードのサイズ選びが誰でも分かる', url: 'https://andsnow.jp/snowboard-size/', note: '長さの目安' },
    { title: '＆ SNOW：スノーボードの値段で何が変わるか知っていますか?', url: 'https://andsnow.jp/snowboard-price/', note: '滑走面の素材、価格の差' },
  ],
};
