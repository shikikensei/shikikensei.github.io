export default {
  id: 'license',
  title: '資格',
  summary: '滑る技術を認定するバッジテストと、教えるための指導者資格を、団体ごとにまとめています。',
  body: `
<h2 id="overview">資格の全体像</h2>
<p>滑る技術を認定する「バッジテスト」と、教えるための「指導者資格」があります。国内ではJSBA（日本スノーボード協会）とSAJ（全日本スキー・スノーボード連盟。2026年8月に全日本スキー連盟から改称）が、それぞれ両方を設けています。指導者資格は、同じ団体のバッジテスト1級が原則として前提になります。</p>
<p class="note">2026年12月28日に各団体の規程などで確認しました。申し込む前に、受ける年度の要項を確認してください。</p>

<h2 id="badge">バッジテスト</h2>
<div class="scroll"><table class="wide">
  <thead><tr><th>項目</th><th>JSBA</th><th>SAJ</th></tr></thead>
  <tbody>
    <tr><th>級</th><td>5級〜1級</td><td>5級〜1級</td></tr>
    <tr><th>1級の前提</th><td>2級の取得と会員登録</td><td>2級の取得。年齢制限なし</td></tr>
    <tr><th>2級以下</th><td>2級は会員登録が必要。3〜5級は会員でなくても受けられる</td><td>希望する級から受けられる</td></tr>
    <tr><th>事前講習</th><td>級ごとに受講</td><td>1級は2時間</td></tr>
    <tr><th>1級の種目</th><td>ベーシックカーブのロングとショート、フリーライディング</td><td>ミドルターン、ショートターン、フリーラン</td></tr>
    <tr><th>1級の合格点</th><td>全種目の合計で70%以上、各種目60点以上</td><td>3種目の合計で210点以上（300点満点）</td></tr>
    <tr><th>1級の上</th><td>TECH.1、TECH.2、TECH.3</td><td>テクニカルプライズ、クラウンプライズ</td></tr>
  </tbody>
</table></div>
<p>種目の土台になる滑りは、<a href="#turns">ターンの基礎</a>と<a href="#carving">カービング</a>にあります。</p>

<h2 id="instructor">指導者資格</h2>
<div class="scroll"><table class="wide">
  <thead><tr><th>資格</th><th>主な条件</th></tr></thead>
  <tbody>
    <tr><th>JSBA C級</th><td>満18歳以上、バッジテスト1級、救急法講習の修了。2日間の認定講習会を受ける</td></tr>
    <tr><th>JSBA B級</th><td>C級の取得。学科と実技の試験があり、実技の前に8時間以上の講習を受ける</td></tr>
    <tr><th>JSBA A級</th><td>B級の取得と、過去3年度以内に40時間以上の指導実績</td></tr>
    <tr><th>SAJ 準指導員</th><td>受検年度の4月1日に18歳以上、前年度までに1級を取得、養成講習の修了</td></tr>
    <tr><th>SAJ 指導員</th><td>受検年度の4月1日に21歳以上、3年度前までに準指導員を取得、養成講習の修了</td></tr>
  </tbody>
</table></div>
<p>どちらも取得後に更新があります。JSBAは3年度ごとに更新し、その間に年次講習会を1回以上受けます。SAJは2年に1回以上、研修を修了します。検定で採点する「検定員」は、指導者資格を取った後に進む別の資格です。</p>

<h2 id="others">そのほかの団体</h2>
<ul>
  <li>SIA（日本プロスキー教師協会）には、スノーボード教師のレベルIからIVがある。レベルIは満18歳以上（高校在学者を除く）で、公認スキー学校での計10時間の講習が必要。</li>
  <li>CASI（カナダのスノーボード指導者協会）のレベル1は、14歳以上が受けられる3日間の講習。初心者を教えるための資格で、講習で使う言語を理解できることが条件。</li>
</ul>
`,
  sources: [
    { title: 'JSBA：バッジテスト・TECH.TEST', url: 'https://www.jsba.or.jp/education/badgetest/' },
    { title: 'JSBA：資格マニュアル', url: 'https://www.jsba.or.jp/education/lisence_manual/' },
    { title: 'JSBA：教育本部の規程集（2026年9月改定）', url: 'https://www.jsba.or.jp/education/rules/pdf/education_rules.pdf' },
    { title: 'SAJ：規約・規程', url: 'https://www.ski-japan.or.jp/library_cat/terms_and_agreements/', note: '532、534、536-1、537' },
    { title: 'SIA：会員と資格', url: 'https://www.sia-japan.or.jp/member' },
    { title: 'CASI：Level 1 Instructor', url: 'https://casi-acms.com/courses/level-1-instructor/' },
  ],
};
