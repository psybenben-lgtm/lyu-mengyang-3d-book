import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeQRMatrix } from '../src/services/qrCode.js';

test('分享码的两份格式信息均按 M 纠错级别的标准位序写入', () => {
  const levelM = [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0];
  const lengths = [14, 26, 42, 62, 84, 106, 122, 152];
  lengths.forEach((length, i) => {
    const {modules: m, size, version} = encodeQRMatrix('a'.repeat(length));
    assert.equal(version, i + 1);
    const row = [...m[8]];
    const col = m.map(r => r[8]);
    const first = [...row.slice(0, 6), row[7], row[8], col[7], ...col.slice(0, 6).reverse()];
    const second = [...col.slice(-7).reverse(), ...row.slice(-8)];
    assert.equal(col[size - 8], 1);
    assert.deepEqual(first, second);
    assert.ok(levelM.includes(parseInt(first.join(''), 2)));
  });
});

test('长链接 V7/V8 的中部校正图形覆盖时序线', () => {
  for (const n of [120, 152]) {
    const {modules: m, size} = encodeQRMatrix('x'.repeat(n));
    const mid = Math.floor(size / 2);
    for (const [x, y] of [[6, mid], [mid, 6]]) {
      const pattern = m.slice(y - 2, y + 3).map(r => r.slice(x - 2, x + 3).join(''));
      assert.deepEqual(pattern, ['11111', '10001', '10101', '10001', '11111']);
    }
  }
});
