import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { turnRadius } from '../js/turn.js';
import { TOPICS, VIDEOS } from '../js/videos.js';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('ターン半径は、角付け0°でサイドカーブ半径と等しく、60°で半分になる', () => {
  assert.equal(turnRadius(8, 0), 8);
  assert.ok(Math.abs(turnRadius(8, 60) - 4) < 1e-9);
});

test('動画のIDは11文字で重複せず、分類がページにある', () => {
  assert.equal(new Set(VIDEOS.map(({ id }) => id)).size, VIDEOS.length);
  for (const { id, topic, title } of VIDEOS) {
    assert.match(id, /^[\w-]{11}$/);
    assert.ok(topic in TOPICS, topic);
    assert.ok(title);
  }
  for (const topic of Object.keys(TOPICS)) assert.ok(html.includes(`data-videos="${topic}"`), topic);
});

test('ページ内リンクの行き先がある', () => {
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(html.includes(`data-page="${id}"`), id);
});
