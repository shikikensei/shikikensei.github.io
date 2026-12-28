/** データベースの6種類、選ぶ練習の問題、要件を伝える文。DOM と保存領域には触れない。 */

export const KINDS = [
  {
    id: 'relational',
    name: '表を分けて持つ',
    term: 'リレーショナル型',
    shape: '行と列の表を複数持ち、番号でつなぎます。',
    since: '考え方は1970年に論文で発表されました。',
    good: [
      '同じ情報を1か所に置くので、直すのは1回で済む',
      '複数の書き込みをひとまとめにし、全部書くか1つも書かないかのどちらかにできる',
      '書き込める値の決まりを付けて、合わない値を受け付けないようにできる',
    ],
    bad: [
      '先に列を決める必要があり、項目がそろわない記録を入れにくい',
      'つながりを何段もたどる問い合わせは、突き合わせが重なって遅くなる',
    ],
    products: ['PostgreSQL', 'MySQL', 'SQLite', 'Oracle Database', 'SQL Server'],
    uses: ['お金', '在庫', '予約', '会員情報'],
  },
  {
    id: 'document',
    name: '1件を丸ごと持つ',
    term: 'ドキュメント型',
    shape: '項目名と値の組を並べた文書を、1件ずつ持ちます。文書の書き方にはJSONを使います。',
    since: '2000年代の後半に広まりました。',
    good: ['文書ごとに項目が違ってよい', '1件を取り出すときに、ほかの記録との突き合わせが要らない'],
    bad: ['同じ情報が多くの文書に入り、直すときは全部を直すことになる', '文書をまたぐ集計は、表より手間がかかる'],
    products: ['MongoDB', 'Firestore', 'Couchbase'],
    uses: ['商品カタログ', '記事とコメント', 'アンケートの回答'],
  },
  {
    id: 'keyvalue',
    name: '名前と値の組で持つ',
    term: 'キーバリュー型',
    shape: '名前（キー）を1つ指定すると、値（バリュー）が1つ返ります。',
    since: '2000年代の後半に広まりました。',
    good: ['名前が分かっていれば、非常に速く返る', '仕組みが単純で、複数の機械に分担させやすい'],
    bad: ['値の内容から探すのは苦手', '記録どうしの関係を持たない'],
    products: ['Redis', 'Valkey', 'Memcached', 'Amazon DynamoDB'],
    uses: ['ログイン中の状態', '計算結果の一時的な保存', '順位表'],
  },
  {
    id: 'graph',
    name: 'つながりを持つ',
    term: 'グラフ型',
    shape: '人や物を表す点と、点どうしの関係を表す線を持ちます。',
    since: '2010年前後に広まりました。',
    good: ['線をたどる問い合わせが速い', '線にも「いつから」「どんな関係か」といった情報を付けられる'],
    bad: ['全件の合計のような、まとめて数える処理には向かない', '表を分けて持つ型に比べ、製品と解説が少ない'],
    products: ['Neo4j', 'Amazon Neptune'],
    uses: ['知り合いの推薦', '不正な取引の発見', '経路の探索'],
  },
  {
    id: 'columnar',
    name: '列ごとにまとめて持つ',
    term: '列指向型',
    shape: '表の中身を、行ごとではなく列ごとにまとめて置きます。問い合わせにはSQLを使います。',
    since: '記録の量が増えた2010年代に広まりました。',
    good: ['合計や平均に必要な列だけを読むので、大量の集計が速い', '同じ種類の値が並ぶため、小さく圧縮できる'],
    bad: ['1件ずつの追加や書き換えは苦手', '1件を丸ごと取り出すには、全部の列を回ることになる'],
    products: ['BigQuery', 'DuckDB', 'ClickHouse', 'Snowflake', 'Amazon Redshift'],
    uses: ['売上の分析', 'アクセス記録の集計', 'グラフや帳票の元データ'],
  },
  {
    id: 'vector',
    name: '意味の近さで持つ',
    term: 'ベクトル型',
    shape: '文章や画像の意味を表す数の組（ベクトル）を持ち、近いものを返します。',
    since: '文章を扱うAIの普及とともに、2020年代に広まりました。',
    good: ['同じ言葉を含まなくても、意味の近いものを探せる', '文章、画像、音声を同じ方法で扱える'],
    bad: ['返すのは近い候補で、正しい1件とは限らない', '文章をベクトルに置き換えるAIが別に必要'],
    products: ['pgvector（PostgreSQLの拡張機能）', 'Pinecone', 'Qdrant', 'Milvus', 'Chroma'],
    uses: ['社内の資料を読んで答えるAI', '似た商品の推薦', '問い合わせの振り分け'],
  },
];

export const kindOf = (id) => KINDS.find((kind) => kind.id === id);

/** 選ぶ練習の問題。 */
export const SCENARIOS = [
  {
    text: '貸出料金の支払いを記録します。金額の誤りも、二重の記録も許されません。',
    answer: 'relational',
    reason: '複数の書き込みをひとまとめにして、途中で止まっても食い違いを残さないのが、この型の強みです。支払い、在庫、予約は、まずこの型で持ちます。',
  },
  {
    text: '取り扱う用品が増えました。テントには定員、ランタンには明るさというように、品物ごとに書きたい項目が違います。',
    answer: 'document',
    reason: '文書ごとに項目を変えられます。表で持つと、品物の種類が増えるたびに列を足すことになり、空欄が増えます。',
  },
  {
    text: 'ログイン中の会員の状態を、ページを開くたびに、待たせずに返す必要があります。消えた場合は、ログインし直してもらえば済みます。',
    answer: 'keyvalue',
    reason: '会員の番号を名前（キー）にすれば、1回の参照で返せます。消えても作り直せる記録なので、速さを優先できます。',
  },
  {
    text: '会員どうしの同行の記録を、「同行者の、そのまた同行者」と何段もたどって調べ、気の合いそうな相手を薦めます。',
    answer: 'graph',
    reason: '線をたどる処理が速い型です。表で持つと、段数の分だけ表の突き合わせを重ねることになります。',
  },
  {
    text: '開店から10年分、数億件の貸出記録がたまっています。月ごとの料金の合計を、短い時間で出す必要があります。',
    answer: 'columnar',
    reason: '合計に必要なのは日付と料金の列だけです。列ごとに持っていれば、ほかの列を読まずに済みます。',
  },
  {
    text: '「子ども連れで初めてのキャンプ」のような問い合わせ文から、内容の近い案内記事を探します。',
    answer: 'vector',
    reason: '記事が問い合わせ文と同じ言葉を含まなくても、意味の近いものを返せます。',
  },
  {
    text: '意味の近さで探した候補の中から、利用者が選んだ用品の予約を確定し、在庫を1つ減らします。',
    answer: 'relational',
    reason: '候補を探す部分はベクトル型の仕事です。予約の確定と在庫の変更は、食い違いが許されない書き込みなので、表を分けて持つ型で行います。',
  },
  {
    text: '小さな店の予約アプリを、これから作ります。記録は会員、用品、貸出の3種類で、どれも項目がそろっています。',
    answer: 'relational',
    reason: '項目がそろっていて、番号でつながる記録には、この型が合います。ほかの型が必要になった場合も、代表的な製品のPostgreSQLなら、JSONの文書を入れる列や、拡張機能による意味の検索を後から足せます。',
  },
];

/** 回答（種類のID の配列）を採点する。 */
export function grade(answers) {
  const results = SCENARIOS.map((scenario, index) => answers[index] === scenario.answer);
  return { correct: results.filter(Boolean).length, total: SCENARIOS.length, results };
}

/** データの性質。要件を伝える文に使う。 */
export const TRAITS = [
  { id: 'exact', label: '1件でも食い違うと困る', phrase: '1件の食い違いも重複も許されません', kind: 'relational' },
  { id: 'varied', label: '記録ごとに項目が違う', phrase: '記録ごとに項目が違い、あとから項目が増えます', kind: 'document' },
  { id: 'fast', label: '応答の速さを優先する。消えても作り直せる', phrase: '読み書きの速さを優先します。消えた場合は作り直せます', kind: 'keyvalue' },
  { id: 'linked', label: 'つながりを何段もたどって調べる', phrase: '記録どうしのつながりを、何段もたどって調べます', kind: 'graph' },
  { id: 'counted', label: '大量にためて、まとめて集計する', phrase: '大量にためて、合計や平均をまとめて計算します', kind: 'columnar' },
  { id: 'meaning', label: '意味の近いものを探す', phrase: '同じ言葉を含まなくても、意味の近いものを見つける必要があります', kind: 'vector' },
];

/**
 * 選んだ性質から、AIや開発者に要件を伝える文と、候補になる種類を作る。
 * @param {string} name データの名前
 * @param {string[]} traitIds
 */
export function buildBrief(name, traitIds) {
  const traits = TRAITS.filter((trait) => traitIds.includes(trait.id));
  if (traits.length === 0) return { text: '', kinds: [] };
  const subject = name.trim() || 'このデータ';
  const lines = traits.map((trait) => `・${trait.phrase}。`);
  return {
    text: `「${subject}」には、次の性質があります。\n${lines.join('\n')}\nこの性質に合うデータベースの種類を選び、選んだ理由も説明してください。`,
    kinds: [...new Set(traits.map((trait) => trait.kind))],
  };
}
