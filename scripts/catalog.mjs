/** 一覧情報（tool.json と external/*.json）の読み込み、検査、HTML への変換。 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** 表示順に並べたカテゴリ。ツールのないカテゴリは画面に出ない。 */
export const CATEGORIES = [
  { id: 'life', name: '生活・趣味' },
  { id: 'engineering', name: '工学・技術' },
  { id: 'learning', name: '学習・資格' },
  { id: 'work', name: '業務効率化' },
];

const STATUSES = ['beta', 'stable'];
/** 公開先のディレクトリ名として使っているため、ツールの ID にできない名前。 */
const RESERVED_IDS = ['portal', 'shared'];
const RECENT_COUNT = 5;

const isDate = (text) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) && new Date(`${text}T00:00:00Z`).toJSON()?.slice(0, 10) === text;

/**
 * 1 件の一覧情報を検査し、問題の一覧を返す。問題がなければ空の配列を返す。
 * @param {Record<string, unknown>} entry
 * @param {{ expectedId: string, external: boolean }} context
 */
export function validateEntry(entry, { expectedId, external }) {
  const problems = [];
  for (const key of ['id', 'name', 'summary', 'category', 'status', 'added', 'updated']) {
    if (typeof entry[key] !== 'string' || entry[key].trim() === '') problems.push(`${key} がない`);
  }
  if (problems.length > 0) return problems;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(entry.id)) problems.push('id は英小文字、数字、ハイフンで書く');
  if (entry.id !== expectedId) problems.push(`id が名前（${expectedId}）と一致しない`);
  if (RESERVED_IDS.includes(entry.id)) problems.push(`id に ${entry.id} は使えない`);
  if (!CATEGORIES.some((category) => category.id === entry.category)) problems.push(`category が不明（${entry.category}）`);
  if (!STATUSES.includes(entry.status)) problems.push(`status が不明（${entry.status}）`);
  for (const key of ['added', 'updated']) if (!isDate(entry[key])) problems.push(`${key} は YYYY-MM-DD で書く`);
  if (entry.updated < entry.added) problems.push('updated が added より前');
  if (external && !/^https:\/\//.test(entry.url ?? '')) problems.push('url は https:// で始める');
  if (!external && 'url' in entry) problems.push('tools/ のツールに url は書かない');
  return problems;
}

/** すべての一覧情報を読む。問題が 1 つでもあれば、まとめて例外にする。 */
export function loadCatalog(root) {
  const sources = [];
  const toolsDir = path.join(root, 'tools');
  if (existsSync(toolsDir)) {
    for (const item of readdirSync(toolsDir, { withFileTypes: true })) {
      if (item.isDirectory()) {
        sources.push({ file: `tools/${item.name}/tool.json`, expectedId: item.name, external: false });
      }
    }
  }
  for (const name of readdirSync(path.join(root, 'external'))) {
    if (name.endsWith('.json')) {
      sources.push({ file: `external/${name}`, expectedId: name.slice(0, -5), external: true });
    }
  }

  const problems = [];
  const entries = [];
  const seen = new Map();
  for (const { file, expectedId, external } of sources) {
    let entry;
    try {
      entry = JSON.parse(readFileSync(path.join(root, file), 'utf8'));
    } catch (error) {
      problems.push(`${file}: 読めない（${error.message}）`);
      continue;
    }
    problems.push(...validateEntry(entry, { expectedId, external }).map((problem) => `${file}: ${problem}`));
    if (seen.has(entry.id)) problems.push(`${file}: id が ${seen.get(entry.id)} と重複`);
    seen.set(entry.id, file);
    entries.push({ ...entry, external, href: external ? entry.url : `${entry.id}/` });
  }
  if (problems.length > 0) throw new Error(`一覧情報に問題がある\n${problems.join('\n')}`);
  return entries;
}

const escapeHtml = (text) =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

const formatDate = (date) => date.replaceAll('-', '/');
const byUpdated = (a, b) => b.updated.localeCompare(a.updated) || a.id.localeCompare(b.id);

/** 最近追加・更新されたツールの一覧。 */
export function renderRecent(entries) {
  return [...entries]
    .sort(byUpdated)
    .slice(0, RECENT_COUNT)
    .map(
      (entry) =>
        `<li><time datetime="${entry.updated}">${formatDate(entry.updated)}</time>` +
        `<a href="${escapeHtml(entry.href)}">${escapeHtml(entry.name)}</a>` +
        `<span>${entry.added === entry.updated ? '追加' : '更新'}</span></li>`,
    )
    .join('\n');
}

/** ツールのあるカテゴリへのページ内リンク。 */
export function renderCategoryNav(entries) {
  return usedCategories(entries)
    .map(({ id, name }) => `<li><a href="#${id}">${name}</a></li>`)
    .join('\n');
}

/** カテゴリ別のカード。 */
export function renderCatalog(entries) {
  return usedCategories(entries)
    .map(({ id, name }) => {
      const cards = entries.filter((entry) => entry.category === id).sort(byUpdated).map(renderCard).join('\n');
      return `<section id="${id}" aria-labelledby="${id}-title">\n<h2 id="${id}-title">${name}</h2>\n<ul class="cards">\n${cards}\n</ul>\n</section>`;
    })
    .join('\n');
}

const usedCategories = (entries) => CATEGORIES.filter(({ id }) => entries.some((entry) => entry.category === id));

function renderCard(entry) {
  const badge = entry.status === 'beta' ? '<span class="badge">開発中</span>' : '';
  return `<li class="card">
<h3><a href="${escapeHtml(entry.href)}">${escapeHtml(entry.name)}</a>${badge}</h3>
<p>${escapeHtml(entry.summary)}</p>
<p class="meta">更新 <time datetime="${entry.updated}">${formatDate(entry.updated)}</time></p>
</li>`;
}
