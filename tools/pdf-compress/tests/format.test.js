import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatBytes, formatReduction, outputName } from '../js/format.js';

test('formatBytes', () => {
  assert.equal(formatBytes(300), '1 KB');
  assert.equal(formatBytes(512 * 1024), '512 KB');
  assert.equal(formatBytes(1.5 * 1024 * 1024), '1.50 MB');
  assert.equal(formatBytes(60 * 1024 * 1024), '60.0 MB');
});

test('formatReduction', () => {
  assert.equal(formatReduction(60, 15), '75%');
});

test('outputName', () => {
  assert.equal(outputName('資料.pdf'), '資料_軽量.pdf');
  assert.equal(outputName('SCAN.PDF'), 'SCAN_軽量.pdf');
  assert.equal(outputName('.pdf'), 'document_軽量.pdf');
});
