# コアとスレッド

CPUのコアとスレッドの違いを学ぶ教材です。仕様表の数字の意味が分からない人から、プログラムでスレッドを使う人までを対象にしています。プログラムの知識が要るのは「6 Pythonのスレッド」だけです。公開後のURLは <https://shikikensei.github.io/core-thread/> です。

## ページ

| ページ | URLの `#` | 内容 |
| --- | --- | --- |
| はじめに | `start` | 「スレッド」の2つの意味、仕様表の読み方、手元の機械の論理プロセッサ数 |
| 1 コアの中身 | `core` | 物理コアと論理プロセッサ、SMT（ハイパースレッディング） |
| 2 OSのスレッド | `os` | プロセスとスレッド、メモリの共有 |
| 3 並行と並列 | `switch` | 並行と並列の違い、コンテキストスイッチ |
| 4 PコアとEコア | `hybrid` | 性質の違うコアへの割り当て、仕様表での数え方 |
| 5 コアを増やす限界 | `limit` | アムダールの法則、足し算の競合、ロックの待ち時間 |
| 6 Pythonのスレッド | `python` | GIL、プロセス、asyncio、GILのない版 |
| 確認問題 | `practice` | 8問 |
| 用語 | `words` | 15語の一覧 |

回答と操作の内容は保存しません。

## 構成

| ファイル | 役割 |
| --- | --- |
| `js/sim.js` | OSがスレッドを論理プロセッサに割り当てる動きの模型 |
| `js/scenes.js` | 「3」から「6」の図で計算する場面 |
| `js/slots.js` | 1つのコアが複数の命令を実行する動きの模型 |
| `js/memory.js`、`js/race.js`、`js/amdahl.js` | メモリの共有、足し算の競合、アムダールの法則 |
| `js/cpus.js`、`js/quiz.js`、`js/words.js` | 仕様表のCPU、問題、用語 |
| `js/gantt.js` | 時間の流れの図 |
| `js/pages/` | ページごとの操作と表示 |

## 模型で省いたこと

- 1サイクルに実行できる命令の数は4、命令の種類による制約はなしとする。
- OSの優先度、コアの間の移動、キャッシュの影響は計算しない。
- 切り替えの時間は「3 並行と並列」だけで計算する。
- Eコアの速さはPコアの半分とする。
- Pythonの比較では、プロセスを作る時間と値の受け渡しの時間を省く。

## 出典

2027年1月に確認しました。

| 内容 | 出典 |
| --- | --- |
| SMTの仕組み、最大30%の向上、チップ面積の増加が5%未満 | Marr ほか「Hyper-Threading Technology Architecture and Microarchitecture」Intel Technology Journal, 2002（[写し](https://www.cl.cam.ac.uk/teaching/0607/CompArch/documents/all/beyond-risc/intel-smt.pdf)） |
| ハイパースレッディングの説明 | [Intel: What Is Hyper-Threading?](https://www.intel.com/content/www/us/en/gaming/resources/hyper-threading.html) |
| Core Ultra 9 285Kのコア数とスレッド数 | [Intel: 製品仕様](https://www.intel.com/content/www/us/en/products/sku/241060/intel-core-ultra-9-processor-285k-36m-cache-up-to-5-70-ghz/specifications.html) |
| Ryzen 9 9950Xのコア数とスレッド数 | [AMD: 製品ページ](https://www.amd.com/en/products/processors/desktops/ryzen/9000-series/amd-ryzen-9-9950x.html) |
| PコアとEコア、Thread Director | [Intel: How Intel Core Processors Work](https://www.intel.com/content/www/us/en/gaming/resources/how-hybrid-design-works.html) |
| プロセスとスレッドの定義 | [Microsoft: About Processes and Threads](https://learn.microsoft.com/windows/win32/procthread/about-processes-and-threads) |
| スレッドが共有するものと個別に持つもの | [Linux: pthreads(7)](https://man7.org/linux/man-pages/man7/pthreads.7.html) |
| 並行と並列 | [Oracle: Multithreaded Programming Guide](https://docs.oracle.com/cd/E19455-01/806-5257/mtintro-6/index.html) |
| コア数の確認方法 | [Microsoft サポート](https://support.microsoft.com/en-us/windows/find-out-how-many-cores-your-processor-has-3126ef99-0247-33b3-81fc-065e9fb0c35b) |
| ブラウザが答える論理プロセッサ数 | [MDN: hardwareConcurrency](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/hardwareConcurrency) |
| アムダールの法則のもとになった論文 | Amdahl「Validity of the Single Processor Approach to Achieving Large Scale Computing Capabilities」AFIPS, 1967（[再録の写し](https://www3.cs.stonybrook.edu/~rezaul/Spring-2019/CSE613/reading/Amdahl-1967.pdf)） |
| GIL | [Python: Glossary](https://docs.python.org/3/glossary.html#term-global-interpreter-lock) |
| GILのない版と速さの差 | [Python 3.14: free threading](https://docs.python.org/3.14/howto/free-threading-python.html)、[What's new in Python 3.14](https://docs.python.org/3/whatsnew/3.14.html) |
| asyncioの交代 | [Python: Developing with asyncio](https://docs.python.org/3/library/asyncio-dev.html) |
| プロセスによる並列と値の受け渡し | [Python: multiprocessing](https://docs.python.org/3/library/multiprocessing.html) |
