import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { loadCatalog, renderCatalog, renderCategoryNav, renderRecent, validateEntry } from '../scripts/catalog.mjs';

const entry = (changes = {}) => ({
  id: 'sample',
  name: '見本',
  summary: '説明',
  category: 'work',
  status: 'stable',
  added: '2026-01-01',
  updated: '2026-01-02',
  ...changes,
});
const check = (changes, external = false) =>
  validateEntry(entry(changes), { expectedId: changes.id ?? 'sample', external });

describe('一覧情報の検査', () => {
  test('正しい一覧情報には問題がない', () => {
    assert.deepEqual(check({}), []);
    assert.deepEqual(check({ url: 'https://example.com/' }, true), []);
  });

  for (const [name, changes, external] of [
    ['必須項目の不足', { name: '' }],
    ['ID の大文字', { id: 'Sample' }],
    ['予約済みの ID', { id: 'shared' }],
    ['不明なカテゴリ', { category: 'other' }],
    ['不明な状態', { status: 'alpha' }],
    ['存在しない日付', { updated: '2026-02-30' }],
    ['追加日より前の更新日', { updated: '2025-12-31' }],
    ['https 以外の URL', { url: 'javascript:alert(1)' }, true],
    ['外部の URL の不足', {}, true],
  ]) {
    test(`${name}を検出する`, () => assert.equal(check(changes, external).length, 1));
  }

  test('ディレクトリ名と異なる ID を検出する', () => {
    assert.equal(validateEntry(entry(), { expectedId: 'other', external: false }).length, 1);
  });

  test('tools と external の ID の重複を検出する', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'shiki-'));
    try {
      mkdirSync(path.join(root, 'tools/sample'), { recursive: true });
      mkdirSync(path.join(root, 'external'));
      writeFileSync(path.join(root, 'tools/sample/tool.json'), JSON.stringify(entry()));
      writeFileSync(path.join(root, 'external/sample.json'), JSON.stringify(entry({ url: 'https://example.com/' })));
      assert.throws(() => loadCatalog(root), /重複/);
    } finally {
      rmSync(root, { recursive: true });
    }
  });
});

describe('一覧の HTML', () => {
  const entries = [
    entry({ id: 'old', name: '古い', updated: '2026-01-02', href: 'old/' }),
    entry({ id: 'new', name: '<新しい>', updated: '2026-03-01', href: 'new/', status: 'beta' }),
  ];

  test('更新日の新しい順に並べる', () => {
    for (const html of [renderRecent(entries), renderCatalog(entries)]) {
      assert.ok(html.indexOf('new/') < html.indexOf('old/'));
    }
  });

  test('文字列をエスケープする', () => {
    assert.ok(renderCatalog(entries).includes('&lt;新しい&gt;'));
    assert.ok(!renderCatalog(entries).includes('<新しい>'));
  });

  test('ツールのないカテゴリを出さない', () => {
    assert.equal(renderCategoryNav(entries).match(/<li>/g).length, 1);
  });

  test('開発中の表示は beta だけに付ける', () => {
    assert.equal(renderCatalog(entries).match(/開発中/g).length, 1);
  });
});
