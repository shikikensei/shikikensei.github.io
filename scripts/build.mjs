/**
 * 公開するファイルを _site/ に集める。
 *   portal/index.html → _site/index.html（一覧を書き込む）
 *   portal/ のほかのファイル → _site/portal/
 *   shared/ → _site/shared/
 *   tools/<id>/ → _site/<id>/（テスト、文書、tool.json を除く）
 */
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalog, renderCatalog, renderCategoryNav, renderRecent } from './catalog.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** 公開しないファイルとディレクトリ。 */
const isPrivate = (relative) =>
  relative.split(path.sep).includes('tests') ||
  relative.endsWith('.md') ||
  ['tool.json', 'package.json'].includes(relative) ||
  path.basename(relative).startsWith('.');

/** @returns {string} 出力先のパス */
export function build(root = ROOT, out = path.join(root, '_site')) {
  const entries = loadCatalog(root);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  const copy = (from, to) =>
    cpSync(path.join(root, from), path.join(out, to), {
      recursive: true,
      filter: (source) => {
        const relative = path.relative(path.join(root, from), source);
        return relative === '' || !isPrivate(relative);
      },
    });

  copy('shared', 'shared');
  copy('portal', 'portal');
  rmSync(path.join(out, 'portal', 'index.html'));
  for (const entry of entries) if (!entry.external) copy(path.join('tools', entry.id), entry.id);

  const parts = { recent: renderRecent(entries), nav: renderCategoryNav(entries), catalog: renderCatalog(entries) };
  const html = readFileSync(path.join(root, 'portal', 'index.html'), 'utf8').replace(
    /<!-- build:(\w+) -->/g,
    (_, name) => {
      if (!(name in parts)) throw new Error(`portal/index.html の目印 ${name} に対応する処理がない`);
      return parts[name];
    },
  );
  writeFileSync(path.join(out, 'index.html'), html);
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    console.log(`公開ファイルを ${build()} に出力しました`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
