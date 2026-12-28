export default {
  id: 'care',
  title: 'メンテナンス',
  summary: '板の手入れを、シーズンイン前、滑る日、シーズンオフ、保管中の時期ごとにまとめています。',
  body: `
<h2 id="year">1年の手入れ</h2>
<p>月は本州のスキー場に通う場合の目安です。滑り始めと滑り納めの日に合わせてずらします。</p>
<div class="year">
  <span>10月</span><span>11</span><span>12</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span>
  <b class="pre">古いワックスを剥がして塗り直す</b>
  <b class="ride">滑った日に拭いて乾かし、3回ごとにワックス</b>
  <b class="end">汚れを落として厚く塗る</b>
  <b class="rest">塗ったまま室内で保管</b>
</div>

<h2 id="when">時期ごとの作業</h2>
<div class="when">
  <header><h3>シーズンイン前</h3><p>10月から11月</p></header>
  <ol>
    <li>保管用に塗ったワックスを剥がす。</li>
    <li>滑走面の傷と、エッジの錆、欠けを確認する。</li>
    <li>クリーニングを兼ねたホットワックスで、滑走面の汚れを取る。</li>
    <li>ベースワックスを塗る。回数と色の例は<a href="#tune-pretune">ワックスとチューンナップ</a>にある。</li>
    <li>ビンディングを付け、ビスを手回しのドライバーで締める（<a href="#setup-mount">取り付けの手順</a>）。ストラップとラチェットの傷みも確認する。</li>
    <li>ブーツを履き、インナーのへたりと靴底の剥がれを確認する。</li>
  </ol>
</div>
<div class="when">
  <header><h3>滑る前</h3><p>毎回</p></header>
  <ul>
    <li>ビンディングのビスに緩みがないか確認する。</li>
    <li>滑走面とエッジに大きな傷がないか見る。</li>
    <li>簡易ワックスを使う場合は、前日に塗る（<a href="#tune-simple">簡易ワックスの手順</a>）。</li>
  </ul>
</div>
<div class="when">
  <header><h3>滑った後</h3><p>毎回、5分ほど</p></header>
  <ol>
    <li>雪を落とし、タオルで水分を拭く。錆びやすいエッジは念入りに拭く。</li>
    <li>帰宅したらケースから出し、直射日光の当たらない風通しのよい場所で乾かす。</li>
    <li>ブーツを開き、インナーまで乾かす。</li>
    <li>滑走面のえぐれとエッジの欠けを確認する。</li>
  </ol>
</div>
<div class="when">
  <header><h3>滑走3回ごと</h3><p>シーズン中</p></header>
  <ul>
    <li>ベースワックスを1回塗り、その上に滑走ワックスを塗る。</li>
    <li>滑走面が白く毛羽立って見えたら、3回を待たずに塗る。</li>
    <li>エッジの錆を落とす。引っかかりや欠けは、早めに直すか店に出す。</li>
  </ul>
</div>
<div class="when">
  <header><h3>シーズンオフ</h3><p>滑り納めの直後<br>3月から4月</p></header>
  <ol>
    <li>スタンス幅、角度、使っている穴の位置を控える。メモを取るか、板にマスキングテープで印を付ける。</li>
    <li>ビンディングを外す。付けたままにすると、ビスの張力で板が変形したり、板の表面に跡が残ったりする。</li>
    <li>滑走面、エッジ、板の表面の汚れを落とす。リムーバーは滑走面に薄く伸ばし、少し置いてから、滑る方向に拭き取る。</li>
    <li>エッジの錆を錆取りゴムで落とす。</li>
    <li>ベースワックスを、滑走面の全体とエッジの側面まで厚く塗る。剥がさずに残し、滑走面の酸化とエッジの錆を防ぐ。</li>
    <li>完全に冷めてから、乾いたきれいなケースに入れるか、紙で包む。</li>
  </ol>
</div>
<div class="when">
  <header><h3>保管中</h3><p>5月から9月</p></header>
  <ul>
    <li>直射日光が当たらず、湿度の低い室内に置く。夏の車内と屋外の物置は、高温で板が変形するおそれがある。</li>
    <li>板を寝かせて、上に荷物を載せない。</li>
    <li>大きな傷の修理やチューンナップは、この間に店へ出す。</li>
  </ul>
</div>

<h2 id="storage">保管で避けること</h2>
<p>スノボー先生の動画は、板を傷める保管として次の3つを挙げています。</p>
<ul>
  <li>濡れたままケースに入れる。</li>
  <li>ビンディングのビスを締めたままにする。</li>
  <li>エッジの錆止めをしない。春の雪の汚れが付いたままだと、錆びやすい。</li>
</ul>
<p>時間が取れない場合に最低限行うこととして、同じ動画は、ケースから出す、ビスを緩めるか外す、水で洗う、乾かす、エッジに錆止めをする、乾いた場所に置く、の6つを挙げています。ビンディングを外さない場合も、ビスを緩めるだけで板への負担が減ります。</p>
<p>＆ SNOWの記事は、保管用のワックスにフッ素入りのものを使わないよう勧めています。ブーツの片付けは<a href="#boots-dry">ブーツの乾かし方と保管</a>にあります。</p>

<h2 id="dirt">春の汚れ</h2>
<p>春に板が滑らなくなる原因は、滑走面に付いた汚れです。スノボー先生の動画は、汚れの元として、木の樹液、圧雪車の油、黄砂を挙げています。コースの端は、汚れがたまりやすい場所です。</p>
<ul>
  <li>スクレーパーとブラシで、汚れを含んだ古いワックスを取る。</li>
  <li>リムーバーで拭く。ワックスも一緒に落ちるため、拭いた後に塗り直す。</li>
  <li>リキッドワックスを塗り、汚れを浮かせて拭き取る。</li>
</ul>
<p>春の雪での滑り方は<a href="#terrain-spring">斜面と雪質の春の雪</a>にあります。</p>

<h2 id="wax">ワックスを塗る時期</h2>
<div class="scroll"><table class="wide">
  <thead><tr><th>種類</th><th>役割</th><th>塗る時期</th></tr></thead>
  <tbody>
    <tr><th>クリーニング</th><td>柔らかいワックスを溶かし、滑走面の汚れを浮かせて取る</td><td>シーズンイン前、シーズンオフ、汚れが目立つとき</td></tr>
    <tr><th>ベース</th><td>滑走面に染み込ませ、滑走ワックスの下地と保護膜にする</td><td>シーズンイン前、滑走3回ごと、シーズンオフ</td></tr>
    <tr><th>滑走</th><td>雪温と雪質に合わせて選び、滑りをよくする</td><td>滑る前日まで</td></tr>
  </tbody>
</table></div>
<p>ワックスの形と塗り方は<a href="#tune">ワックスとチューンナップ</a>にあります。</p>

<h2 id="shop">店に頼む目安</h2>
<ul>
  <li>滑走面の傷が深く、芯材が見えている。水が入ると直せなくなるため、滑るのをやめて持ち込む。</li>
  <li>エッジが欠けている、または曲がっている。</li>
  <li>滑走面が平らでない。中央が膨らんだ板は、エッジを研ぐ前に面を平らにする必要がある。</li>
</ul>
`,
  sources: [
    { title: 'ガリウム：チューンナップガイド', url: 'https://www.galliumwax.co.jp/tuneup/tuneup_alpin/', note: 'ワックスの手順、エッジ、傷の補修' },
    { title: 'Burton：How to Wax a Snowboard', url: 'https://www.burton.com/en-us/blogs/the-burton-blog/how-to-wax-snowboard', note: '3回ごとの目安' },
    { title: 'Burton：スノーボードギアの正しい保管方法', url: 'https://jp.burton.com/ja-jp/blogs/news/burton-snowboard-gear-maintenance-jp' },
    { title: 'MOJANE：長期保管の為のホットワクシング', url: 'https://mojane.com/tune-up/tuneup', note: '塗ったままの保管' },
    { title: 'スノボラボ：オフシーズンの保管', url: 'http://kouzo.jp/snowboardlab/how-to-strage', note: 'ビンディングを外す理由' },
    { title: 'SURF&SNOW：シーズンオフのメンテナンス', url: 'https://surfsnow.jp/article/howto/other/detail/maintenance/', note: '保管場所' },
    { title: 'Seppa Shapes：パウダーボードのメンテナンス方法', url: 'https://seppashapes.jp/blogs/journal/powder-board-maintenance', note: '滑った後の手入れ' },
    { title: 'evo：How to Wax a Snowboard', url: 'https://www.evo.com/guides/how-to-wax-snowboard', note: 'ワックスが切れた見た目' },
    { title: '＆ SNOW：スノーボードの正しい片付け方', url: 'https://andsnow.jp/snowboard-tidyingup/', note: '設定の控え方、保管用のワックス' },
  ],
};
