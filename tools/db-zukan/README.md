# データベース図鑑

データベースの種類と選び方を学ぶ教材です。架空のキャンプ用品レンタル店の記録を、6種類の持ち方で見比べます。開発経験のない人を対象にしています。公開後のURLは <https://shikikensei.github.io/db-zukan/> です。

## ページ

| ページ | URLの `#` | 内容 |
| --- | --- | --- |
| はじめに | `start` | データベースの役割、種類が増えた順序 |
| 1 表で持つ | `table` | 1枚の表の重複、表の分割、SQLによる突き合わせ、トランザクション |
| 2 表に収まらない記録 | `beyond` | ドキュメント型、キーバリュー型、グラフ型 |
| 3 集計と意味の検索 | `scale` | 列指向型、ベクトル型 |
| 動画 | `motion` | 6種類の仕組みを見せる11本のアニメーション。`#motion-join` のように、動画のIDを付けて開ける |
| 選ぶ練習 | `practice` | 記録の性質から種類を選ぶ8問、要件を伝える文の作成 |
| 図鑑 | `zukan` | 6種類の得意、苦手、用途、代表的な製品 |

回答と進み具合は保存しません。

## 構成

| ファイル | 役割 |
| --- | --- |
| `js/data.js` | 例題の記録（会員、用品、貸出、同行）と、意味で探す質問 |
| `js/shapes.js` | 記録を種類ごとの持ち方に組み替える処理 |
| `js/operations.js` | 問い合わせ、書き込み、探索の模型 |
| `js/kinds.js` | 6種類の説明、練習の問題、要件を伝える文 |
| `js/map.js` | 意味の近さの図の配置 |
| `js/motion/clips/` | 動画ごとの場面、説明、補足、描画。順番と見出しは `all.js` で決める |
| `js/motion/model.js` | 動画に出る値のうち、ほかのページで使わないものの計算 |
| `js/motion/timeline.js` | 再生時刻から進み具合を求める計算 |
| `js/motion/draw.js` | 動画に使うSVGの部品 |
| `js/dom.js` | 要素と表を作る補助 |
| `js/pages/` | ページごとの画面の組み立て |
| `js/main.js` | ページの切り替え |

`data.js`、`shapes.js`、`operations.js`、`kinds.js`、`map.js`、`motion/model.js`、`motion/timeline.js` はDOMに触れず、`tests/` のテストの対象です。

## 記録と説明の変更

- 全ページが `js/data.js` の1組の記録を使います。記録を変えると、表、文書、図、図鑑の見本がすべて変わります。
- 用品の `pos` と質問の `pos` は、意味の近さの図の位置です。AIで計算した値ではなく、用途の似た用品が近くなるように手で決めています。変えたときは、`tests/map.test.js` が点と文字の重なりを検査します。
- 種類を追加するときは、`kinds.js` の `KINDS` と `shapes.js` の `sampleOf` に加え、`index.html` に説明のページか節を加えます。
- 本文は `index.html` にあります。動画や書籍など他者の解説の言い回しと例え話は写しません。

## 動画

動画ファイルを使わず、ブラウザがSVGで描きます。画面を押すと再生と一時停止を切り替えます。キーボードでは、スペースで再生と一時停止、左右の矢印で場面を移動します。OSで動きを減らす設定をしている端末では、自動で再生しません。

動画を追加するときは、`js/motion/clips/` にファイルを作って `all.js` に加え、本文の関係する節にリンクを付けます。リンクの有無は `tests/motion-clips.test.js` が検査します。

## 模型と実際の製品の違い

- 行ごとと列ごとの比較は、値の数と組の数だけを数えます。実際の製品は、数千件以上をひとかたまりにして読み書きし、圧縮も行います。
- 書き込みのひとまとめは、変更履歴への記録と確定だけを示します。同時に実行する複数の処理の調整は扱いません。
- 意味の近さの図は、数百個から数千個の数を持つベクトルを、2個の数に減らした模型です。
- 動画の1ページに入る件数、箱と棚の数は、図に収まるように決めた値です。動画ごとの省略は、画面の「補足」に書いています。
- グラフ型の探索は、線の向きを区別しません。

## 事実の出典

2026年12月28日に確認しました。製品名や年を追加するときは、開発元の文書などで確認してから載せます。

| 内容 | 出典 |
| --- | --- |
| リレーショナルモデルの論文（1970年）、それ以前のデータベース | [IBM: The relational database](https://www.ibm.com/history/relational-database) |
| リレーショナル型の利用の広さ（2026年12月の順位で、上位4製品がリレーショナル型） | [DB-Engines Ranking](https://db-engines.com/en/ranking) |
| 図鑑に載せた製品の種類 | DB-Enginesの種類別の順位（[リレーショナル型](https://db-engines.com/en/ranking/relational+dbms)、[ドキュメント型](https://db-engines.com/en/ranking/document+store)、[キーバリュー型](https://db-engines.com/en/ranking/key-value+store)、[グラフ型](https://db-engines.com/en/ranking/graph+dbms)、[ベクトル型](https://db-engines.com/en/ranking/vector+dbms)） |
| 変更履歴への先行書き込み | [PostgreSQL: Write-Ahead Logging](https://www.postgresql.org/docs/18/wal-intro.html) |
| PostgreSQLのJSONの型 | [PostgreSQL: JSON Types](https://www.postgresql.org/docs/18/datatype-json.html) |
| PostgreSQLでのベクトルの検索、厳密な検索と近似の検索 | [pgvector](https://github.com/pgvector/pgvector) |
| MongoDBの文書への埋め込みとトランザクション | [MongoDB: Transactions](https://www.mongodb.com/docs/manual/core/transactions/) |
| 行ごとの保存と列ごとの保存の違い | [BigQuery: Overview of BigQuery storage](https://docs.cloud.google.com/bigquery/docs/storage_overview) |
| DuckDBの動作形態 | [Wikipedia: DuckDB](https://en.wikipedia.org/wiki/DuckDB) |
| ClickHouse、Snowflake、Amazon Redshiftの列ごとの保存 | [ClickHouse: What is ClickHouse?](https://clickhouse.com/docs/intro)、[Snowflake: Key concepts and architecture](https://docs.snowflake.com/en/user-guide/intro-key-concepts)、[Amazon Redshift: Columnar storage](https://docs.aws.amazon.com/redshift/latest/dg/c_columnar_storage_disk_mem_mgmnt.html) |
| Redisのメモリー上の保存と永続化 | [Wikipedia: Redis](https://en.wikipedia.org/wiki/Redis) |
| グラフ型と表の突き合わせの比較 | [InfoQ: Neo4j 1.0](https://www.infoq.com/news/2010/02/neo4j-10) |

動画の内容は、次の文書で2026年12月30日に確認しました。

| 内容 | 出典 |
| --- | --- |
| 索引の段の構造、末端のページが記録の位置を持つこと | [PostgreSQL: B-Tree Indexes](https://www.postgresql.org/docs/18/btree.html) |
| 結合の3つの方法 | [PostgreSQL: Planner/Optimizer](https://www.postgresql.org/docs/18/planner-optimizer.html) |
| コミット、ロールバック、途中の状態が見えないこと | [PostgreSQL: Transactions](https://www.postgresql.org/docs/18/tutorial-transactions.html) |
| 同じ行を更新する処理の待ち合わせ | [PostgreSQL: Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html) |
| デッドロックの検出、取り消し、順番による予防 | [PostgreSQL: Explicit Locking](https://www.postgresql.org/docs/18/explicit-locking.html) |
| バックアップと変更履歴による回復 | [PostgreSQL: Continuous Archiving and Point-in-Time Recovery](https://www.postgresql.org/docs/18/continuous-archiving.html) |
| 変更履歴の反映と、未確定の変更の取り消し | [MySQL: InnoDB Recovery](https://dev.mysql.com/doc/refman/8.4/en/innodb-recovery.html) |
