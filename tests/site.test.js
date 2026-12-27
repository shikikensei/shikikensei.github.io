// 実際に公開されるファイル（build の出力）が、CLAUDE.md の「変えない条件」を守っていることを検査する。
import { after, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { build, ROOT } from '../scripts/build.mjs';
import { loadCatalog } from '../scripts/catalog.mjs';

const site = build(ROOT, path.join(mkdtempSync(path.join(tmpdir(), 'shiki-')), 'site'));
after(() => rmSync(path.dirname(site), { recursive: true }));

const files = readdirSync(site, { recursive: true, withFileTypes: true })
  .filter((item) => item.isFile())
  .map((item) => path.relative(site, path.join(item.parentPath, item.name)).replaceAll('\\', '/'));
const read = (file) => readFileSync(path.join(site, file), 'utf8');
const pages = files.filter((file) => file.endsWith('.html'));
const scripts = files.filter((file) => /\.m?js$/.test(file));
const styles = files.filter((file) => file.endsWith('.css'));

describe('公開ファイルの検査', () => {
  test('文書、テスト、一覧情報の原本を含まない', () => {
    assert.deepEqual(files.filter((file) => /\.md$|(^|\/)tests\/|tool\.json$/.test(file)), []);
  });

  test('目印がすべて置き換わり、全ツールへのリンクがある', () => {
    const html = read('index.html');
    assert.doesNotMatch(html, /build:/);
    for (const { href } of loadCatalog(ROOT)) assert.ok(html.includes(`href="${href}"`), href);
  });

  for (const page of pages) {
    test(`${page}: 外部との通信を禁止する Content-Security-Policy がある`, () => {
      const policy = read(page).match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1] ?? '';
      for (const directive of ["default-src 'none'", "script-src 'self'", "connect-src 'none'"]) {
        assert.ok(policy.includes(directive), directive);
      }
    });

    test(`${page}: 読み込むファイルが公開範囲にある`, () => {
      const html = read(page);
      const references = [
        ...html.matchAll(/<(?:script|img)\b[^>]*\ssrc="([^"]+)"/g),
        ...html.matchAll(/<link\b[^>]*\shref="([^"]+)"/g),
      ].map((match) => match[1]);
      for (const reference of references) {
        assert.doesNotMatch(reference, /^(https?:)?\/\//, `${reference} は外部の URL`);
        const target = reference.startsWith('/')
          ? path.join(site, reference)
          : path.join(site, path.dirname(page), reference);
        assert.ok(existsSync(target), `${reference} が存在しない`);
      }
    });
  }

  for (const file of styles) {
    test(`${file}: 外部の URL を読み込まない`, () => assert.doesNotMatch(read(file), /(@import|url\()[^;]*\/\//));
  }

  for (const file of scripts) {
    test(`${file}: 外部の URL を import しない`, () => {
      assert.doesNotMatch(read(file), /(from\s*|import\s*\(?\s*)['"](https?:)?\/\//);
    });

    test(`${file}: ほかのツールの保存データに触れない`, () => {
      const code = read(file);
      const owner = file.split('/')[0];
      const prefix = owner === 'shared' || owner === 'portal' ? 'shiki:' : `${owner}:`;
      assert.doesNotMatch(code, /(localStorage|sessionStorage)\.clear\(/);
      for (const [, key] of code.matchAll(/localStorage\.(?:get|set|remove)Item\(\s*['"`]([^'"`]+)/g)) {
        assert.ok(key.startsWith(prefix), `保存キー ${key} に接頭辞 ${prefix} がない`);
      }
    });
  }
});
