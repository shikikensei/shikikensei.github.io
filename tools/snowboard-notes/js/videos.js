/**
 * 参考動画の一覧。topic は index.html の data-videos の値と対応する。
 * watched は、動画の内容を確認して本文と照合したときに true にする。
 * channel は確認できたものだけを書く。
 */
export const TOPICS = {
  care: 'メンテナンス',
  carving: 'カービング',
  board: '板の形',
  setup: 'セッティング',
  license: '資格',
};

export const VIDEOS = [
  { topic: 'care', id: '1zrDpRzUwR8', title: '【初心者必見】スノーボードワックス入門"ホットワックス編"', channel: 'ムラサキパークTV', watched: false },
  { topic: 'care', id: 'zeO_EeFNb3U', title: '【スノボメンテナンス】ホットワックスを使った板の保管方法について解説します！', channel: '0からはじめるスノボチャンネル', watched: false },
  { topic: 'care', id: '_3bPvWvCG4k', title: '【来シーズンに向けて】シーズンオフ後のメンテナンス術【ボード＆バインディング編】', watched: false },
  { topic: 'carving', id: 'DqiBOzBsWrc', title: 'スノーボードのカービングターンとは？！｜滑らなくても上手くなるYouTube講義 No.5', channel: 'PEAKPOINT', watched: false },
  { topic: 'carving', id: '_wKjdVSerxM', title: 'スノーボード カービング HOW TO ５つのステップアップで誰でも簡単にできる！', watched: false },
  { topic: 'board', id: 'r_r2T47AZpU', title: '【板選び】キャンバーボードのメリットデメリット【反発最強】スノーボード初心者、グラトリ、カービングに向いている？向いてない？', channel: 'スノボー先生 by LATEproject', watched: false },
  { topic: 'setup', id: 'uZRteZ0ABns', title: '【スノボの金具は奥が深い】ビンディングの付け方、センタリングの出し方、各部の大事なセッティングをしっかり紹介します。', channel: 'いぐっちゃん。', watched: false },
  { topic: 'setup', id: 'z3SJCaDk1_w', title: '前振りセッティング【角度はどうやって考える？】アルペンや前振りでのハンマーカービング。', watched: false },
  { topic: 'license', id: 'R34xgqgOp8s', title: '【スノーボード検定】ついにSAJバッジテスト一級に挑戦！！', watched: false },
];

export const videoUrl = ({ id }) => `https://www.youtube.com/watch?v=${id}`;
export const videosOf = (topic) => VIDEOS.filter((video) => video.topic === topic);
