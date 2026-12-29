# 動くデータベース

データベースの仕組みを、1本40〜50秒のアニメーションで見る教材です。動画ファイルを使わず、ブラウザがSVGで描きます。

## 動画

| `#` | 題名 | 内容 |
| --- | --- | --- |
| `index` | 索引で探す | 全ページを読む検索と、索引をたどる検索 |
| `join` | 2つの表をつなぐ | 入れ子ループ結合とハッシュ結合 |
| `transaction` | 全部書くか取り消すか | コミットとロールバック |
| `lock` | 同時の書き込み | 更新の喪失とロック |
| `deadlock` | 互いに待ち続ける処理 | デッドロックの検出、取り消し、予防 |
| `recovery` | 壊れたディスクからの回復 | バックアップ、ログ、ロールフォワード |

画面を押すと再生と一時停止を切り替えます。キーボードでは、スペースで再生と一時停止、左右の矢印で場面を移動します。OSで「視差効果を減らす」などを設定している端末では、自動で再生しません。再生位置と速さは保存しません。

## 構成

| ファイル | 役割 |
| --- | --- |
| `js/model.js` | 画面に出る数値の計算 |
| `js/timeline.js` | 時刻から進み具合を求める計算 |
| `js/draw.js` | SVGの部品 |
| `js/clips/` | 動画ごとの場面、説明、補足、描画 |
| `js/main.js` | 動画の選択と再生 |

動画を追加するときは、`js/clips/` にファイルを作り、`js/clips/all.js` に加えます。

## 事実の出典

2026年12月30日に確認しました。

| 内容 | 出典 |
| --- | --- |
| 索引の段の構造、末端のページが記録の位置を持つこと | [PostgreSQL: B-Tree Indexes](https://www.postgresql.org/docs/18/btree.html) |
| 結合の3つの方法 | [PostgreSQL: Planner/Optimizer](https://www.postgresql.org/docs/18/planner-optimizer.html) |
| コミット、ロールバック、途中の状態が見えないこと | [PostgreSQL: Transactions](https://www.postgresql.org/docs/18/tutorial-transactions.html) |
| 同じ行を更新する処理の待ち合わせ | [PostgreSQL: Transaction Isolation](https://www.postgresql.org/docs/18/transaction-iso.html) |
| デッドロックの検出、取り消し、順番による予防 | [PostgreSQL: Explicit Locking](https://www.postgresql.org/docs/18/explicit-locking.html) |
| バックアップとログによる回復 | [PostgreSQL: Continuous Archiving and Point-in-Time Recovery](https://www.postgresql.org/docs/18/continuous-archiving.html) |
| ログの反映と、未確定の変更の取り消し | [MySQL: InnoDB Recovery](https://dev.mysql.com/doc/refman/8.4/en/innodb-recovery.html) |

1ページに入る件数、口座、在庫、注文は、説明用に決めた値です。
