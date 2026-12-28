export default {
  id: 'carving',
  title: 'カービング',
  summary: 'カービングの定義、ターンの大きさが決まる仕組み、板がずれる原因、練習の順序、向いている設定です。',
  body: `
<h2 id="define">カービングの定義</h2>
<p>カービングは、板を傾けてエッジを雪に食い込ませ、板の側面のくびれ（サイドカーブ）が描く弧に沿って曲がる滑り方です。横にずらして曲がるターンより減速が小さく、雪面には細い線が残ります。</p>
<div class="figures">
  <figure>
    <svg viewBox="0 0 240 150" role="img" aria-label="ずらすターンの跡。幅の広い帯になる"><path class="skid" d="M60 10C200 30 200 60 120 75S40 120 180 140"/></svg>
    <figcaption><b>ずらすターン</b>板が進行方向に対して横を向き、幅の広い跡が付く。速度を落とせる。</figcaption>
  </figure>
  <figure>
    <svg viewBox="0 0 240 150" role="img" aria-label="カービングターンの跡。細い線になる"><path class="carve" d="M60 10C200 30 200 60 120 75S40 120 180 140"/></svg>
    <figcaption><b>カービングターン</b>板の先端が通った線を後ろのエッジもたどり、細い跡が付く。速度が残る。</figcaption>
  </figure>
</div>

<h2 id="turn-size">ターンの大きさ</h2>
<p>横滑りがなければ、ターンの半径はサイドカーブの半径と角付け（雪面に対する板の傾き）で決まります。角付けを深くするほど、小さく曲がります。</p>
<div class="turn">
  <div>
    <label for="sidecut">サイドカーブ半径 <output id="sidecut-value" for="sidecut"></output></label>
    <input id="sidecut" type="range" min="6" max="12" step="0.5" value="8">
    <label for="tilt">角付け <output id="tilt-value" for="tilt"></output></label>
    <input id="tilt" type="range" min="0" max="75" step="5" value="45">
    <p class="radius">ターン半径<output id="radius" for="sidecut tilt"></output></p>
    <p class="note">半径 = サイドカーブ半径 × cos（角付け）。雪の変形と板のねじれを省いた計算で、実際の半径とは差が出ます。</p>
  </div>
  <svg viewBox="0 0 14 26" role="img" aria-label="ターンの弧。点線は角付け0度、実線は選んだ角付け"><path id="arc-base"/><path id="arc"/></svg>
</div>
<p class="note">点線は角付け0°の弧、実線は選んだ角付けの弧です。</p>

<h2 id="skid">板がずれる原因</h2>
<p>スノボー先生の動画は、ずれの原因を、板がエッジに乗る前に板を回してしまうことだと説明しています。直し方は、重心をターンの内側へ移して体ごと傾け、板が傾いて曲がり始めるのを待つことです。上体や後ろ足で板を回すと、テールが外へ流れます。</p>

<h2 id="body">体の使い方</h2>
<ul>
  <li>かかと側では、椅子に座るように膝と足首を曲げ、つま先をすねに近づける。</li>
  <li>つま先側では、膝を少し伸ばし、すねをブーツの前側に預ける。</li>
  <li>頭を上げて背中を伸ばす。腕や肩を振って板を回すと、エッジがずれる。</li>
</ul>
<p>上体の向きは、資料によって説明が違います。REIの記事は上体を板の向きにそろえると説明し、スノボー先生の動画は胸をノーズの方向へ向けると説明しています。ターンの途中で上体を回して板を振らない点は、どちらも同じです。前足と後ろ足を進行方向へ向ける設定では骨盤が進行方向へ向きやすく、胸をノーズへ向ける形を取りやすくなります。姿勢の作り方は<a href="#posture/direction">基本姿勢</a>、かかと側の形は<a href="#heelside">ヒールサイドターン</a>にあります。</p>

<h2 id="switching">ターンの切り替え</h2>
<p>ターンの終わりにエッジの支えを緩めると、体は遠心力でターンの外側へ運ばれ、板の反対側へ移ります。スノボー先生の動画は、この残っている遠心力を切り替えに使うと説明しています。ターンの後半で板がずれると遠心力が弱まり、体が反対側へ移りにくくなります。切り替えが遅れるときは、前のターンの後半で跡が太くなっていないかを確認します。</p>

<h2 id="practice">練習の順序</h2>
<ol>
  <li>圧雪された、幅の広い緩やかな斜面を選ぶ。氷のように硬い雪と柔らかすぎる雪は避ける。後ろから来る人を確認してから滑り出す。</li>
  <li>斜面を横切りながら片側のエッジに乗り、板をずらさずに弧を描く。かかと側、つま先側の順に行う。</li>
  <li>止まって跡を見る。線が太くなった場所で、板がずれている。</li>
  <li>跡が細くなったら、板を平らに戻して反対のエッジへ傾け、左右の弧をつなぐ。</li>
  <li>速度に慣れてから、角付けを深くする。</li>
</ol>

<h2 id="speed">速度の調整</h2>
<p>カービングは板をずらさないため、速度は弧の大きさで調整します。弧を小さくし、板が斜面を横切る向きになるまで曲がり続けると、速度が落ちます。スノボー先生の動画は、カービングにはある程度の速度が必要だと説明し、速度を落とす手段としてドリフトターンも練習するよう勧めています。混んだ斜面と狭い斜面では、ドリフトターンに切り替えます。</p>

<h2 id="setup">カービング向けの設定</h2>
<p>前後のビンディングを両方とも進行方向へ向ける「前振り」が、代表的な設定です。</p>
<div class="scroll"><table>
  <thead><tr><th>資料</th><th>前足</th><th>後ろ足</th></tr></thead>
  <tbody>
    <tr><th>Jones Snowboards</th><td class="num">24〜30°</td><td class="num">9〜15°</td></tr>
    <tr><th>＆ SNOW</th><td class="num">15〜36°</td><td class="num">6〜27°</td></tr>
    <tr><th>スノボー先生のカービング講座</th><td class="num">15°</td><td class="num">3°</td></tr>
  </tbody>
</table></div>
<p>スノボー先生の動画は、滑りやすい角度から始めるよう勧め、極端な角度は滑りの癖につながると説明しています。＆ SNOWの記事は、前足15°、後ろ足−15°ではカービングの姿勢を取りにくく、前足15°と後ろ足−3°、または前足6°と後ろ足−6°なら取れるとしています。</p>
<p>板を深く傾けるとブーツの先やかかとが雪に当たるため、板の幅とブーツの位置も合わせます。手順は<a href="#setup">セッティング</a>、向いている板は<a href="#board">板の形と選び方</a>にあります。</p>
`,
  sources: [
    { title: 'REI：How to Carve Turns on a Snowboard', url: 'https://www.rei.com/learn/expert-advice/snowboarding-carved-turns.html', note: '定義、姿勢、斜面の選び方' },
    { title: 'Jentschura、Fahrbach：Physics of Skiing', url: 'https://arxiv.org/abs/physics/0310086', note: 'ターン半径の式。スキーを対象とした論文' },
    { title: 'Jones Snowboards：スタンスの案内', url: 'https://www.jonessnowboards.com/pages/a-guide-on-how-to-find-your-snowboard-riding-stance', note: '角度' },
    { title: '＆ SNOW：10分でマスター！スノーボード カービングの姿勢', url: 'https://andsnow.jp/carving-posture/', note: 'カービングの姿勢を取れる角度' },
    { title: '＆ SNOW：セッティングの解説記事', url: 'https://andsnow.jp/setting-points/', note: '滑り方ごとの角度' },
  ],
};
