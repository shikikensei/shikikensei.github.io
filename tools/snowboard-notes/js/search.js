/** ノート内の検索。DOM と保存領域に触れない。 */

/**
 * 表記の違いをそろえる。大文字と小文字、ひらがなとカタカナ、全角と半角の英数字と記号を同じ文字として扱う。
 * 文字数を変えないため、そろえた後の位置は元の文字列の位置と一致する。
 */
export const fold = (text) =>
  text
    .toLowerCase()
    .replace(/[\u3041-\u3096]/g, (char) => String.fromCharCode(char.charCodeAt(0) + 0x60))
    .replace(/[\uff01-\uff5e]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xfee0));

const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const INLINE = /<\/?(?:a|b|span|small|sub|sup|output|label)\b[^>]*>/g;

/** HTML から文字だけを取り出す。図（svg）の中身は除く。 */
export const plainText = (html) =>
  html
    .replace(/<svg[\s\S]*?<\/svg>/g, ' ')
    .replace(INLINE, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(?:amp|lt|gt|quot|#39);/g, (entity) => ENTITIES[entity])
    .replace(/\s+/g, ' ')
    .trim();

/**
 * 本文を h2 の見出しで区切る。最初の h2 より前に文章があれば、anchor が空の要素として先頭に入る。
 * @param {string} body
 * @returns {{ anchor: string, heading: string, text: string }[]}
 */
export function sections(body) {
  const marks = [...body.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)];
  const parts = [];
  const intro = plainText(body.slice(0, marks[0]?.index ?? body.length));
  if (intro) parts.push({ anchor: '', heading: '', text: intro });
  marks.forEach((mark, index) => {
    const start = mark.index + mark[0].length;
    const end = marks[index + 1]?.index ?? body.length;
    parts.push({ anchor: mark[1], heading: plainText(mark[2]), text: plainText(body.slice(start, end)) });
  });
  return parts;
}

/**
 * 検索の対象を作る。トピックの概要、本文の節、動画の題名を、それぞれ1件として持つ。
 * @param {{ id: string, title: string, summary: string, body: string }[]} topics
 * @param {(topic: string) => { title: string }[]} videosOf
 */
export function buildIndex(topics, videosOf = () => []) {
  const entries = [];
  for (const topic of topics) {
    const add = (anchor, heading, text) =>
      entries.push({
        topic: topic.id,
        title: topic.title,
        anchor,
        heading,
        text,
        foldedHeading: fold(`${topic.title} ${heading}`),
        foldedText: fold(text),
      });
    const parts = sections(topic.body);
    const intro = parts.find((part) => part.anchor === '');
    add('', '', intro ? `${topic.summary} ${intro.text}` : topic.summary);
    for (const part of parts) if (part.anchor) add(part.anchor, part.heading, part.text);
    const titles = videosOf(topic.id).map((video) => video.title).join(' / ');
    if (titles) add('ref-videos', '参考にした動画', titles);
  }
  return entries;
}

const SNIPPET_BEFORE = 16;
const SNIPPET_LENGTH = 72;

function snippet(entry, terms) {
  const positions = terms.map((term) => entry.foldedText.indexOf(term)).filter((position) => position >= 0);
  const start = Math.max(0, (positions.length > 0 ? Math.min(...positions) : 0) - SNIPPET_BEFORE);
  const end = Math.min(entry.text.length, start + SNIPPET_LENGTH);
  return `${start > 0 ? '…' : ''}${entry.text.slice(start, end)}${end < entry.text.length ? '…' : ''}`;
}

/**
 * 空白で区切った語をすべて含む項目を返す。トピック名か見出しに語がある項目を先に並べ、同じ順位の中は本文の順を保つ。
 * @returns {{ topic: string, title: string, anchor: string, heading: string, snippet: string }[]}
 */
export function search(index, query, limit = 30) {
  const terms = fold(query.normalize('NFKC')).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];
  const hits = [];
  for (const entry of index) {
    if (!terms.every((term) => entry.foldedHeading.includes(term) || entry.foldedText.includes(term))) continue;
    hits.push({ entry, score: terms.filter((term) => entry.foldedHeading.includes(term)).length });
  }
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit).map(({ entry }) => ({
    topic: entry.topic,
    title: entry.title,
    anchor: entry.anchor,
    heading: entry.heading,
    snippet: snippet(entry, terms),
  }));
}
