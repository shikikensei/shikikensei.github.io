import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { grade, QUESTIONS } from '../js/quiz.js';
import { WORDS } from '../js/words.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const ids = (name) => [...html.matchAll(new RegExp(`data-${name}="([^"]+)"`, 'g'))].map((match) => match[1]);

describe('ページと文章', () => {
  test('タブとページが、同じ順に1対1で対応する', () => assert.deepEqual(ids('tab'), ids('page')));

  test('ページ内のリンクは、すべて存在するページを指す', () => {
    const links = [...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
    for (const id of [...links, ...WORDS.map(({ page }) => page)]) assert.ok(ids('page').includes(id), id);
  });
});

describe('確認問題', () => {
  test('選択肢が3つあり、正解の番号と理由がある', () => {
    for (const { text, choices, answer, reason } of QUESTIONS) {
      assert.equal(new Set(choices).size, 3, text);
      assert.ok(choices[answer] && reason, text);
    }
  });
  test('正解の位置が1か所に偏らない', () => {
    for (const position of [0, 1, 2]) assert.ok(QUESTIONS.filter(({ answer }) => answer === position).length <= QUESTIONS.length / 2);
  });
  test('採点する', () => {
    assert.equal(grade(QUESTIONS.map(({ answer }) => answer)), QUESTIONS.length);
    assert.equal(grade([]), 0);
  });
});
