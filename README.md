# Shiki Tools

生活、工学、学習に使う自作のWebツールを集めたポータルです。登録もインストールも要らず、ブラウザだけで動きます。

公開URLは <https://shikikensei.github.io/> です。

## 掲載しているツール

| ツール | 内容 | リポジトリ |
| --- | --- | --- |
| [IQ Playground](https://shikikensei.github.io/iq-playground/) | IQ信号の位相、振幅、周波数を学ぶシミュレーター | [このリポジトリ](tools/iq-playground/) |
| [データベース図鑑](https://shikikensei.github.io/db-zukan/) | データベースの種類と選び方を学ぶ教材（開発中） | [このリポジトリ](tools/db-zukan/) |
| [コアとスレッド](https://shikikensei.github.io/core-thread/) | CPUのコアとスレッドの違いを学ぶ教材（開発中） | [このリポジトリ](tools/core-thread/) |
| [スノーボードノート](https://shikikensei.github.io/snowboard-notes/) | 滑り方、道具、準備と上達のノウハウ集（開発中） | [このリポジトリ](tools/snowboard-notes/) |
| [PDF軽量化](https://shikikensei.github.io/pdf-compress/) | 編集用データを取り除き、画像の解像度を下げてPDFを軽くするツール（開発中） | [このリポジトリ](tools/pdf-compress/) |
| [PDF分割](https://shikikensei.github.io/pdf-split/) | PDFを指定した大きさ以下のファイルに分け、zipで保存するツール（開発中） | [このリポジトリ](tools/pdf-split/) |
| [SnowSplit](https://shikikensei.github.io/snow-split/) | スノーボード走行会の割り勘精算 | [snow-split](https://github.com/shikikensei/snow-split) |
| [レーダ入門シミュレータ](https://shikikensei.github.io/radar-intro-simulators/) | レーダの原理を学ぶ教材 | [radar-intro-simulators](https://github.com/shikikensei/radar-intro-simulators) |
| [MFRビームスケジューリング研究室](https://shikikensei.github.io/mfr-beam-lab/) | 多機能レーダの時間配分を学ぶ教材（開発中） | [mfr-beam-lab](https://github.com/shikikensei/mfr-beam-lab) |

## データの取り扱い

入力した内容は外部に送信しません。保存が必要なツールは、開いている端末のブラウザに保存します。ページはGitHub Pagesで配信しており、GitHubが訪問者のIPアドレスを記録します。

## ローカルでの実行

Node.js 22以降が必要です。依存パッケージはありません。

```sh
npm start   # http://localhost:8000/
npm test
```

## 公開

`main` にpushすると、GitHub Actionsがテストを実行し、成功した場合に公開します。初回は、リポジトリのSettings > PagesでSourceを「GitHub Actions」に変更します。

ツールの追加方法と開発の規則は [CLAUDE.md](CLAUDE.md) にあります。

## ライセンス

[MIT](LICENSE)。別のリポジトリで公開しているツールのライセンスは、それぞれのリポジトリに従います。
