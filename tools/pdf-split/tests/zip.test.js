import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { crc32, zipParts } from '../js/zip.js';
import { formatBytes, formatPages, partName, zipName } from '../js/format.js';

const encode = (text) => new TextEncoder().encode(text);

describe('zip', () => {
  test('CRC-32の標準の検査値と一致する', () => assert.equal(crc32(encode('123456789')), 0xcbf43926));

  test('一覧の位置から、各ファイルの名前と中身を読める', async () => {
    const files = [['資料_1.pdf', 'first'], ['資料_2.pdf', 'second!']].map(([name, text]) => {
      const data = encode(text);
      return { name, size: data.length, crc: crc32(data), data, text };
    });
    const bytes = Buffer.from(await new Blob(zipParts(files, new Date(2027, 0, 2, 3, 4, 6))).arrayBuffer());
    const end = bytes.length - 22;
    assert.equal(bytes.readUInt32LE(end), 0x06054b50);
    assert.equal(bytes.readUInt16LE(end + 10), 2);
    let at = bytes.readUInt32LE(end + 16);
    for (const { name, text, crc } of files) {
      assert.equal(bytes.readUInt32LE(at), 0x02014b50);
      assert.equal(bytes.readUInt32LE(at + 16), crc);
      const nameLength = bytes.readUInt16LE(at + 28);
      assert.equal(bytes.toString('utf8', at + 46, at + 46 + nameLength), name);
      const local = bytes.readUInt32LE(at + 42);
      assert.equal(bytes.readUInt32LE(local), 0x04034b50);
      const start = local + 30 + bytes.readUInt16LE(local + 26);
      assert.equal(bytes.toString('utf8', start, start + bytes.readUInt32LE(local + 18)), text);
      at += 46 + nameLength;
    }
    assert.equal(at, end);
  });
});

describe('表示とファイル名', () => {
  test('大きさとページの範囲', () => {
    assert.equal(formatBytes(500), '1 KB');
    assert.equal(formatBytes(2_340_000), '2.34 MB');
    assert.equal(formatBytes(30_000_000), '30.0 MB');
    assert.equal(formatPages(3, 3), '3ページ');
    assert.equal(formatPages(1, 12), '1〜12ページ');
  });
  test('ファイル名', () => {
    assert.equal(partName('資料.PDF', 0, 2, { first: 1, last: 12 }), '資料_1_p1-12.pdf');
    assert.equal(partName('a:b.pdf', 1, 10, { first: 5, last: 5 }), 'a_b_02_p5.pdf');
    assert.equal(zipName('資料.pdf'), '資料_分割.zip');
  });
});
